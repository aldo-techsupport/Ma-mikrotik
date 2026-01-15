<?php

namespace App\Services;

use App\Models\Router;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class MikrotikSessionManager
{
    protected const SESSION_TIMEOUT = 300; // 5 minutes in seconds
    protected const CLEANUP_INTERVAL = 60; // Check every minute
    
    /**
     * Get or create a persistent connection for a router
     * 
     * Note: We store connection data in static property instead of cache
     * because connection objects cannot be serialized
     */
    protected static array $connections = [];
    
    public static function getConnection(Router $router)
    {
        $sessionKey = self::getSessionKey($router);
        $lastActivityKey = self::getLastActivityKey($router);
        
        // Update last activity timestamp
        Cache::put($lastActivityKey, now()->timestamp, self::SESSION_TIMEOUT + 60);
        
        // Try to get existing connection from static property
        if (isset(self::$connections[$sessionKey])) {
            Log::info("Reusing existing Mikrotik connection for router {$router->id}");
            return self::$connections[$sessionKey];
        }
        
        // Create new connection
        Log::info("Creating new Mikrotik connection for router {$router->id}");
        
        if ($router->api_type === 'api') {
            $connection = new MikrotikApi($router);
        } else {
            $connection = new MikrotikRest($router);
        }
        
        // Store connection in static property (not cache)
        self::$connections[$sessionKey] = $connection;
        
        return $connection;
    }
    
    /**
     * Update activity timestamp for a router connection
     */
    public static function updateActivity(Router $router): void
    {
        $lastActivityKey = self::getLastActivityKey($router);
        Cache::put($lastActivityKey, now()->timestamp, self::SESSION_TIMEOUT + 60);
    }
    
    /**
     * Check if connection should be kept alive
     */
    public static function shouldKeepAlive(Router $router): bool
    {
        $lastActivityKey = self::getLastActivityKey($router);
        $lastActivityTimestamp = Cache::get($lastActivityKey);
        
        if (!$lastActivityTimestamp) {
            return false;
        }
        
        $inactiveSeconds = now()->timestamp - $lastActivityTimestamp;
        return $inactiveSeconds < self::SESSION_TIMEOUT;
    }
    
    /**
     * Manually disconnect a router session
     */
    public static function disconnect(Router $router): void
    {
        $sessionKey = self::getSessionKey($router);
        $lastActivityKey = self::getLastActivityKey($router);
        
        // Remove from static connections
        unset(self::$connections[$sessionKey]);
        
        // Remove activity timestamp
        Cache::forget($lastActivityKey);
        
        Log::info("Manually disconnected Mikrotik session for router {$router->id}");
    }
    
    /**
     * Cleanup inactive sessions
     */
    public static function cleanupInactiveSessions(): int
    {
        $cleaned = 0;
        $allRouters = \App\Models\Router::all();
        
        foreach ($allRouters as $router) {
            if (!self::shouldKeepAlive($router)) {
                $sessionKey = self::getSessionKey($router);
                
                // Check if connection exists in static property
                if (isset(self::$connections[$sessionKey])) {
                    self::disconnect($router);
                    $cleaned++;
                }
            }
        }
        
        if ($cleaned > 0) {
            Log::info("Cleaned up {$cleaned} inactive Mikrotik sessions");
        }
        
        return $cleaned;
    }
    
    /**
     * Get session cache key for a router
     */
    protected static function getSessionKey(Router $router): string
    {
        return "mikrotik_session_{$router->id}";
    }
    
    /**
     * Get last activity cache key for a router
     */
    protected static function getLastActivityKey(Router $router): string
    {
        return "mikrotik_last_activity_{$router->id}";
    }
    
    /**
     * Get session info for debugging
     */
    public static function getSessionInfo(Router $router): array
    {
        $sessionKey = self::getSessionKey($router);
        $lastActivityKey = self::getLastActivityKey($router);
        
        // Check if connection exists in static property
        $hasConnection = isset(self::$connections[$sessionKey]);
        $lastActivityTimestamp = Cache::get($lastActivityKey);
        
        $inactiveSeconds = null;
        $lastActivityFormatted = null;
        
        if ($lastActivityTimestamp) {
            $inactiveSeconds = now()->timestamp - $lastActivityTimestamp;
            $lastActivityFormatted = date('Y-m-d H:i:s', $lastActivityTimestamp);
        }
        
        return [
            'router_id' => $router->id,
            'has_connection' => $hasConnection,
            'last_activity' => $lastActivityFormatted,
            'inactive_seconds' => $inactiveSeconds,
            'will_expire_in' => $inactiveSeconds !== null ? max(0, self::SESSION_TIMEOUT - $inactiveSeconds) : null,
            'should_keep_alive' => self::shouldKeepAlive($router),
        ];
    }
}
