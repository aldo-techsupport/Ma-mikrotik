<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Feature extends Model
{
    protected $fillable = [
        'name',
        'label',
        'endpoint',
        'icon',
        'order',
        'is_active',
        'show_in_menu',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'show_in_menu' => 'boolean',
        'order' => 'integer',
    ];

    /**
     * Users who have access to this feature
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'router_user_permissions')
            ->withPivot('router_id')
            ->withTimestamps();
    }

    /**
     * Routers that have this feature enabled
     */
    public function routers(): BelongsToMany
    {
        return $this->belongsToMany(Router::class, 'router_user_permissions')
            ->withPivot('user_id')
            ->withTimestamps();
    }
}
