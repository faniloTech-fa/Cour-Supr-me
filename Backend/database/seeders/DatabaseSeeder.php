<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // User::factory(10)->create();

        // User::factory()->create([
        //     'name' => 'Test User',
        //     'email' => 'test@example.com',
        // ]);

        $this->call(UtilisateurSeeder::class);
        $this->call(DossierPILSeeder::class);
        $this->call(DossierPILComplementsSeeder::class);
        $this->call(RapporteurSeeder::class);
        $this->call(NotificationSeeder::class);
        $this->call(BordereauEnvoiSeeder::class);
        $this->call(ReclamationSeeder::class);
    }
}
