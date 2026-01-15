<?php

namespace App\Http\Controllers;

use App\Models\Router;
use App\Services\MikrotikService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return Inertia::render('Dashboard', [
                'systemInfo' => null,
                'interfaces' => [],
                'logs' => [],
                'error' => 'Please select a router first',
            ]);
        }

        $router = Router::find($routerId);

        if (!$router) {
            return Inertia::render('Dashboard', [
                'systemInfo' => null,
                'interfaces' => [],
                'logs' => [],
                'error' => 'Selected router not found',
            ]);
        }

        try {
            // Cache dashboard data for 60 seconds to reduce load
            $cacheKey = "dashboard_data_{$routerId}";
            
            $data = cache()->remember($cacheKey, 60, function () use ($router) {
                // Use persistent connection
                $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
                
                // Get system resource
                $systemResult = $mikrotik->getSystemResource();
                $systemInfo = $systemResult['success'] ? $systemResult['data'] : null;
                
                // Get interfaces with traffic
                $interfacesResult = $mikrotik->getInterfaces();
                $interfaces = $interfacesResult['success'] && is_array($interfacesResult['data']) ? $interfacesResult['data'] : [];
                
                // Get system logs
                $logsResult = $mikrotik->getSystemLogs();
                $logs = $logsResult['success'] && is_array($logsResult['data']) ? $logsResult['data'] : [];
                
                return [
                    'systemInfo' => $systemInfo,
                    'interfaces' => $interfaces,
                    'logs' => $logs,
                ];
            });

            return Inertia::render('Dashboard', array_merge($data, [
                'router' => $router,
            ]));
        } catch (\Exception $e) {
            return Inertia::render('Dashboard', [
                'systemInfo' => null,
                'interfaces' => [],
                'logs' => [],
                'error' => 'Connection error: ' . $e->getMessage(),
            ]);
        }
    }

    /**
     * Get real-time system info (CPU, Memory, Storage)
     */
    public function systemInfo(Request $request)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return response()->json([
                'success' => false,
                'message' => 'Please select a router first',
            ], 400);
        }

        $router = Router::find($routerId);

        if (!$router) {
            return response()->json([
                'success' => false,
                'message' => 'Selected router not found',
            ], 404);
        }

        try {
            // Use persistent connection
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            $result = $mikrotik->getSystemResource();
            
            return response()->json($result);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Connection error: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get real-time traffic data
     */
    public function traffic(Request $request)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return response()->json([
                'success' => false,
                'message' => 'Please select a router first',
            ], 400);
        }

        $router = Router::find($routerId);

        if (!$router) {
            return response()->json([
                'success' => false,
                'message' => 'Selected router not found',
            ], 404);
        }

        try {
            // Cache traffic data for 3 seconds (matching frontend refresh rate)
            $cacheKey = "traffic_data_{$routerId}";
            
            $result = cache()->remember($cacheKey, 3, function () use ($router) {
                // Use persistent connection
                $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
                return $mikrotik->getInterfaces();
            });

            // Ensure data is always an array
            if (!isset($result['data']) || !is_array($result['data'])) {
                $result['data'] = [];
            }
            
            return response()->json($result);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Connection error: ' . $e->getMessage(),
            ], 500);
        }
    }
}
