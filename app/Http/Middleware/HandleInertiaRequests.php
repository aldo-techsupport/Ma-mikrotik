<?php

namespace App\Http\Middleware;

use App\Models\Feature;
use Illuminate\Foundation\Inspiring;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        [$message, $author] = str(Inspiring::quotes()->random())->explode('-');

        $sidebarFeatures = [];
        $userFeatureNames = [];
        
        if ($request->user()) {
            $routerId = session('selected_router_id');
            
            if ($request->user()->isAdmin()) {
                // Admin gets all active features that should show in menu
                $sidebarFeatures = Feature::where('is_active', true)
                    ->where('show_in_menu', true)
                    ->orderBy('order')
                    ->get(['name', 'label', 'icon', 'order'])
                    ->toArray();
                $userFeatureNames = Feature::where('is_active', true)->pluck('name')->toArray();
            } elseif ($routerId) {
                // Regular user gets their permitted features
                $features = $request->user()->getRouterFeatures($routerId);
                $sidebarFeatures = $features->map(fn($f) => [
                    'name' => $f->name,
                    'label' => $f->label,
                    'icon' => $f->icon,
                    'order' => $f->order,
                ])->toArray();
                $userFeatureNames = $features->pluck('name')->toArray();
            }
        }

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'quote' => ['message' => trim($message), 'author' => trim($author)],
            'auth' => [
                'user' => $request->user(),
            ],
            'sidebarFeatures' => $sidebarFeatures,
            'userFeatures' => $userFeatureNames,
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'flash' => [
                'success' => $request->session()->get('success'),
                'error' => $request->session()->get('error'),
                'errors' => $request->session()->get('errors')?->getBag('default')->getMessages(),
            ],
        ];
    }
}
