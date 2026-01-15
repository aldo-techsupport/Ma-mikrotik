<?php

namespace Database\Seeders;

use App\Models\Feature;
use Illuminate\Database\Seeder;

class FeatureSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $features = [
            [
                'name' => 'interfaces',
                'label' => 'Interfaces',
                'endpoint' => '/rest/interface',
                'icon' => 'Network',
                'order' => 1,
                'show_in_menu' => true,
            ],
            [
                'name' => 'ip_address',
                'label' => 'IP Address',
                'endpoint' => '/rest/ip/address',
                'icon' => 'Globe',
                'order' => 2,
                'show_in_menu' => true,
            ],
            [
                'name' => 'ip_pool',
                'label' => 'IP Pool',
                'endpoint' => '/rest/ip/pool',
                'icon' => 'Database',
                'order' => 3,
                'show_in_menu' => true,
            ],
            [
                'name' => 'dhcp_server',
                'label' => 'DHCP Server',
                'endpoint' => '/rest/ip/dhcp-server',
                'icon' => 'Server',
                'order' => 4,
                'show_in_menu' => true,
            ],
            [
                'name' => 'firewall',
                'label' => 'Firewall Filter',
                'endpoint' => '/rest/ip/firewall/filter',
                'icon' => 'Shield',
                'order' => 5,
                'show_in_menu' => true,
            ],
            [
                'name' => 'website_block',
                'label' => 'Website Block',
                'endpoint' => '/website-block',
                'icon' => 'ShieldX',
                'order' => 6,
                'show_in_menu' => true,
            ],
            [
                'name' => 'queue_simple',
                'label' => 'Simple Queue',
                'endpoint' => '/rest/queue/simple',
                'icon' => 'ListOrdered',
                'order' => 7,
                'show_in_menu' => true,
            ],
            [
                'name' => 'queue_tree',
                'label' => 'Queue Tree',
                'endpoint' => '/rest/queue/tree',
                'icon' => 'TreeDeciduous',
                'order' => 8,
                'show_in_menu' => true,
            ],
            [
                'name' => 'system_resource',
                'label' => 'System Resource',
                'endpoint' => '/rest/system/resource',
                'icon' => 'Activity',
                'order' => 9,
                'show_in_menu' => false,
            ],
            [
                'name' => 'system_identity',
                'label' => 'System Identity',
                'endpoint' => '/rest/system/identity',
                'icon' => 'Tag',
                'order' => 10,
                'show_in_menu' => false,
            ],
            [
                'name' => 'logs',
                'label' => 'System Logs',
                'endpoint' => '/rest/log',
                'icon' => 'FileText',
                'order' => 11,
                'show_in_menu' => true,
            ],
            [
                'name' => 'network_monitor',
                'label' => 'Network Monitor',
                'endpoint' => '/rest/queue/simple',
                'icon' => 'Activity',
                'order' => 12,
                'show_in_menu' => true,
            ],
        ];


        foreach ($features as $feature) {
            Feature::updateOrCreate(
                ['name' => $feature['name']],
                $feature
            );
        }
    }
}
