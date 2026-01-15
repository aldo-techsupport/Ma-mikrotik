<?php

namespace App\Listeners;

use App\Services\MikrotikConnectionManager;
use Illuminate\Auth\Events\Logout;
use Illuminate\Support\Facades\Log;

class CleanupMikrotikConnectionOnLogout
{
    /**
     * Handle the event.
     */
    public function handle(Logout $event): void
    {
        // Get selected router from session before it's cleared
        $routerId = session('selected_router_id');
        
        if ($routerId) {
            // Close Mikrotik connection for this router
            MikrotikConnectionManager::closeConnection($routerId);
            Log::info("Mikrotik connection closed for router {$routerId} on user logout");
        }
    }
}
