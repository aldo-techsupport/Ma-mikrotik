<?php

namespace App\Console\Commands;

use App\Services\MikrotikSessionManager;
use Illuminate\Console\Command;

class CleanupMikrotikSessions extends Command
{
    protected $signature = 'mikrotik:cleanup-sessions';
    protected $description = 'Cleanup inactive Mikrotik sessions (auto-logout after 5 minutes of inactivity)';

    public function handle()
    {
        $this->info('Checking for inactive Mikrotik sessions...');
        
        $cleaned = MikrotikSessionManager::cleanupInactiveSessions();
        
        if ($cleaned > 0) {
            $this->info("✓ Cleaned up {$cleaned} inactive session(s)");
        } else {
            $this->info('✓ No inactive sessions to cleanup');
        }
        
        return 0;
    }
}
