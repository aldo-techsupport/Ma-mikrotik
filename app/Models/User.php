<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Fortify\TwoFactorAuthenticatable;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable, TwoFactorAuthenticatable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'username',
        'email',
        'password',
        'role',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'two_factor_secret',
        'two_factor_recovery_codes',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }

    /**
     * Routers accessible by this user
     */
    public function routers()
    {
        return $this->belongsToMany(Router::class)->withTimestamps();
    }

    /**
     * Check if user is admin
     */
    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    /**
     * Check if user has access to a router
     */
    public function hasAccessToRouter(int $routerId): bool
    {
        // Admin has access to all routers
        if ($this->isAdmin()) {
            return true;
        }
        
        return $this->routers()->where('router_id', $routerId)->exists();
    }

    /**
     * Permissions for this user
     */
    public function permissions()
    {
        return $this->hasMany(RouterUserPermission::class);
    }

    /**
     * Features accessible by this user
     */
    public function features()
    {
        return $this->belongsToMany(Feature::class, 'router_user_permissions')
            ->withPivot('router_id')
            ->withTimestamps();
    }

    /**
     * Check if user has access to a feature on a specific router
     */
    public function hasFeatureAccess(int $routerId, string $featureName): bool
    {
        if ($this->isAdmin()) {
            return true;
        }

        return $this->permissions()
            ->where('router_id', $routerId)
            ->whereHas('feature', function ($query) use ($featureName) {
                $query->where('name', $featureName)->where('is_active', true);
            })
            ->exists();
    }

    /**
     * Get all features accessible by user for a specific router
     */
    public function getRouterFeatures(int $routerId)
    {
        if ($this->isAdmin()) {
            return Feature::where('is_active', true)
                ->where('show_in_menu', true)
                ->orderBy('order')
                ->get();
        }

        return $this->features()
            ->where('router_user_permissions.router_id', $routerId)
            ->where('features.is_active', true)
            ->where('features.show_in_menu', true)
            ->orderBy('features.order')
            ->get();
    }
}
