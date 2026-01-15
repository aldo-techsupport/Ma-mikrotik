<?php

namespace App\Services;

use App\Models\Router;
use RouterOS\Client;
use RouterOS\Config;
use RouterOS\Query;
use Illuminate\Support\Facades\Log;

class MikrotikApi
{
    protected ?Client $client = null;
    protected ?Router $router;
    protected static array $instances = [];

    public function __construct(?Router $router = null)
    {
        $this->router = $router;
        
        if ($router) {
            // Check if we already have an instance for this router in current request
            $key = "router_{$router->id}";
            if (isset(self::$instances[$key])) {
                $this->client = self::$instances[$key];
                Log::info("Reusing Mikrotik API connection in same request for router {$router->id}");
            } else {
                $this->connect();
                self::$instances[$key] = $this->client;
            }
        }
    }

    /**
     * Connect to Mikrotik using API with persistent connection
     */
    protected function connect(): void
    {
        try {
            // Parse host and port from router
            $host = $this->router->host;
            $port = $this->router->port;
            
            // Remove protocol if exists
            $host = preg_replace('/^https?:\/\//', '', $host);
            
            // Check if host contains port
            if (preg_match('/^(.+):(\d+)$/', $host, $matches)) {
                $host = $matches[1];
                $publicPort = (int) $matches[2];
            } else {
                $publicPort = $port;
            }

            $config = new Config([
                'host' => $host,
                'user' => $this->router->username,
                'pass' => $this->router->password,
                'port' => $publicPort,
                'timeout' => 30, // Increased timeout for persistent connection
                'attempts' => 2,
                'delay' => 1,
            ]);

            $this->client = new Client($config);
            
            // Keep connection alive - don't close after each request
            // The RouterOS library will maintain the socket connection
        } catch (\Exception $e) {
            $message = $e->getMessage();
            
            // Provide more helpful error messages
            if (strpos($message, 'Invalid user name or password') !== false) {
                $message = 'Invalid username or password. Please check: 1) Username is correct, 2) Password is correct, 3) User has API access permission in Mikrotik';
            } elseif (strpos($message, 'Connection refused') !== false) {
                $message = 'Connection refused. Please check: 1) Mikrotik is online, 2) API service is enabled, 3) Firewall allows connection';
            } elseif (strpos($message, 'timed out') !== false || strpos($message, 'timeout') !== false) {
                $message = 'Connection timeout. Please check: 1) Mikrotik is online, 2) Port is correct, 3) Firewall allows connection';
            }
            
            Log::error('Mikrotik API Connection Error: ' . $message);
            throw new \Exception($message);
        }
    }
    
    /**
     * Destructor - keep connection alive, don't logout
     */
    public function __destruct()
    {
        // Don't close connection here - let it timeout naturally
        // This prevents constant login/logout in Mikrotik logs
    }

    /**
     * Execute query and return results
     */
    public function query(string $endpoint, array $where = []): array
    {
        try {
            if (!$this->client) {
                throw new \Exception('Not connected to Mikrotik');
            }

            $query = new Query($endpoint);
            
            foreach ($where as $key => $value) {
                $query->where($key, $value);
            }

            $response = $this->client->query($query)->read();

            return [
                'success' => true,
                'data' => $response,
            ];
        } catch (\Exception $e) {
            Log::error('Mikrotik API Query Error: ' . $e->getMessage());
            return [
                'success' => false,
                'message' => $e->getMessage(),
            ];
        }
    }

    /**
     * Add new item
     */
    public function add(string $endpoint, array $data): array
    {
        try {
            if (!$this->client) {
                throw new \Exception('Not connected to Mikrotik');
            }

            $query = (new Query($endpoint . '/add'));
            
            foreach ($data as $key => $value) {
                $query->equal($key, $value);
            }

            $response = $this->client->query($query)->read();

            return [
                'success' => true,
                'data' => $response,
            ];
        } catch (\Exception $e) {
            Log::error('Mikrotik API Add Error: ' . $e->getMessage());
            return [
                'success' => false,
                'message' => $e->getMessage(),
            ];
        }
    }

    /**
     * Update item
     */
    public function set(string $endpoint, string $id, array $data): array
    {
        try {
            if (!$this->client) {
                throw new \Exception('Not connected to Mikrotik');
            }

            $query = (new Query($endpoint . '/set'))
                ->equal('.id', $id);
            
            foreach ($data as $key => $value) {
                $query->equal($key, $value);
            }

            $this->client->query($query)->read();

            return [
                'success' => true,
                'data' => [],
            ];
        } catch (\Exception $e) {
            Log::error('Mikrotik API Set Error: ' . $e->getMessage());
            return [
                'success' => false,
                'message' => $e->getMessage(),
            ];
        }
    }

    /**
     * Remove item
     */
    public function remove(string $endpoint, string $id): array
    {
        try {
            if (!$this->client) {
                throw new \Exception('Not connected to Mikrotik');
            }

            $query = (new Query($endpoint . '/remove'))
                ->equal('.id', $id);

            $this->client->query($query)->read();

            return [
                'success' => true,
                'data' => [],
            ];
        } catch (\Exception $e) {
            Log::error('Mikrotik API Remove Error: ' . $e->getMessage());
            return [
                'success' => false,
                'message' => $e->getMessage(),
            ];
        }
    }

    /**
     * Get system resource
     */
    public function getSystemResource(): array
    {
        return $this->query('/system/resource/print');
    }

    /**
     * Get interfaces
     */
    public function getInterfaces(): array
    {
        return $this->query('/interface');
    }

    /**
     * Get IP addresses
     */
    public function getIpAddresses(): array
    {
        return $this->query('/ip/address');
    }

    /**
     * Get queue simple
     */
    public function getQueueSimple(): array
    {
        return $this->query('/queue/simple');
    }
}
