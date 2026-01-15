<?php

namespace App\Services;

use App\Models\Router;

class MikrotikService
{
    protected Router $router;
    protected $client;

    public function __construct(Router $router)
    {
        $this->router = $router;
        
        // Use persistent connection from session manager
        $this->client = MikrotikSessionManager::getConnection($router);
    }

    public function getClient()
    {
        return $this->client;
    }

    /**
     * Get interfaces
     */
    public function getInterfaces(): array
    {
        if ($this->router->api_type === 'api') {
            $result = $this->client->query('/interface/print');
            
            if ($result['success']) {
                // Transform API response to match REST format
                return [
                    'success' => true,
                    'data' => is_array($result['data']) ? $result['data'] : [],
                ];
            }
            
            return [
                'success' => false,
                'data' => [],
                'message' => $result['message'] ?? 'Failed to fetch interfaces',
            ];
        }
        
        $result = $this->client->get('/interface');
        
        if (!$result['success'] || !isset($result['data'])) {
            return [
                'success' => false,
                'data' => [],
                'message' => $result['message'] ?? 'Failed to fetch interfaces',
            ];
        }
        
        return [
            'success' => true,
            'data' => is_array($result['data']) ? $result['data'] : [],
        ];
    }

    /**
     * Update interface
     */
    public function updateInterface(string $id, array $data): array
    {
        if ($this->router->api_type === 'api') {
            return $this->client->set('/interface', $id, $data);
        }
        
        return $this->client->patch("/interface/{$id}", $data);
    }

    /**
     * Get IP addresses
     */
    public function getIpAddresses(): array
    {
        if ($this->router->api_type === 'api') {
            $result = $this->client->query('/ip/address/print');
            
            if ($result['success']) {
                return [
                    'success' => true,
                    'data' => $result['data'],
                ];
            }
            
            return $result;
        }
        
        return $this->client->get('/ip/address');
    }

    /**
     * Add IP address
     */
    public function addIpAddress(array $data): array
    {
        if ($this->router->api_type === 'api') {
            return $this->client->add('/ip/address', $data);
        }
        
        return $this->client->post('/ip/address', $data);
    }

    /**
     * Delete IP address
     */
    public function deleteIpAddress(string $id): array
    {
        if ($this->router->api_type === 'api') {
            return $this->client->remove('/ip/address', $id);
        }
        
        return $this->client->delete("/ip/address/{$id}");
    }

    /**
     * Get queue simple
     */
    public function getQueueSimple(): array
    {
        if ($this->router->api_type === 'api') {
            $result = $this->client->query('/queue/simple/print');
            
            if ($result['success']) {
                return [
                    'success' => true,
                    'data' => $result['data'],
                ];
            }
            
            return $result;
        }
        
        return $this->client->get('/queue/simple');
    }

    /**
     * Add queue simple
     */
    public function addQueueSimple(array $data): array
    {
        if ($this->router->api_type === 'api') {
            return $this->client->add('/queue/simple', $data);
        }
        
        return $this->client->post('/queue/simple', $data);
    }

    /**
     * Update queue simple
     */
    public function updateQueueSimple(string $id, array $data): array
    {
        if ($this->router->api_type === 'api') {
            return $this->client->set('/queue/simple', $id, $data);
        }
        
        return $this->client->patch("/queue/simple/{$id}", $data);
    }

    /**
     * Delete queue simple
     */
    public function deleteQueueSimple(string $id): array
    {
        if ($this->router->api_type === 'api') {
            return $this->client->remove('/queue/simple', $id);
        }
        
        return $this->client->delete("/queue/simple/{$id}");
    }

    /**
     * Get system resource
     */
    public function getSystemResource(): array
    {
        if ($this->router->api_type === 'api') {
            $result = $this->client->query('/system/resource/print');
            
            if ($result['success'] && isset($result['data'][0])) {
                return [
                    'success' => true,
                    'data' => $result['data'][0],
                ];
            }
            
            return $result;
        }
        
        return $this->client->get('/system/resource');
    }

    /**
     * Get system logs
     */
    public function getSystemLogs(int $limit = 50): array
    {
        if ($this->router->api_type === 'api') {
            // For API, use /log endpoint without /print
            $result = $this->client->query('/log');
            
            if ($result['success']) {
                // Check if data is array before processing
                if (is_array($result['data'])) {
                    // Limit and reverse to get latest logs first
                    $logs = array_slice(array_reverse($result['data']), 0, $limit);
                } else {
                    $logs = [];
                }
                
                return [
                    'success' => true,
                    'data' => $logs,
                ];
            }
            
            // Return empty array on failure
            return [
                'success' => false,
                'data' => [],
                'message' => $result['message'] ?? 'Failed to fetch logs',
            ];
        }
        
        $result = $this->client->get('/log');
        
        if ($result['success']) {
            // Limit logs - check if data is array
            $logs = is_array($result['data']) ? array_slice($result['data'], 0, $limit) : [];
            
            return [
                'success' => true,
                'data' => $logs,
            ];
        }
        
        // Return empty array on failure
        return [
            'success' => false,
            'data' => [],
            'message' => $result['message'] ?? 'Failed to fetch logs',
        ];
    }

    /**
     * Get DHCP server leases
     */
    public function getDhcpLeases(): array
    {
        if ($this->router->api_type === 'api') {
            $result = $this->client->query('/ip/dhcp-server/lease/print');
            
            if ($result['success']) {
                return [
                    'success' => true,
                    'data' => $result['data'],
                ];
            }
            
            return $result;
        }
        
        return $this->client->get('/ip/dhcp-server/lease');
    }

    /**
     * Add DHCP lease
     */
    public function addDhcpLease(array $data): array
    {
        if ($this->router->api_type === 'api') {
            return $this->client->add('/ip/dhcp-server/lease', $data);
        }
        
        return $this->client->post('/ip/dhcp-server/lease', $data);
    }

    /**
     * Update DHCP lease
     */
    public function updateDhcpLease(string $id, array $data): array
    {
        if ($this->router->api_type === 'api') {
            return $this->client->set('/ip/dhcp-server/lease', $id, $data);
        }
        
        return $this->client->patch("/ip/dhcp-server/lease/{$id}", $data);
    }

    /**
     * Delete DHCP lease
     */
    public function deleteDhcpLease(string $id): array
    {
        if ($this->router->api_type === 'api') {
            return $this->client->remove('/ip/dhcp-server/lease', $id);
        }
        
        return $this->client->delete("/ip/dhcp-server/lease/{$id}");
    }

    /**
     * Get available IP addresses from DHCP server networks
     */
    public function getAvailableIpAddresses(): array
    {
        try {
            // Get existing leases first to know which IPs are used
            $leasesResult = $this->getDhcpLeases();
            $usedIps = [];
            $serverNames = [];
            
            if ($leasesResult['success']) {
                foreach ($leasesResult['data'] as $lease) {
                    if (isset($lease['address'])) {
                        $usedIps[] = $lease['address'];
                    }
                    // Collect server names from leases to know which DHCP server is active
                    if (isset($lease['server'])) {
                        $serverNames[$lease['server']] = true;
                    }
                }
            }



            // Get DHCP server networks
            if ($this->router->api_type === 'api') {
                $networksResult = $this->client->query('/ip/dhcp-server/network/print');
            } else {
                $networksResult = $this->client->get('/ip/dhcp-server/network');
            }

            if (!$networksResult['success'] || empty($networksResult['data'])) {
                return ['success' => true, 'data' => []];
            }

            // Get IP addresses from networks
            $availableIps = [];
            
            foreach ($networksResult['data'] as $network) {
                if (!isset($network['address'])) {
                    continue;
                }

                // Parse network address (e.g., "192.168.40.0/24")
                $parts = explode('/', $network['address']);
                if (count($parts) !== 2) {
                    continue;
                }

                $networkIp = $parts[0];
                $cidr = (int)$parts[1];

                // Calculate network range
                $ipLong = ip2long($networkIp);
                if ($ipLong === false) {
                    continue;
                }
                
                $mask = -1 << (32 - $cidr);
                $networkLong = $ipLong & $mask;
                $broadcastLong = $networkLong | ~$mask;

                // Check if any lease belongs to this network
                $hasLeaseInNetwork = false;
                foreach ($usedIps as $usedIp) {
                    $usedIpLong = ip2long($usedIp);
                    if ($usedIpLong !== false && ($usedIpLong & $mask) === $networkLong) {
                        $hasLeaseInNetwork = true;
                        break;
                    }
                }

                // Only process networks that have active leases (meaning they're in use)
                if (!$hasLeaseInNetwork && count($usedIps) > 0) {
                    continue;
                }

                // Generate available IPs (skip network and broadcast addresses)
                // Limit to reasonable range to avoid memory issues
                $maxIps = min(254, ($broadcastLong - $networkLong - 1));
                
                for ($i = 1; $i <= $maxIps; $i++) {
                    $ip = long2ip($networkLong + $i);
                    
                    // Skip if IP is already used
                    if (!in_array($ip, $usedIps)) {
                        $availableIps[] = $ip;
                    }

                    // No limit - show all available IPs in the network
                }
            }

            return [
                'success' => true,
                'data' => $availableIps,
            ];
        } catch (\Exception $e) {
            return [
                'success' => false,
                'message' => $e->getMessage(),
                'data' => [],
            ];
        }
    }

    /**
     * Get firewall filter rules
     */
    public function getFirewallRules(): array
    {
        if ($this->router->api_type === 'api') {
            $result = $this->client->query('/ip/firewall/filter/print');
            
            if ($result['success']) {
                return [
                    'success' => true,
                    'data' => $result['data'],
                ];
            }
            
            return $result;
        }
        
        return $this->client->get('/ip/firewall/filter');
    }

    /**
     * Add firewall rule
     */
    public function addFirewallRule(array $data): array
    {
        if ($this->router->api_type === 'api') {
            return $this->client->add('/ip/firewall/filter', $data);
        }
        
        return $this->client->post('/ip/firewall/filter', $data);
    }

    /**
     * Update firewall rule
     */
    public function updateFirewallRule(string $id, array $data): array
    {
        if ($this->router->api_type === 'api') {
            return $this->client->set('/ip/firewall/filter', $id, $data);
        }
        
        return $this->client->patch("/ip/firewall/filter/{$id}", $data);
    }

    /**
     * Delete firewall rule
     */
    public function deleteFirewallRule(string $id): array
    {
        if ($this->router->api_type === 'api') {
            return $this->client->remove('/ip/firewall/filter', $id);
        }
        
        return $this->client->delete("/ip/firewall/filter/{$id}");
    }

    /**
     * Get firewall connections (connection tracking)
     */
    public function getFirewallConnections(): array
    {
        if ($this->router->api_type === 'api') {
            $result = $this->client->query('/ip/firewall/connection/print');
            
            if ($result['success']) {
                return [
                    'success' => true,
                    'data' => $result['data'],
                ];
            }
            
            return $result;
        }
        
        return $this->client->get('/ip/firewall/connection');
    }

    /**
     * Get accounting data (traffic per IP)
     */
    public function getAccountingData(): array
    {
        if ($this->router->api_type === 'api') {
            $result = $this->client->query('/ip/accounting/snapshot/print');
            
            if ($result['success']) {
                return [
                    'success' => true,
                    'data' => $result['data'],
                ];
            }
            
            return $result;
        }
        
        return $this->client->get('/ip/accounting/snapshot');
    }

}
