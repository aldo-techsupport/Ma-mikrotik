<?php

namespace App\Http\Controllers;

use App\Models\Router;
use Illuminate\Http\Request;

class RouterSelectionController extends Controller
{
    /**
     * Set the selected router in session
     */
    public function select(Request $request)
    {
        $validated = $request->validate([
            'router_id' => 'required|exists:routers,id',
        ]);

        $router = Router::find($validated['router_id']);

        // Check if user has access
        if (!auth()->user()->isAdmin() && !auth()->user()->hasAccessToRouter($router->id)) {
            return back()->withErrors([
                'router' => 'Access denied to this router',
            ]);
        }

        // Store in session
        $request->session()->put('selected_router_id', $router->id);

        return back()->with('success', 'Router selected successfully');
    }

    /**
     * Get currently selected router
     */
    public function current(Request $request)
    {
        $routerId = $request->session()->get('selected_router_id');

        if (!$routerId) {
            return response()->json([
                'success' => false,
                'message' => 'No router selected',
            ]);
        }

        $router = Router::find($routerId);

        if (!$router) {
            $request->session()->forget('selected_router_id');
            return response()->json([
                'success' => false,
                'message' => 'Selected router not found',
            ]);
        }

        return response()->json([
            'success' => true,
            'router' => $router,
        ]);
    }
}
