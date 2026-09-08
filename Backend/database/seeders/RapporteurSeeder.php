<?php

namespace Database\Seeders;

use App\Models\Rapporteur;
use Illuminate\Database\Seeder;

class RapporteurSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $rapporteurs = [
            [
                'nom_rapporteur' => 'Prof. Jean-Pierre Leblanc',
                'nom_designateur' => 'Cour Suprême',
                'photo_rapporteur' => null,
                'im_rapporteur' => 'IM001',
            ],
            [
                'nom_rapporteur' => 'Dr. Marie Dubois',
                'nom_designateur' => 'Ministère de la Justice',
                'photo_rapporteur' => null,
                'im_rapporteur' => 'IM002',
            ],
            [
                'nom_rapporteur' => 'Maître Joseph Martin',
                'nom_designateur' => 'Ordre des Avocats',
                'photo_rapporteur' => null,
                'im_rapporteur' => 'IM003',
            ],
            [
                'nom_rapporteur' => 'Conseiller André Petit',
                'nom_designateur' => 'Cour de Cassation',
                'photo_rapporteur' => null,
                'im_rapporteur' => 'IM004',
            ],
        ];

        foreach ($rapporteurs as $rapporteur) {
            Rapporteur::create($rapporteur);
        }

        $this->command->info('✅ ' . count($rapporteurs) . ' rapporteurs de test créés avec succès!');
    }
}
