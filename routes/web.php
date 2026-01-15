<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Laravel\Fortify\Features;

Route::get('/', function () {
 return redirect('/interfaces');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [App\Http\Controllers\DashboardController::class, 'index'])->name('dashboard');
    Route::get('dashboard/system-info', [App\Http\Controllers\DashboardController::class, 'systemInfo'])->name('dashboard.system-info');
    Route::get('dashboard/traffic', [App\Http\Controllers\DashboardController::class, 'traffic'])->name('dashboard.traffic');

    // Router Selection
    Route::post('router/select', [App\Http\Controllers\RouterSelectionController::class, 'select'])->name('router.select');
    Route::get('router/current', [App\Http\Controllers\RouterSelectionController::class, 'current'])->name('router.current');
    Route::get('router/list', [App\Http\Controllers\RouterController::class, 'userRouters'])->name('router.list');
    
    // Mikrotik Session Monitoring (Admin only)
    Route::middleware('can:viewAny,App\Models\Router')->group(function () {
        Route::get('mikrotik/session-info', [App\Http\Controllers\MikrotikSessionController::class, 'info'])->name('mikrotik.session.info');
        Route::post('mikrotik/session-cleanup', [App\Http\Controllers\MikrotikSessionController::class, 'cleanup'])->name('mikrotik.session.cleanup');
    });

    // Admin: Router Management
    Route::middleware('can:viewAny,App\Models\Router')->group(function () {
        Route::prefix('admin/routers')->name('admin.routers.')->group(function () {
            Route::get('/', [App\Http\Controllers\RouterController::class, 'index'])->name('index');
            Route::post('/', [App\Http\Controllers\RouterController::class, 'store'])->name('store');
            Route::patch('/{router}', [App\Http\Controllers\RouterController::class, 'update'])->name('update');
            Route::delete('/{router}', [App\Http\Controllers\RouterController::class, 'destroy'])->name('destroy');
            Route::post('/{router}/test', [App\Http\Controllers\RouterController::class, 'testConnection'])->name('test');
        });

        // User Management
        Route::prefix('admin/users')->name('admin.users.')->group(function () {
            Route::get('/', [App\Http\Controllers\Admin\UserController::class, 'index'])->name('index');
            Route::post('/', [App\Http\Controllers\Admin\UserController::class, 'store'])->name('store');
            Route::patch('/{user}', [App\Http\Controllers\Admin\UserController::class, 'update'])->name('update');
            Route::delete('/{user}', [App\Http\Controllers\Admin\UserController::class, 'destroy'])->name('destroy');
        });

        // Feature Management
        Route::prefix('admin/features')->name('admin.features.')->group(function () {
            Route::get('/', [App\Http\Controllers\Admin\FeatureController::class, 'index'])->name('index');
            Route::post('/', [App\Http\Controllers\Admin\FeatureController::class, 'store'])->name('store');
            Route::patch('/{feature}', [App\Http\Controllers\Admin\FeatureController::class, 'update'])->name('update');
            Route::delete('/{feature}', [App\Http\Controllers\Admin\FeatureController::class, 'destroy'])->name('destroy');
        });

        // Permission Management
        Route::prefix('admin/permissions')->name('admin.permissions.')->group(function () {
            Route::get('/', [App\Http\Controllers\Admin\RouterUserPermissionController::class, 'index'])->name('index');
            Route::get('/user/{user}/router/{router}', [App\Http\Controllers\Admin\RouterUserPermissionController::class, 'getUserPermissions'])->name('get');
            Route::post('/user/{user}/router/{router}', [App\Http\Controllers\Admin\RouterUserPermissionController::class, 'updateUserPermissions'])->name('update');
            Route::post('/grant-router-access', [App\Http\Controllers\Admin\RouterUserPermissionController::class, 'grantRouterAccess'])->name('grant');
            Route::post('/revoke-router-access', [App\Http\Controllers\Admin\RouterUserPermissionController::class, 'revokeRouterAccess'])->name('revoke');
        });
    });

    // Mikrotik Management (with feature access control)
    Route::middleware('feature:interfaces')->group(function () {
        Route::get('interfaces', [App\Http\Controllers\InterfaceController::class, 'index'])->name('interfaces.index');
        Route::patch('interfaces/{id}', [App\Http\Controllers\InterfaceController::class, 'update'])->name('interfaces.update');
    });

    Route::middleware('feature:ip_address')->group(function () {
        Route::get('ip-address', [App\Http\Controllers\IpAddressController::class, 'index'])->name('ip-address.index');
        Route::post('ip-address', [App\Http\Controllers\IpAddressController::class, 'store'])->name('ip-address.store');
        Route::delete('ip-address/{id}', [App\Http\Controllers\IpAddressController::class, 'destroy'])->name('ip-address.destroy');
    });

    Route::middleware('feature:queue_simple')->group(function () {
        Route::prefix('queue')->name('queue.')->group(function () {
            Route::get('/', [App\Http\Controllers\QueueController::class, 'index'])->name('index');
            Route::post('/refresh', [App\Http\Controllers\QueueController::class, 'refresh'])->name('refresh');
            Route::post('/', [App\Http\Controllers\QueueController::class, 'store'])->name('store');
            Route::patch('/{id}', [App\Http\Controllers\QueueController::class, 'update'])->name('update');
            Route::delete('/{id}', [App\Http\Controllers\QueueController::class, 'destroy'])->name('destroy');
        });
    });

    Route::middleware('feature:dhcp_server')->group(function () {
        Route::prefix('dhcp-leases')->name('dhcp-leases.')->group(function () {
            Route::get('/', [App\Http\Controllers\DhcpLeaseController::class, 'index'])->name('index');
            Route::get('/debug', [App\Http\Controllers\DhcpLeaseController::class, 'debug'])->name('debug');
            Route::post('/', [App\Http\Controllers\DhcpLeaseController::class, 'store'])->name('store');
            Route::patch('/{id}', [App\Http\Controllers\DhcpLeaseController::class, 'update'])->name('update');
            Route::delete('/{id}', [App\Http\Controllers\DhcpLeaseController::class, 'destroy'])->name('destroy');
        });
    });

    Route::middleware('feature:firewall')->group(function () {
        Route::prefix('firewall')->name('firewall.')->group(function () {
            Route::get('/', [App\Http\Controllers\FirewallController::class, 'index'])->name('index');
            Route::post('/', [App\Http\Controllers\FirewallController::class, 'store'])->name('store');
            Route::patch('/{id}', [App\Http\Controllers\FirewallController::class, 'update'])->name('update');
            Route::delete('/{id}', [App\Http\Controllers\FirewallController::class, 'destroy'])->name('destroy');
        });
    });

    Route::middleware('feature:website_block')->group(function () {
        Route::prefix('website-block')->name('website-block.')->group(function () {
            Route::get('/', [App\Http\Controllers\WebsiteBlockController::class, 'index'])->name('index');
            Route::post('/', [App\Http\Controllers\WebsiteBlockController::class, 'store'])->name('store');
            Route::put('/{id}', [App\Http\Controllers\WebsiteBlockController::class, 'update'])->name('update');
            Route::delete('/{id}', [App\Http\Controllers\WebsiteBlockController::class, 'destroy'])->name('destroy');
        });
    });

    Route::middleware('feature:network_monitor')->group(function () {
        Route::prefix('network-monitor')->name('network-monitor.')->group(function () {
            Route::get('/', [App\Http\Controllers\NetworkMonitorController::class, 'index'])->name('index');
            Route::get('/users', [App\Http\Controllers\NetworkMonitorController::class, 'users'])->name('users');
            Route::get('/traffic', [App\Http\Controllers\NetworkMonitorController::class, 'traffic'])->name('traffic');
            Route::get('/connections', [App\Http\Controllers\NetworkMonitorController::class, 'connections'])->name('connections');
            Route::get('/torch', [App\Http\Controllers\NetworkMonitorController::class, 'torch'])->name('torch');
            Route::get('/interfaces', [App\Http\Controllers\NetworkMonitorController::class, 'interfaces'])->name('interfaces');
        });
    });
});

require __DIR__.'/settings.php';
