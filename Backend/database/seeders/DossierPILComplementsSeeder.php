<?php

namespace Database\Seeders;

use App\Models\DossierPIL;
use App\Models\RequettePourvoi;
use App\Models\MemoireAmpliatif;
use App\Models\MemoireDefense;
use App\Models\Rapport;
use App\Models\DossierConnexe;
use App\Models\Audiance;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DossierPILComplementsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Ajouter des compléments au dossier PIL-2026-004 (Nathalie Benoit)
        $dossier4 = DossierPIL::where('numero_dossier_pil', 'PIL-2026-004')->first();

        if ($dossier4) {
            // Créer une Requette Pourvoi
            RequettePourvoi::create([
                'dossier_pil_id' => $dossier4->id,
                'date_depot_pourvoi' => '2026-01-15',
                'ref_notification_pourvoi' => 'REF-POURVOI-004',
            ]);

            // Créer un Mémoire Ampliatif
            MemoireAmpliatif::create([
                'dossier_pil_id' => $dossier4->id,
                'date_depot_ampliatif' => '2026-01-20',
                'ref_notification_ampliatif' => 'REF-AMP-004',
            ]);

            // Créer un Mémoire Défense
            MemoireDefense::create([
                'dossier_pil_id' => $dossier4->id,
                'date_depot_defense' => '2026-01-22',
                'ref_notification_defense' => 'REF-DEF-004',
            ]);

            // Créer un Rapport
            Rapport::create([
                'dossier_pil_id' => $dossier4->id,
                'date_designation_rapporteur' => '2026-01-10',
                'nom_rapporteur' => 'Maître Robert Durand',
                'date_depot_rapporteur' => '2026-01-25',
                'numero_depot_rapporteur' => 'RAP-004',
                'est_envoye_au_rapporteur' => false,
            ]);

            // Créer un Dossier Connexe
            DossierConnexe::create([
                'dossier_pil_id' => $dossier4->id,
                'numero_dossier_connexe' => 'PIL-2026-005',
                'observation' => 'Dossier connexe de PIL-2026-005',
            ]);

            // Créer une Audience
            Audiance::create([
                'dossier_pil_id' => $dossier4->id,
                'date_audience' => '2026-02-15',
                'lieu_audience' => 'Salle d\'audience n°1',
                'notes' => 'Audience de jugement',
            ]);
        }

        // Ajouter des compléments au dossier PIL-2026-001 (Jean Dupont)
        $dossier1 = DossierPIL::where('numero_dossier_pil', 'PIL-2026-001')->first();

        if ($dossier1) {
            // Créer une Requette Pourvoi
            RequettePourvoi::create([
                'dossier_pil_id' => $dossier1->id,
                'date_depot_pourvoi' => '2026-01-12',
                'ref_notification_pourvoi' => 'REF-POURVOI-001',
            ]);

            // Créer un Rapport
            Rapport::create([
                'dossier_pil_id' => $dossier1->id,
                'date_designation_rapporteur' => '2026-01-08',
                'nom_rapporteur' => 'Madame Isabelle Moreau',
                'date_depot_rapporteur' => '2026-01-23',
                'numero_depot_rapporteur' => 'RAP-001',
                'est_envoye_au_rapporteur' => true,
            ]);
        }

        // Ajouter un Mémoire Ampliatif au dossier PIL-2026-003
        $dossier3 = DossierPIL::where('numero_dossier_pil', 'PIL-2026-003')->first();

        if ($dossier3) {
            MemoireAmpliatif::create([
                'dossier_pil_id' => $dossier3->id,
                'date_depot_ampliatif' => '2026-01-18',
                'ref_notification_ampliatif' => 'REF-AMP-003',
            ]);

            // Créer une Audience
            Audiance::create([
                'dossier_pil_id' => $dossier3->id,
                'date_audience' => '2026-03-10',
                'lieu_audience' => 'Salle d\'audience n°2',
                'notes' => 'Audience de mise en délibéré',
            ]);
        }

        // Ajouter une Requette Pourvoi et un Dossier Connexe au dossier PIL-2026-002
        $dossier2 = DossierPIL::where('numero_dossier_pil', 'PIL-2026-002')->first();

        if ($dossier2) {
            RequettePourvoi::create([
                'dossier_pil_id' => $dossier2->id,
                'date_depot_pourvoi' => '2026-01-16',
                'ref_notification_pourvoi' => 'REF-POURVOI-002',
            ]);

            DossierConnexe::create([
                'dossier_pil_id' => $dossier2->id,
                'numero_dossier_connexe' => 'PIL-2026-001',
                'observation' => 'Dossier connexe de PIL-2026-001',
            ]);
        }
    }
}
