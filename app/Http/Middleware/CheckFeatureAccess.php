<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckFeatureAccess
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next, string $featureName): Response
    {
        $user = $request->user();
        
        // Admin has access to all features
        if ($user->isAdmin()) {
            return $next($request);
        }

        // Get current router from session
        $routerId = session('selected_router_id');
        
        if (!$routerId) {
            return redirect()->route('dashboard')->with('error', 'Please select a router first');
        }

        // Check if user has access to this feature on the selected router
        if (!$user->hasFeatureAccess($routerId, $featureName)) {
            return redirect()->route('dashboard')->with('error', 'You do not have permission to access this feature');
        }

        return $next($request);
    }
}
