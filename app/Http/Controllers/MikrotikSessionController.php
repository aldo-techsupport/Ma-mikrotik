<?php

namespace App\Http\Controllers;

use App\Models\Router;
use App\Services\MikrotikSessionManager;
use Illuminate\Http\Request;

class MikrotikSessionController extends Controller
{
    /**
     * Get session information for all routers
     */
    public function info(Request $request)
    {
        $routers = Router::all();
        $sessions = [];
        
        foreach ($routers as $router) {
            $sessions[] = MikrotikSessionManager::getSessionInfo($router);
        }
        
        return response()->json([
            'success' => true,
            'sessions' => $sessions,
            'total_active' => collect($sessions)->where('has_connection', true)->count(),
        ]);
    }
    
    /**
     * Manually trigger session cleanup
     */
    public function cleanup(Request $request)
    {
        $cleaned = MikrotikSessionManager::cleanupInactiveSessions();
        
        return response()->json([
            'success' => true,
            'message' => "Cleaned up {$cleaned} inactive session(s)",
            'cleaned_count' => $cleaned,
        ]);
    }
}
