<?php

namespace App\Services;

use App\Models\Router;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

/**
 * Mikrotik Connection Pool using APCu/Redis for persistent connections
 * 
 * This service manages connection lifecycle to prevent constant login/logout
 */
class MikrotikConnectionPool
{
    protected const CONNECTION_TTL = 300; // 5 minutes
    protected const LOCK_TTL = 10; // 10 seconds for lock
    
    /**
     * Get connection info from cache
     */
    public static function getConnectionInfo(Router $router): ?array
    {
        $key = self::getConnectionKey($router);
        return Cache::get($key);
    }
    
    /**
     * Store connection info in cache
     */
    public static function storeConnectionInfo(Router $router, array $info): void
    {
        $key = self::getConnectionKey($router);
        Cache::put($key, $info, self::CONNECTION_TTL);
        
        // Update last activity
        self::updateActivity($router);
    }
    
    /**
     * Update last activity timestamp
     */
    public static function updateActivity(Router $router): void
    {
        $key = self::getActivityKey($router);
        Cache::put($key, now()->timestamp, self::CONNECTION_TTL);
    }
    
    /**
     * Check if connection is still active
     */
    public static function isActive(Router $router): bool
    {
        $key = self::getActivityKey($router);
        $lastActivity = Cache::get($key);
        
        if (!$lastActivity) {
            return false;
        }
        
        $inactiveSeconds = now()->timestamp - $lastActivity;
        return $inactiveSeconds < self::CONNECTION_TTL;
    }
    
    /**
     * Mark connection for cleanup
     */
    public static function markForCleanup(Router $router): void
    {
        $key = self::getConnectionKey($router);
        Cache::forget($key);
        
        $activityKey = self::getActivityKey($router);
        Cache::forget($activityKey);
        
        Log::info("Marked Mikrotik connection for cleanup: router {$router->id}");
    }
    
    /**
     * Get connection cache key
     */
    protected static function getConnectionKey(Router $router): string
    {
        return "mikrotik_conn_{$router->id}";
    }
    
    /**
     * Get activity cache key
     */
    protected static function getActivityKey(Router $router): string
    {
        return "mikrotik_activity_{$router->id}";
    }
    
    /**
     * Acquire lock for connection
     */
    public static function acquireLock(Router $router): bool
    {
        $key = "mikrotik_lock_{$router->id}";
        return Cache::add($key, true, self::LOCK_TTL);
    }
    
    /**
     * Release lock for connection
     */
    public static function releaseLock(Router $router): void
    {
        $key = "mikrotik_lock_{$router->id}";
        Cache::forget($key);
    }
}
