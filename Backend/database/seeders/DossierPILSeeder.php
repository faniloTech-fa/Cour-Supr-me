<?php

namespace Database\Seeders;

use App\Models\DossierPIL;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DossierPILSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Créer plusieurs dossiers PIL de test
        DossierPIL::create([
            'numero_dossier_pil' => 'PIL-2026-001',
            'demandeur' => 'Jean Dupont',
            'nom_defendeurs' => 'Marie Martin, Pierre Bernard',
            'domicile_defendeurs' => 'Paris',
            'decision_attaquee' => 'Décision du 15/01/2026',
            'juridiction_provenance' => "Cour d'Appel de Paris",
            'observation' => 'Affaire importante',
            'est_enroller' => false,
            'user_id' => 1,
        ]);

        DossierPIL::create([
            'numero_dossier_pil' => 'PIL-2026-002',
            'demandeur' => 'Sophie Leclerc',
            'nom_defendeurs' => 'Antoine Lefebvre',
            'domicile_defendeurs' => 'Lyon',
            'decision_attaquee' => 'Décision du 10/01/2026',
            'juridiction_provenance' => "Cour d'Appel de Lyon",
            'observation' => 'Cas standard',
            'est_enroller' => true,
            'user_id' => 1,
        ]);

        DossierPIL::create([
            'numero_dossier_pil' => 'PIL-2026-003',
            'demandeur' => 'Marc Rousseau',
            'nom_defendeurs' => 'Isabelle Gautier, Eric Durand',
            'domicile_defendeurs' => 'Marseille',
            'decision_attaquee' => 'Décision du 05/01/2026',
            'juridiction_provenance' => "Cour d'Appel d'Aix-en-Provence",
            'observation' => 'En attente de compléments',
            'est_enroller' => false,
            'user_id' => 1,
        ]);

        DossierPIL::create([
            'numero_dossier_pil' => 'PIL-2026-004',
            'demandeur' => 'Nathalie Benoit',
            'nom_defendeurs' => 'Jacques Martin',
            'domicile_defendeurs' => 'Toulouse',
            'decision_attaquee' => 'Décision du 20/12/2025',
            'juridiction_provenance' => "Cour d'Appel de Toulouse",
            'observation' => 'Dossier urgent',
            'est_enroller' => true,
            'user_id' => 1,
        ]);

        DossierPIL::create([
            'numero_dossier_pil' => 'PIL-2026-005',
            'demandeur' => 'Philippe Durand',
            'nom_defendeurs' => 'Anne Moreau, Vincent Petit',
            'domicile_defendeurs' => 'Bordeaux',
            'decision_attaquee' => 'Décision du 25/12/2025',
            'juridiction_provenance' => "Cour d'Appel de Bordeaux",
            'observation' => 'Affaire civile',
            'est_enroller' => false,
            'user_id' => 1,
        ]);
    }
}

