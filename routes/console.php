<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Cleanup inactive Mikrotik connections every 5 minutes
Schedule::command('mikrotik:cleanup-connections')->everyFiveMinutes();

// Cleanup inactive Mikrotik sessions (auto-logout after 5 min inactivity)
Schedule::command('mikrotik:cleanup-sessions')->everyMinute();
