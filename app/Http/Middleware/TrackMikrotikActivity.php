<?php

namespace App\Http\Middleware;

use App\Services\MikrotikSessionManager;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class TrackMikrotikActivity
{
    /**
     * Handle an incoming request and track Mikrotik activity
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Get selected router from session
        $routerId = session('selected_router_id');
        
        if ($routerId) {
            $router = \App\Models\Router::find($routerId);
            
            if ($router) {
                // Update activity timestamp to keep connection alive
                MikrotikSessionManager::updateActivity($router);
            }
        }
        
        return $next($request);
    }
}
