<?php

namespace App\Http\Controllers;

use App\Models\Router;
use App\Services\MikrotikService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class InterfaceController extends Controller
{
    public function index(Request $request)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return Inertia::render('Interfaces/Index', [
                'interfaces' => [],
                'error' => 'Please select a router first',
            ]);
        }

        $router = Router::find($routerId);

        if (!$router) {
            return Inertia::render('Interfaces/Index', [
                'interfaces' => [],
                'error' => 'Selected router not found',
            ]);
        }

        try {
            // Cache interfaces for 5 seconds
            $cacheKey = "interfaces_{$routerId}";
            
            $response = cache()->remember($cacheKey, 5, function () use ($router) {
                // Use persistent connection
                $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
                return $mikrotik->getInterfaces();
            });

            if ($response['success']) {
                return Inertia::render('Interfaces/Index', [
                    'interfaces' => $response['data'] ?? [],
                    'router' => $router,
                ]);
            }

            return Inertia::render('Interfaces/Index', [
                'interfaces' => [],
                'error' => $response['message'] ?? 'Failed to fetch interfaces',
            ]);
        } catch (\Exception $e) {
            return Inertia::render('Interfaces/Index', [
                'interfaces' => [],
                'error' => 'Connection error: ' . $e->getMessage(),
            ]);
        }
    }

    public function update(Request $request, string $id)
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
            
            $data = $request->only(['name', 'comment', 'disabled']);
            
            $response = $mikrotik->updateInterface($id, $data);

            return response()->json($response);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Connection error: ' . $e->getMessage(),
            ], 500);
        }
    }
}
