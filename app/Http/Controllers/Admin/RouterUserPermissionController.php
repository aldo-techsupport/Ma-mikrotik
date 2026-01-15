<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Feature;
use App\Models\Router;
use App\Models\RouterUserPermission;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;

class RouterUserPermissionController extends Controller
{
    public function index()
    {
        $users = User::where('role', 'user')
            ->with(['routers', 'permissions.feature', 'permissions.router'])
            ->get();

        $routers = Router::where('is_active', true)->get();
        $features = Feature::where('is_active', true)->orderBy('order')->get();

        return Inertia::render('Admin/Permissions/Index', [
            'users' => $users,
            'routers' => $routers,
            'features' => $features,
        ]);
    }

    public function getUserPermissions(User $user, Router $router)
    {
        $permissions = RouterUserPermission::where('user_id', $user->id)
            ->where('router_id', $router->id)
            ->pluck('feature_id')
            ->toArray();

        return response()->json([
            'feature_ids' => $permissions,
        ]);
    }

    public function updateUserPermissions(Request $request, User $user, Router $router)
    {
        $validated = $request->validate([
            'feature_ids' => 'required|array',
            'feature_ids.*' => 'exists:features,id',
        ]);

        // Delete existing permissions for this user-router combination
        RouterUserPermission::where('user_id', $user->id)
            ->where('router_id', $router->id)
            ->delete();

        // Create new permissions
        foreach ($validated['feature_ids'] as $featureId) {
            RouterUserPermission::create([
                'user_id' => $user->id,
                'router_id' => $router->id,
                'feature_id' => $featureId,
            ]);
        }

        return redirect()->back()->with('success', 'Permissions updated successfully');
    }

    public function grantRouterAccess(Request $request)
    {
        $validated = $request->validate([
            'user_id' => 'required|exists:users,id',
            'router_id' => 'required|exists:routers,id',
        ]);

        $user = User::find($validated['user_id']);
        
        if (!$user->routers()->where('router_id', $validated['router_id'])->exists()) {
            $user->routers()->attach($validated['router_id']);
        }

        return redirect()->back()->with('success', 'Router access granted');
    }

    public function revokeRouterAccess(Request $request)
    {
        $validated = $request->validate([
            'user_id' => 'required|exists:users,id',
            'router_id' => 'required|exists:routers,id',
        ]);

        $user = User::find($validated['user_id']);
        $user->routers()->detach($validated['router_id']);

        // Also delete all permissions for this user-router combination
        RouterUserPermission::where('user_id', $validated['user_id'])
            ->where('router_id', $validated['router_id'])
            ->delete();

        return redirect()->back()->with('success', 'Router access revoked');
    }
}
