<?php

namespace App\Http\Controllers;

use App\Models\Router;
use App\Services\MikrotikService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DhcpLeaseController extends Controller
{
    public function index()
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return Inertia::render('DhcpLeases/Index', [
                'leases' => [],
                'availableIps' => [],
                'error' => 'Please select a router first',
            ]);
        }

        $router = Router::find($routerId);

        if (!$router) {
            return Inertia::render('DhcpLeases/Index', [
                'leases' => [],
                'availableIps' => [],
                'error' => 'Selected router not found',
            ]);
        }

        try {
            // Use optimized service with caching
            $optimized = new \App\Services\MikrotikOptimized($router);
            $result = $optimized->getCached('dhcp', 30);
            
            // Available IPs calculation is expensive, cache it separately
            $availableIps = \Illuminate\Support\Facades\Cache::remember(
                "router_{$routerId}_available_ips",
                60,
                function () use ($router) {
                    // Use persistent connection
                    $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
                    return $mikrotik->getAvailableIpAddresses();
                }
            );

            return Inertia::render('DhcpLeases/Index', [
                'leases' => $result['success'] ? $result['data'] : [],
                'availableIps' => $availableIps['success'] ? $availableIps['data'] : [],
                'router' => $router,
                'error' => !$result['success'] ? ($result['message'] ?? 'Failed to fetch DHCP leases') : null,
            ]);
        } catch (\Exception $e) {
            return Inertia::render('DhcpLeases/Index', [
                'leases' => [],
                'availableIps' => [],
                'error' => 'Connection error: ' . $e->getMessage(),
            ]);
        }
    }

    public function debug()
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return response()->json(['error' => 'Please select a router first']);
        }

        $router = Router::find($routerId);

        if (!$router) {
            return response()->json(['error' => 'Selected router not found']);
        }

        try {
            // Use persistent connection
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            
            // Get DHCP servers
            if ($router->api_type === 'api') {
                $servers = $mikrotik->getClient()->query('/ip/dhcp-server/print');
                $networks = $mikrotik->getClient()->query('/ip/dhcp-server/network/print');
            } else {
                $servers = $mikrotik->getClient()->get('/ip/dhcp-server');
                $networks = $mikrotik->getClient()->get('/ip/dhcp-server/network');
            }
            
            $leases = $mikrotik->getDhcpLeases();
            $availableIps = $mikrotik->getAvailableIpAddresses();

            return response()->json([
                'servers' => $servers,
                'networks' => $networks,
                'leases' => $leases,
                'availableIps' => $availableIps,
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()]);
        }
    }

    public function store(Request $request)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return redirect()->back()->withErrors(['error' => 'Please select a router first']);
        }

        $router = Router::find($routerId);

        if (!$router) {
            return redirect()->back()->withErrors(['error' => 'Selected router not found']);
        }

        $validated = $request->validate([
            'address' => ['required', 'ip'],
            'mac-address' => ['required', 'string'],
            'comment' => ['nullable', 'string'],
        ]);

        try {
            // Use persistent connection
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            $result = $mikrotik->addDhcpLease($validated);

            if ($result['success']) {
                // Clear cache after modification
                $optimized = new \App\Services\MikrotikOptimized($router);
                $optimized->clearCache('dhcp');
                \Illuminate\Support\Facades\Cache::forget("router_{$routerId}_available_ips");
                return redirect()->back()->with('success', 'DHCP lease added successfully');
            }

            return redirect()->back()->withErrors(['error' => $result['message'] ?? 'Failed to add DHCP lease']);
        } catch (\Exception $e) {
            \Log::error('Exception adding DHCP lease', [
                'message' => $e->getMessage(),
                'router_id' => $routerId,
            ]);
            return redirect()->back()->withErrors(['error' => 'Connection error: ' . $e->getMessage()]);
        }
    }

    public function update(Request $request, string $id)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return redirect()->back()->withErrors(['error' => 'Please select a router first']);
        }

        $router = Router::find($routerId);

        if (!$router) {
            return redirect()->back()->withErrors(['error' => 'Selected router not found']);
        }

        $validated = $request->validate([
            'address' => ['nullable', 'ip'],
            'mac-address' => ['nullable', 'string'],
            'comment' => ['nullable', 'string'],
        ]);

        try {
            // Decode the ID in case it's URL encoded
            $decodedId = urldecode($id);
            
            // Use persistent connection
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            $result = $mikrotik->updateDhcpLease($decodedId, $validated);

            if ($result['success']) {
                // Clear cache after modification
                $optimized = new \App\Services\MikrotikOptimized($router);
                $optimized->clearCache('dhcp');
                \Illuminate\Support\Facades\Cache::forget("router_{$routerId}_available_ips");
                return redirect()->back()->with('success', 'DHCP lease updated successfully');
            }

            return redirect()->back()->withErrors(['error' => $result['message'] ?? 'Failed to update DHCP lease']);
        } catch (\Exception $e) {
            return redirect()->back()->withErrors(['error' => 'Connection error: ' . $e->getMessage()]);
        }
    }

    public function destroy(string $id)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return redirect()->back()->withErrors(['error' => 'Please select a router first']);
        }

        $router = Router::find($routerId);

        if (!$router) {
            return redirect()->back()->withErrors(['error' => 'Selected router not found']);
        }

        try {
            // Decode the ID in case it's URL encoded
            $decodedId = urldecode($id);
            
            // Use persistent connection
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            $result = $mikrotik->deleteDhcpLease($decodedId);

            if ($result['success']) {
                // Clear cache after modification
                $optimized = new \App\Services\MikrotikOptimized($router);
                $optimized->clearCache('dhcp');
                \Illuminate\Support\Facades\Cache::forget("router_{$routerId}_available_ips");
                return redirect()->back()->with('success', 'DHCP lease deleted successfully');
            }

            return redirect()->back()->withErrors(['error' => $result['message'] ?? 'Failed to delete DHCP lease']);
        } catch (\Exception $e) {
            return redirect()->back()->withErrors(['error' => 'Connection error: ' . $e->getMessage()]);
        }
    }
}
