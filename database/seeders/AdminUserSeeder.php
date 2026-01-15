<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Router;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Create admin user
        $admin = User::firstOrCreate(
            ['email' => 'admin@example.com'],
            [
                'username' => 'admin',
                'name' => 'Admin',
                'password' => Hash::make('password'),
                'role' => 'admin',
                'email_verified_at' => now(),
            ]
        );




        // // Give both users access to the router
        // $router->users()->syncWithoutDetaching([$admin->id, $user->id]);

        $this->command->info('Admin user created: admin@example.com / password');
        $this->command->info('Regular user created: user@example.com / password');
        $this->command->info('Sample router created and assigned to users');
    }
}
