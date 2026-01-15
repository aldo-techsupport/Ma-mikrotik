<?php

namespace App\Http\Controllers;

use App\Models\Router;
use App\Services\MikrotikService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class FirewallController extends Controller
{
    public function index()
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return Inertia::render('Firewall/Index', [
                'rules' => [],
                'error' => 'Please select a router first',
            ]);
        }

        $router = Router::find($routerId);

        if (!$router) {
            return Inertia::render('Firewall/Index', [
                'rules' => [],
                'error' => 'Selected router not found',
            ]);
        }

        try {
            // Use optimized service with caching
            $optimized = new \App\Services\MikrotikOptimized($router);
            $result = $optimized->getCached('firewall', 30);

            return Inertia::render('Firewall/Index', [
                'rules' => $result['success'] ? $result['data'] : [],
                'router' => $router,
                'error' => !$result['success'] ? ($result['message'] ?? 'Failed to fetch firewall rules') : null,
            ]);
        } catch (\Exception $e) {
            return Inertia::render('Firewall/Index', [
                'rules' => [],
                'error' => 'Connection error: ' . $e->getMessage(),
            ]);
        }
    }

    public function store(Request $request)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return redirect()->back()->withErrors(['error' => 'Please select a router first']);
        }

        $router = Router::find($routerId);

        if (!$router) {
            return redirect()->back()->withErrors(['error' => 'Selected router not found']);
        }

        $validated = $request->validate([
            'chain' => ['required', 'string'],
            'action' => ['required', 'string'],
            'protocol' => ['nullable', 'string'],
            'src-address' => ['nullable', 'string'],
            'dst-address' => ['nullable', 'string'],
            'src-port' => ['nullable', 'string'],
            'dst-port' => ['nullable', 'string'],
            'in-interface' => ['nullable', 'string'],
            'out-interface' => ['nullable', 'string'],
            'comment' => ['nullable', 'string'],
        ]);

        try {
            // Use persistent connection
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            $result = $mikrotik->addFirewallRule($validated);

            if ($result['success']) {
                // Clear cache after modification
                $optimized = new \App\Services\MikrotikOptimized($router);
                $optimized->clearCache('firewall');
                return redirect()->back()->with('success', 'Firewall rule added successfully');
            }

            return redirect()->back()->withErrors(['error' => $result['message'] ?? 'Failed to add firewall rule']);
        } catch (\Exception $e) {
            return redirect()->back()->withErrors(['error' => 'Connection error: ' . $e->getMessage()]);
        }
    }

    public function update(Request $request, string $id)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return redirect()->back()->withErrors(['error' => 'Please select a router first']);
        }

        $router = Router::find($routerId);

        if (!$router) {
            return redirect()->back()->withErrors(['error' => 'Selected router not found']);
        }

        $validated = $request->validate([
            'chain' => ['nullable', 'string'],
            'action' => ['nullable', 'string'],
            'protocol' => ['nullable', 'string'],
            'src-address' => ['nullable', 'string'],
            'dst-address' => ['nullable', 'string'],
            'src-port' => ['nullable', 'string'],
            'dst-port' => ['nullable', 'string'],
            'in-interface' => ['nullable', 'string'],
            'out-interface' => ['nullable', 'string'],
            'comment' => ['nullable', 'string'],
            'disabled' => ['nullable', 'string'],
        ]);

        try {
            // Decode the ID in case it's URL encoded
            $decodedId = urldecode($id);
            
            // Use persistent connection
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            $result = $mikrotik->updateFirewallRule($decodedId, $validated);

            if ($result['success']) {
                // Clear cache after modification
                $optimized = new \App\Services\MikrotikOptimized($router);
                $optimized->clearCache('firewall');
                return redirect()->back()->with('success', 'Firewall rule updated successfully');
            }

            return redirect()->back()->withErrors(['error' => $result['message'] ?? 'Failed to update firewall rule']);
        } catch (\Exception $e) {
            return redirect()->back()->withErrors(['error' => 'Connection error: ' . $e->getMessage()]);
        }
    }

    public function destroy(string $id)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return redirect()->back()->withErrors(['error' => 'Please select a router first']);
        }

        $router = Router::find($routerId);

        if (!$router) {
            return redirect()->back()->withErrors(['error' => 'Selected router not found']);
        }

        try {
            // Decode the ID in case it's URL encoded
            $decodedId = urldecode($id);
            
            // Use persistent connection
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            $result = $mikrotik->deleteFirewallRule($decodedId);

            if ($result['success']) {
                // Clear cache after modification
                $optimized = new \App\Services\MikrotikOptimized($router);
                $optimized->clearCache('firewall');
                return redirect()->back()->with('success', 'Firewall rule deleted successfully');
            }

            return redirect()->back()->withErrors(['error' => $result['message'] ?? 'Failed to delete firewall rule']);
        } catch (\Exception $e) {
            return redirect()->back()->withErrors(['error' => 'Connection error: ' . $e->getMessage()]);
        }
    }
}
