<?php

namespace App\Policies;

use App\Models\Router;
use App\Models\User;

class RouterPolicy
{
    /**
     * Determine if the user can view any routers (Admin only)
     */
    public function viewAny(User $user): bool
    {
        return $user->isAdmin();
    }

    /**
     * Determine if the user can view the router
     */
    public function view(User $user, Router $router): bool
    {
        return $user->isAdmin() || $user->hasAccessToRouter($router->id);
    }

    /**
     * Determine if the user can create routers (Admin only)
     */
    public function create(User $user): bool
    {
        return $user->isAdmin();
    }

    /**
     * Determine if the user can update the router (Admin only)
     */
    public function update(User $user, Router $router): bool
    {
        return $user->isAdmin();
    }

    /**
     * Determine if the user can delete the router (Admin only)
     */
    public function delete(User $user, Router $router): bool
    {
        return $user->isAdmin();
    }
}
