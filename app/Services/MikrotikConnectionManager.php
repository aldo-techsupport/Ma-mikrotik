<?php

namespace App\Services;

use App\Models\Router;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

/**
 * Manages persistent Mikrotik connections
 * Keeps connections alive while users are active
 */
class MikrotikConnectionManager
{
    protected static array $activeConnections = [];
    protected static int $connectionTimeout = 300; // 5 minutes

    /**
     * Get or create a persistent connection
     */
    public static function getConnection(Router $router): MikrotikService
    {
        $connectionKey = "mikrotik_conn_{$router->id}";
        
        // Check if connection exists and is still valid
        if (isset(self::$activeConnections[$connectionKey])) {
            $connection = self::$activeConnections[$connectionKey];
            
            // Update last activity time
            Cache::put("mikrotik_activity_{$router->id}", now(), self::$connectionTimeout);
            
            return $connection['service'];
        }

        // Create new connection
        try {
            $service = new MikrotikService($router);
            
            self::$activeConnections[$connectionKey] = [
                'service' => $service,
                'router_id' => $router->id,
                'created_at' => now(),
            ];
            
            // Mark connection as active
            Cache::put("mikrotik_activity_{$router->id}", now(), self::$connectionTimeout);
            
            Log::info("Mikrotik persistent connection created for router {$router->id}");
            
            return $service;
        } catch (\Exception $e) {
            Log::error("Failed to create Mikrotik connection: " . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Keep connection alive (called on user activity)
     */
    public static function keepAlive(int $routerId): void
    {
        Cache::put("mikrotik_activity_{$routerId}", now(), self::$connectionTimeout);
    }

    /**
     * Check if there are any active users for a router
     */
    public static function hasActiveUsers(int $routerId): bool
    {
        return Cache::has("mikrotik_activity_{$routerId}");
    }

    /**
     * Close connection for a specific router
     */
    public static function closeConnection(int $routerId): void
    {
        $connectionKey = "mikrotik_conn_{$routerId}";
        
        if (isset(self::$activeConnections[$connectionKey])) {
            unset(self::$activeConnections[$connectionKey]);
            Cache::forget("mikrotik_activity_{$routerId}");
            Log::info("Mikrotik connection closed for router {$routerId}");
        }
    }

    /**
     * Cleanup inactive connections
     * Should be called periodically (e.g., via scheduled task)
     */
    public static function cleanupInactiveConnections(): void
    {
        foreach (self::$activeConnections as $key => $connection) {
            $routerId = $connection['router_id'];
            
            if (!self::hasActiveUsers($routerId)) {
                self::closeConnection($routerId);
                Log::info("Cleaned up inactive connection for router {$routerId}");
            }
        }
    }

    /**
     * Get connection statistics
     */
    public static function getStats(): array
    {
        return [
            'active_connections' => count(self::$activeConnections),
            'connections' => array_map(function ($conn) {
                return [
                    'router_id' => $conn['router_id'],
                    'created_at' => $conn['created_at']->toDateTimeString(),
                    'has_active_users' => self::hasActiveUsers($conn['router_id']),
                ];
            }, self::$activeConnections),
        ];
    }
}
