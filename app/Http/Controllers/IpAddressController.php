<?php

namespace App\Http\Controllers;

use App\Models\Router;
use App\Services\MikrotikService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class IpAddressController extends Controller
{
    public function index(Request $request)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return Inertia::render('IpAddress/Index', [
                'addresses' => [],
                'error' => 'Please select a router first',
            ]);
        }

        $router = Router::find($routerId);

        if (!$router) {
            return Inertia::render('IpAddress/Index', [
                'addresses' => [],
                'error' => 'Selected router not found',
            ]);
        }

        try {
            // Use persistent connection
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            $response = $mikrotik->getIpAddresses();

            if ($response['success']) {
                return Inertia::render('IpAddress/Index', [
                    'addresses' => $response['data'] ?? [],
                    'router' => $router,
                ]);
            }

            return Inertia::render('IpAddress/Index', [
                'addresses' => [],
                'error' => $response['message'] ?? 'Failed to fetch IP addresses',
            ]);
        } catch (\Exception $e) {
            return Inertia::render('IpAddress/Index', [
                'addresses' => [],
                'error' => 'Connection error: ' . $e->getMessage(),
            ]);
        }
    }

    public function store(Request $request)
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

        $validated = $request->validate([
            'address' => 'required|string',
            'interface' => 'required|string',
            'comment' => 'nullable|string',
        ]);

        try {
            // Use persistent connection
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            $response = $mikrotik->addIpAddress($validated);

            return response()->json($response);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Connection error: ' . $e->getMessage(),
            ], 500);
        }
    }

    public function destroy(string $id)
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
            $response = $mikrotik->deleteIpAddress($id);

            return response()->json($response);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Connection error: ' . $e->getMessage(),
            ], 500);
        }
    }
}
