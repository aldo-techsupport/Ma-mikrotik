<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Router extends Model
{
    protected $fillable = [
        'name',
        'host',
        'port',
        'protocol',
        'api_type',
        'username',
        'password',
        'verify_ssl',
        'is_active',
        'description',
    ];

    protected $casts = [
        'verify_ssl' => 'boolean',
        'is_active' => 'boolean',
        'port' => 'integer',
    ];

    protected $hidden = [
        'password',
    ];

    /**
     * Encrypt password before saving
     */
    public function setPasswordAttribute($value)
    {
        $this->attributes['password'] = encrypt($value);
    }

    /**
     * Decrypt password when accessing
     */
    public function getPasswordAttribute($value)
    {
        try {
            return decrypt($value);
        } catch (\Exception $e) {
            return $value; // Return as-is if decryption fails
        }
    }

    /**
     * Users who have access to this router
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class)->withTimestamps();
    }

    /**
     * Get full URL for REST API (base URL without /rest path)
     */
    public function getRestUrlAttribute(): string
    {
        $host = $this->host;
        $protocol = $this->protocol ?? 'https';
        
        // Remove protocol if already in host
        $host = preg_replace('/^https?:\/\//', '', $host);
        
        // Remove trailing slash if exists
        $host = rtrim($host, '/');
        
        // Check if host already contains port
        if (preg_match('/:\d+$/', $host)) {
            // Host already has port, don't add it again
            $url = "{$protocol}://{$host}";
        } else {
            $url = "{$protocol}://{$host}:{$this->port}";
        }
        
        \Log::info("Generated REST base URL for router {$this->id}: {$url}");
        
        return $url;
    }

    /**
     * Permissions for this router
     */
    public function permissions()
    {
        return $this->hasMany(RouterUserPermission::class);
    }

    /**
     * Features available on this router
     */
    public function features()
    {
        return $this->belongsToMany(Feature::class, 'router_user_permissions')
            ->withPivot('user_id')
            ->withTimestamps();
    }
}
