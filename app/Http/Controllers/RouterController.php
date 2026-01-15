<?php

namespace App\Http\Controllers;

use App\Models\Router;
use App\Models\User;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\Request;
use Inertia\Inertia;

class RouterController extends Controller
{
    use AuthorizesRequests;
    /**
     * Display a listing of routers (Admin only)
     */
    public function index()
    {
        $this->authorize('viewAny', Router::class);

        $routers = Router::withCount('users')->get();

        return Inertia::render('Admin/Routers/Index', [
            'routers' => $routers,
        ]);
    }

    /**
     * Store a newly created router (Admin only)
     */
    public function store(Request $request)
    {
        $this->authorize('create', Router::class);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'api_type' => 'required|in:api,rest',
            'protocol' => 'required_if:api_type,rest|in:http,https',
            'host' => 'required|string|max:255',
            'port' => 'required|integer|min:1|max:65535',
            'username' => 'required|string|max:255',
            'password' => 'required|string|max:255',
            'verify_ssl' => 'boolean',
            'is_active' => 'boolean',
            'description' => 'nullable|string',
            'user_ids' => 'nullable|array',
            'user_ids.*' => 'exists:users,id',
        ]);

        $userIds = $validated['user_ids'] ?? [];
        unset($validated['user_ids']);

        $router = Router::create($validated);

        // Attach users
        if (!empty($userIds)) {
            $router->users()->attach($userIds);
        }

        return back()->with('success', 'Router created successfully');
    }

    /**
     * Update the specified router (Admin only)
     */
    public function update(Request $request, Router $router)
    {
        $this->authorize('update', $router);

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'api_type' => 'sometimes|in:api,rest',
            'protocol' => 'required_if:api_type,rest|in:http,https',
            'host' => 'sometimes|string|max:255',
            'port' => 'sometimes|integer|min:1|max:65535',
            'username' => 'sometimes|string|max:255',
            'password' => 'sometimes|string|max:255',
            'verify_ssl' => 'boolean',
            'is_active' => 'boolean',
            'description' => 'nullable|string',
            'user_ids' => 'nullable|array',
            'user_ids.*' => 'exists:users,id',
        ]);

        $userIds = $validated['user_ids'] ?? null;
        unset($validated['user_ids']);

        $router->update($validated);

        // Sync users if provided
        if ($userIds !== null) {
            $router->users()->sync($userIds);
        }

        return back()->with('success', 'Router updated successfully');
    }

    /**
     * Remove the specified router (Admin only)
     */
    public function destroy(Router $router)
    {
        $this->authorize('delete', $router);

        $router->delete();

        return back()->with('success', 'Router deleted successfully');
    }

    /**
     * Get routers accessible by current user
     */
    public function userRouters()
    {
        $user = auth()->user();

        if ($user->isAdmin()) {
            $routers = Router::where('is_active', true)->get();
        } else {
            $routers = $user->routers()->where('is_active', true)->get();
        }

        return response()->json($routers);
    }

    /**
     * Test connection to router
     */
    public function testConnection(Router $router)
    {
        $this->authorize('view', $router);

        try {
            \Log::info("Testing connection to router {$router->id}", [
                'api_type' => $router->api_type,
                'rest_url' => $router->rest_url,
                'username' => $router->username,
            ]);

            if ($router->api_type === 'rest') {
                // Test REST API
                $client = new \GuzzleHttp\Client([
                    'base_uri' => $router->rest_url,
                    'timeout' => 10,
                    'connect_timeout' => 5,
                    'verify' => $router->verify_ssl,
                    'auth' => [$router->username, $router->password, 'basic'],
                    'http_errors' => false,
                ]);

                $response = $client->get('/system/resource');
                $statusCode = $response->getStatusCode();
                $body = $response->getBody()->getContents();

                \Log::info("REST API Response", [
                    'status' => $statusCode,
                    'body_length' => strlen($body),
                ]);

                if ($statusCode >= 200 && $statusCode < 300) {
                    return response()->json([
                        'success' => true,
                        'message' => 'Connection successful',
                        'data' => json_decode($body, true),
                    ]);
                } else {
                    return response()->json([
                        'success' => false,
                        'message' => "HTTP {$statusCode}: " . substr($body, 0, 200),
                    ], 500);
                }
            } else {
                // Test API connection
                $mikrotikApi = new \App\Services\MikrotikApi($router);
                $result = $mikrotikApi->query('/system/resource/print');

                if ($result['success']) {
                    return response()->json([
                        'success' => true,
                        'message' => 'Connection successful',
                        'data' => $result['data'],
                    ]);
                } else {
                    return response()->json([
                        'success' => false,
                        'message' => $result['message'] ?? 'Connection failed',
                    ], 500);
                }
            }
        } catch (\Exception $e) {
            \Log::error("Connection test failed", [
                'router_id' => $router->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Connection failed: ' . $e->getMessage(),
            ], 500);
        }
    }
}
