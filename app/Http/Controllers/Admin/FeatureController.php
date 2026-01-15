<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Feature;
use Illuminate\Http\Request;
use Inertia\Inertia;

class FeatureController extends Controller
{
    public function index()
    {
        $features = Feature::orderBy('order')->get();

        return Inertia::render('Admin/Features/Index', [
            'features' => $features,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|unique:features,name',
            'label' => 'required|string',
            'endpoint' => 'required|string',
            'icon' => 'nullable|string',
            'order' => 'integer',
            'is_active' => 'boolean',
            'show_in_menu' => 'boolean',
        ]);

        $feature = Feature::create($validated);

        return redirect()->back()->with('success', 'Feature created successfully');
    }

    public function update(Request $request, Feature $feature)
    {
        $validated = $request->validate([
            'name' => 'required|string|unique:features,name,' . $feature->id,
            'label' => 'required|string',
            'endpoint' => 'required|string',
            'icon' => 'nullable|string',
            'order' => 'integer',
            'is_active' => 'boolean',
            'show_in_menu' => 'boolean',
        ]);

        $feature->update($validated);

        return redirect()->back()->with('success', 'Feature updated successfully');
    }

    public function destroy(Feature $feature)
    {
        $feature->delete();

        return redirect()->back()->with('success', 'Feature deleted successfully');
    }
}
