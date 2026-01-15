<?php

namespace App\Console\Commands;

use App\Services\MikrotikConnectionManager;
use Illuminate\Console\Command;

class CleanupMikrotikConnections extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'mikrotik:cleanup-connections';

    /**
     * The console command description.
     */
    protected $description = 'Cleanup inactive Mikrotik connections';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $this->info('Cleaning up inactive Mikrotik connections...');
        
        $statsBefore = MikrotikConnectionManager::getStats();
        $this->info('Active connections before cleanup: ' . $statsBefore['active_connections']);
        
        MikrotikConnectionManager::cleanupInactiveConnections();
        
        $statsAfter = MikrotikConnectionManager::getStats();
        $this->info('Active connections after cleanup: ' . $statsAfter['active_connections']);
        
        $cleaned = $statsBefore['active_connections'] - $statsAfter['active_connections'];
        $this->info("Cleaned up {$cleaned} inactive connection(s)");
        
        return Command::SUCCESS;
    }
}
