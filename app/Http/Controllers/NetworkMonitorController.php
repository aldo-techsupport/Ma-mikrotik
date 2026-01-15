<?php

namespace App\Http\Controllers;

use App\Models\Router;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;

class NetworkMonitorController extends Controller
{
    /**
     * Display network monitoring page
     */
    public function index()
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return Inertia::render('NetworkMonitor/Index', [
                'users' => [],
                'error' => 'Please select a router first',
            ]);
        }

        $router = Router::find($routerId);

        if (!$router || !auth()->user()->hasAccessToRouter($routerId)) {
            return Inertia::render('NetworkMonitor/Index', [
                'users' => [],
                'error' => 'Router not found or access denied',
            ]);
        }

        try {
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            
            // Get DHCP leases for user info
            $leases = $mikrotik->getDhcpLeases();
            
            // Get queue data for bandwidth info
            $queues = $mikrotik->getQueueSimple();
            
            // Get interfaces for traffic stats
            $interfaces = $mikrotik->getInterfaces();

            // Combine data
            $users = $this->combineUserData(
                $leases['success'] ? $leases['data'] : [],
                $queues['success'] ? $queues['data'] : [],
                $interfaces['success'] ? $interfaces['data'] : []
            );

            return Inertia::render('NetworkMonitor/Index', [
                'users' => $users,
                'router' => $router,
                'error' => null,
            ]);
        } catch (\Exception $e) {
            return Inertia::render('NetworkMonitor/Index', [
                'users' => [],
                'error' => 'Connection error: ' . $e->getMessage(),
            ]);
        }
    }

    /**
     * Get real-time users data via AJAX
     */
    public function users(Request $request)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return response()->json(['error' => 'Please select a router first'], 400);
        }

        $router = Router::find($routerId);

        if (!$router || !auth()->user()->hasAccessToRouter($routerId)) {
            return response()->json(['error' => 'Router not found or access denied'], 403);
        }

        try {
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            
            // Get DHCP leases for user info
            $leases = $mikrotik->getDhcpLeases();
            
            // Get queue data for bandwidth info (includes real-time rate)
            $queues = $mikrotik->getQueueSimple();

            // Combine data with rate calculation
            $users = $this->combineUserDataWithRates(
                $mikrotik,
                $leases['success'] ? $leases['data'] : [],
                $queues['success'] ? $queues['data'] : []
            );

            return response()->json([
                'success' => true,
                'data' => $users,
                'timestamp' => now()->toIso8601String(),
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Combine user data with real-time rates from queues
     */
    protected function combineUserDataWithRates($mikrotik, array $leases, array $queues): array
    {
        $users = [];

        // Index queues by target IP
        $queueByTarget = [];
        foreach ($queues as $queue) {
            $target = $queue['target'] ?? '';
            $ip = preg_replace('/\/\d+$/', '', $target);
            if (!empty($ip)) {
                $queueByTarget[$ip] = $queue;
            }
        }

        // Build user list from DHCP leases
        foreach ($leases as $lease) {
            $ip = $lease['address'] ?? '';
            $queue = $queueByTarget[$ip] ?? null;

            $uploadRate = 0;
            $downloadRate = 0;
            
            if ($queue) {
                // Parse rate field - format is "upload/download" in bytes per second
                if (isset($queue['rate']) && !empty($queue['rate']) && $queue['rate'] !== '0/0') {
                    $rates = explode('/', $queue['rate']);
                    $uploadRate = $this->parseRate($rates[0] ?? '0');
                    $downloadRate = $this->parseRate($rates[1] ?? '0');
                }
            }

            $users[] = [
                'ip' => $ip,
                'mac' => $lease['mac-address'] ?? '',
                'hostname' => $lease['host-name'] ?? $lease['comment'] ?? '',
                'status' => $lease['status'] ?? 'unknown',
                'expires' => $lease['expires-after'] ?? '',
                'upload_rate' => $uploadRate,
                'download_rate' => $downloadRate,
                'max_limit' => $queue['max-limit'] ?? null,
                'queue_name' => $queue['name'] ?? null,
                'has_queue' => $queue !== null,
                'bytes' => $queue['bytes'] ?? '0/0',
            ];
        }

        return $users;
    }

    /**
     * Get real-time traffic data via AJAX
     */
    public function traffic(Request $request)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return response()->json(['error' => 'Please select a router first'], 400);
        }

        $router = Router::find($routerId);

        if (!$router || !auth()->user()->hasAccessToRouter($routerId)) {
            return response()->json(['error' => 'Router not found or access denied'], 403);
        }

        try {
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            
            // Get queue data with real-time rates
            $queues = $mikrotik->getQueueSimple();
            
            if (!$queues['success']) {
                return response()->json(['error' => $queues['message'] ?? 'Failed to fetch data'], 500);
            }

            // Format queue data with rates
            $trafficData = [];
            foreach ($queues['data'] as $queue) {
                $target = $queue['target'] ?? '';
                
                // Parse rates (format: "upload/download" e.g., "1000000/2000000")
                $rate = $queue['rate'] ?? '0/0';
                $rates = explode('/', $rate);
                
                $trafficData[] = [
                    'id' => $queue['.id'] ?? '',
                    'name' => $queue['name'] ?? '',
                    'target' => $target,
                    'upload_rate' => $this->parseRate($rates[0] ?? '0'),
                    'download_rate' => $this->parseRate($rates[1] ?? '0'),
                    'max_limit' => $queue['max-limit'] ?? '0/0',
                    'bytes' => $queue['bytes'] ?? '0/0',
                    'packets' => $queue['packets'] ?? '0/0',
                    'disabled' => ($queue['disabled'] ?? 'false') === 'true',
                ];
            }

            return response()->json([
                'success' => true,
                'data' => $trafficData,
                'timestamp' => now()->toIso8601String(),
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Get torch data for specific interface (real-time traffic per IP)
     */
    public function torch(Request $request)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return response()->json(['error' => 'Please select a router first'], 400);
        }

        $router = Router::find($routerId);

        if (!$router || !auth()->user()->hasAccessToRouter($routerId)) {
            return response()->json(['error' => 'Router not found or access denied'], 403);
        }

        $interface = $request->input('interface', 'ether1');

        try {
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);

            // Use connection tracking as alternative to torch
            $result = $mikrotik->getFirewallConnections();

            if (!$result['success']) {
                return response()->json(['error' => $result['message'] ?? 'Failed to fetch data'], 500);
            }

            $grouped = $this->groupConnectionsByIp($result['data'] ?? []);

            return response()->json([
                'success' => true,
                'data' => $grouped,
                'interface' => $interface,
                'timestamp' => now()->toIso8601String(),
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Get active connections (IP Firewall Connections)
     */
    public function connections(Request $request)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return response()->json(['error' => 'Please select a router first'], 400);
        }

        $router = Router::find($routerId);

        if (!$router || !auth()->user()->hasAccessToRouter($routerId)) {
            return response()->json(['error' => 'Router not found or access denied'], 403);
        }

        try {
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            $result = $mikrotik->getFirewallConnections();

            if (!$result['success']) {
                return response()->json(['error' => $result['message'] ?? 'Failed to fetch connections'], 500);
            }

            // Group connections by source IP
            $grouped = $this->groupConnectionsByIp($result['data'] ?? []);

            return response()->json([
                'success' => true,
                'data' => $grouped,
                'total' => count($result['data'] ?? []),
                'timestamp' => now()->toIso8601String(),
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Get available interfaces for torch
     */
    public function interfaces(Request $request)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return response()->json(['error' => 'Please select a router first'], 400);
        }

        $router = Router::find($routerId);

        if (!$router || !auth()->user()->hasAccessToRouter($routerId)) {
            return response()->json(['error' => 'Router not found or access denied'], 403);
        }

        try {
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            $result = $mikrotik->getInterfaces();

            if (!$result['success']) {
                return response()->json(['error' => $result['message'] ?? 'Failed to fetch interfaces'], 500);
            }

            // Filter only running interfaces
            $interfaces = array_filter($result['data'] ?? [], function ($iface) {
                return ($iface['running'] ?? 'false') === 'true';
            });

            return response()->json([
                'success' => true,
                'data' => array_values($interfaces),
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Combine user data from multiple sources
     */
    protected function combineUserData(array $leases, array $queues, array $interfaces): array
    {
        $users = [];

        // Index queues by target IP (handle multiple formats)
        $queueByTarget = [];
        foreach ($queues as $queue) {
            $target = $queue['target'] ?? '';
            // Target could be IP, IP/32, or network - extract just the IP
            $ip = preg_replace('/\/\d+$/', '', $target);
            if (!empty($ip)) {
                $queueByTarget[$ip] = $queue;
            }
        }

        // Build user list from DHCP leases
        foreach ($leases as $lease) {
            $ip = $lease['address'] ?? '';
            $queue = $queueByTarget[$ip] ?? null;

            // Parse rates from queue - MikroTik returns rate as "upload/download"
            $uploadRate = 0;
            $downloadRate = 0;
            
            if ($queue) {
                // Try 'rate' field first (real-time rate when traffic is flowing)
                if (isset($queue['rate']) && !empty($queue['rate'])) {
                    $rates = explode('/', $queue['rate']);
                    $uploadRate = $this->parseRate($rates[0] ?? '0');
                    $downloadRate = $this->parseRate($rates[1] ?? '0');
                }
                // Also check 'queued-bytes' or calculate from bytes difference
            }

            $users[] = [
                'ip' => $ip,
                'mac' => $lease['mac-address'] ?? '',
                'hostname' => $lease['host-name'] ?? $lease['comment'] ?? '',
                'status' => $lease['status'] ?? 'unknown',
                'expires' => $lease['expires-after'] ?? '',
                'upload_rate' => $uploadRate,
                'download_rate' => $downloadRate,
                'max_limit' => $queue['max-limit'] ?? null,
                'queue_name' => $queue['name'] ?? null,
                'has_queue' => $queue !== null,
                'bytes' => $queue['bytes'] ?? '0/0',
            ];
        }

        return $users;
    }

    /**
     * Parse rate string to bytes
     */
    protected function parseRate(string $rate): int
    {
        $rate = trim($rate);
        if (empty($rate) || $rate === '0') {
            return 0;
        }

        // Handle suffixes (k, M, G)
        $multipliers = [
            'k' => 1000,
            'K' => 1000,
            'm' => 1000000,
            'M' => 1000000,
            'g' => 1000000000,
            'G' => 1000000000,
        ];

        foreach ($multipliers as $suffix => $multiplier) {
            if (str_ends_with($rate, $suffix)) {
                return (int)(floatval(rtrim($rate, $suffix)) * $multiplier);
            }
        }

        return (int)$rate;
    }

    /**
     * Group connections by source IP
     */
    protected function groupConnectionsByIp(array $connections): array
    {
        $grouped = [];

        foreach ($connections as $conn) {
            $srcIp = $conn['src-address'] ?? '';
            // Extract IP from IP:port format
            $ip = explode(':', $srcIp)[0];

            if (empty($ip)) {
                continue;
            }

            if (!isset($grouped[$ip])) {
                $grouped[$ip] = [
                    'ip' => $ip,
                    'connections' => 0,
                    'tcp' => 0,
                    'udp' => 0,
                    'other' => 0,
                    'bytes_in' => 0,
                    'bytes_out' => 0,
                ];
            }

            $grouped[$ip]['connections']++;
            
            $protocol = strtolower($conn['protocol'] ?? '');
            if ($protocol === 'tcp') {
                $grouped[$ip]['tcp']++;
            } elseif ($protocol === 'udp') {
                $grouped[$ip]['udp']++;
            } else {
                $grouped[$ip]['other']++;
            }

            // Parse bytes if available
            if (isset($conn['orig-bytes'])) {
                $grouped[$ip]['bytes_out'] += (int)$conn['orig-bytes'];
            }
            if (isset($conn['repl-bytes'])) {
                $grouped[$ip]['bytes_in'] += (int)$conn['repl-bytes'];
            }
        }

        return array_values($grouped);
    }
}
