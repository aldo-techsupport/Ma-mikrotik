<?php

namespace Database\Seeders;

use App\Models\Feature;
use Illuminate\Database\Seeder;

class AddNewFeaturesSeeder extends Seeder
{
    public function run(): void
    {
        $features = [
            [
                'name' => 'dhcp_server',
                'label' => 'DHCP Server',
                'endpoint' => '/dhcp-leases',
                'icon' => 'Server',
                'order' => 4,
                'is_active' => true,
            ],
            [
                'name' => 'firewall',
                'label' => 'Firewall',
                'endpoint' => '/firewall',
                'icon' => 'Flame',
                'order' => 5,
                'is_active' => true,
            ],
            [
                'name' => 'website_block',
                'label' => 'Website Block',
                'endpoint' => '/website-block',
                'icon' => 'Shield',
                'order' => 11,
                'is_active' => true,
            ],
        ];

        foreach ($features as $feature) {
            Feature::updateOrCreate(
                ['name' => $feature['name']],
                $feature
            );
        }

        $this->command->info('New features added successfully!');
    }
}
