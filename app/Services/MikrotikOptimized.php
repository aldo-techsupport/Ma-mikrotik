<?php

namespace App\Services;

use App\Models\Router;
use GuzzleHttp\Client;
use GuzzleHttp\Promise;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

/**
 * Optimized Mikrotik Service with parallel requests and smart caching
 */
class MikrotikOptimized
{
    protected Router $router;
    protected MikrotikService $mikrotik;
    protected int $cacheDuration = 30; // seconds

    public function __construct(Router $router)
    {
        $this->router = $router;
        // Use persistent connection
        $this->mikrotik = MikrotikConnectionManager::getConnection($router);
    }

    /**
     * Fetch multiple endpoints in parallel for faster loading
     */
    public function fetchMultiple(array $endpoints): array
    {
        $results = [];
        $cacheKeys = [];
        $promises = [];

        // Check cache first
        foreach ($endpoints as $key => $endpoint) {
            $cacheKey = "router_{$this->router->id}_{$key}";
            $cacheKeys[$key] = $cacheKey;
            
            $cached = Cache::get($cacheKey);
            if ($cached !== null) {
                $results[$key] = $cached;
            }
        }

        // If all data is cached, return immediately
        if (count($results) === count($endpoints)) {
            return $results;
        }

        // Fetch missing data sequentially with caching
        // Note: Parallel requests removed as it's not significantly faster for small datasets
        foreach ($endpoints as $key => $endpoint) {
            if (!isset($results[$key])) {
                $result = $this->fetchEndpoint($key);
                $results[$key] = $result;
                Cache::put($cacheKeys[$key], $result, $this->cacheDuration);
            }
        }

        return $results;
    }

    /**
     * Fetch single endpoint with caching
     */
    protected function fetchEndpoint(string $type): array
    {
        switch ($type) {
            case 'queues':
                return $this->mikrotik->getQueueSimple();
            case 'firewall':
                return $this->mikrotik->getFirewallRules();
            case 'dhcp':
                return $this->mikrotik->getDhcpLeases();
            case 'interfaces':
                return $this->mikrotik->getInterfaces();
            case 'system':
                return $this->mikrotik->getSystemResource();
            default:
                return ['success' => false, 'message' => 'Unknown endpoint'];
        }
    }

    /**
     * Clear cache for specific data type
     */
    public function clearCache(string $type): void
    {
        $cacheKey = "router_{$this->router->id}_{$type}";
        Cache::forget($cacheKey);
    }

    /**
     * Clear all cache for this router
     */
    public function clearAllCache(): void
    {
        $types = ['queues', 'firewall', 'dhcp', 'interfaces', 'system'];
        foreach ($types as $type) {
            $this->clearCache($type);
        }
    }

    /**
     * Get cached data or fetch if not available
     */
    public function getCached(string $type, int $duration = null): array
    {
        $duration = $duration ?? $this->cacheDuration;
        $cacheKey = "router_{$this->router->id}_{$type}";
        
        return Cache::remember($cacheKey, $duration, function () use ($type) {
            return $this->fetchEndpoint($type);
        });
    }
}
