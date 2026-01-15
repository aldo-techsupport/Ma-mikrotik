<?php

namespace App\Http\Controllers;

use App\Services\MikrotikService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class QueueController extends Controller
{

    /**
     * Display a listing of simple queues
     */
    public function index(Request $request): Response
    {
        $routerId = $request->session()->get('selected_router_id');
        
        if (!$routerId) {
            return Inertia::render('Queue/Index', [
                'queues' => [],
                'error' => 'Please select a router first',
                'needsRouter' => true,
            ]);
        }

        $router = \App\Models\Router::find($routerId);
        
        if (!$router || !auth()->user()->hasAccessToRouter($routerId)) {
            return Inertia::render('Queue/Index', [
                'queues' => [],
                'error' => 'Router not found or access denied',
                'needsRouter' => true,
            ]);
        }

        // Cache queue data for 30 seconds to reduce load
        $cacheKey = "router_{$routerId}_queues";
        $result = \Illuminate\Support\Facades\Cache::remember($cacheKey, 30, function () use ($router) {
            // Use persistent connection
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            return $mikrotik->getQueueSimple();
        });

        return Inertia::render('Queue/Index', [
            'queues' => $result['success'] ? $result['data'] : [],
            'error' => !$result['success'] ? $result['message'] : null,
            'currentRouter' => $router,
        ]);
    }

    /**
     * Store a newly created queue
     */
    public function store(Request $request)
    {
        $routerId = $request->session()->get('selected_router_id');
        if (!$routerId) {
            return back()->withErrors(['error' => 'Please select a router first']);
        }

        $router = \App\Models\Router::find($routerId);
        if (!$router || !auth()->user()->hasAccessToRouter($routerId)) {
            return back()->withErrors(['error' => 'Router not found or access denied']);
        }

        // Use persistent connection
        $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'target' => 'required|string',
            'max-limit' => 'required|string',
            'burst-limit' => 'nullable|string',
            'burst-threshold' => 'nullable|string',
            'burst-time' => 'nullable|string',
            'priority' => 'nullable|integer|min:1|max:8',
            'comment' => 'nullable|string',
            'disabled' => 'nullable|boolean',
        ]);

        // Convert boolean to string for Mikrotik API
        if (isset($validated['disabled'])) {
            $validated['disabled'] = $validated['disabled'] ? 'true' : 'false';
        }

        $result = $mikrotik->addQueueSimple($validated);

        if ($result['success']) {
            // Clear cache after successful operation
            \Illuminate\Support\Facades\Cache::forget("router_{$routerId}_queues");
            return back()->with('success', 'Queue created successfully');
        }

        return back()->withErrors(['error' => $result['message']]);
    }

    /**
     * Update the specified queue
     */
    public function update(Request $request, string $id)
    {
        $routerId = $request->session()->get('selected_router_id');
        if (!$routerId) {
            return back()->withErrors(['error' => 'Please select a router first']);
        }

        $router = \App\Models\Router::find($routerId);
        if (!$router || !auth()->user()->hasAccessToRouter($routerId)) {
            return back()->withErrors(['error' => 'Router not found or access denied']);
        }

        // Decode the ID in case it's URL encoded
        $decodedId = urldecode($id);

        // Use persistent connection
        $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'target' => 'sometimes|string',
            'max-limit' => 'sometimes|string',
            'burst-limit' => 'nullable|string',
            'burst-threshold' => 'nullable|string',
            'burst-time' => 'nullable|string',
            'priority' => 'nullable|integer|min:1|max:8',
            'comment' => 'nullable|string',
            'disabled' => 'nullable|boolean',
        ]);

        // Convert boolean to string for Mikrotik API
        if (isset($validated['disabled'])) {
            $validated['disabled'] = $validated['disabled'] ? 'true' : 'false';
        }

        $result = $mikrotik->updateQueueSimple($decodedId, $validated);

        if ($result['success']) {
            // Clear cache after successful operation
            \Illuminate\Support\Facades\Cache::forget("router_{$routerId}_queues");
            return back()->with('success', 'Queue updated successfully');
        }

        return back()->withErrors(['error' => $result['message']]);
    }

    /**
     * Force refresh queue data (bypass cache)
     */
    public function refresh(Request $request)
    {
        $routerId = $request->session()->get('selected_router_id');
        if (!$routerId) {
            return response()->json(['error' => 'Please select a router first'], 400);
        }

        $router = \App\Models\Router::find($routerId);
        if (!$router || !auth()->user()->hasAccessToRouter($routerId)) {
            return response()->json(['error' => 'Router not found or access denied'], 403);
        }

        // Clear cache
        \Illuminate\Support\Facades\Cache::forget("router_{$routerId}_queues");

        // Fetch fresh data using persistent connection
        $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
        $result = $mikrotik->getQueueSimple();

        if ($result['success']) {
            // Cache the fresh data
            \Illuminate\Support\Facades\Cache::put("router_{$routerId}_queues", $result, 30);
            return response()->json([
                'success' => true,
                'queues' => $result['data']
            ]);
        }

        return response()->json([
            'success' => false,
            'error' => $result['message']
        ], 500);
    }

    /**
     * Remove the specified queue
     */
    public function destroy(Request $request, string $id)
    {
        $routerId = $request->session()->get('selected_router_id');
        if (!$routerId) {
            return back()->withErrors(['error' => 'Please select a router first']);
        }

        $router = \App\Models\Router::find($routerId);
        if (!$router || !auth()->user()->hasAccessToRouter($routerId)) {
            return back()->withErrors(['error' => 'Router not found or access denied']);
        }

        // Decode the ID in case it's URL encoded
        $decodedId = urldecode($id);

        // Use persistent connection
        $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
        $result = $mikrotik->deleteQueueSimple($decodedId);

        if ($result['success']) {
            // Clear cache after successful operation
            \Illuminate\Support\Facades\Cache::forget("router_{$routerId}_queues");
            return back()->with('success', 'Queue deleted successfully');
        }

        return back()->withErrors(['error' => $result['message']]);
    }
}
