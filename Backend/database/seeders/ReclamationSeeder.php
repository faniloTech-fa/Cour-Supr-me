<?php

namespace Database\Seeders;

use App\Models\Reclamation;
use App\Models\DossierPIL;
use Illuminate\Database\Seeder;

class ReclamationSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $dossiers = DossierPIL::all();
        $reclamations = [];

        foreach ($dossiers as $index => $dossier) {
            if ($index % 2 == 0) { // Créer une réclamation pour chaque 2ème dossier
                $reclamations[] = [
                    'numero_reclamation' => 'REC-' . str_pad($dossier->id, 4, '0', STR_PAD_LEFT),
                    'destinataire' => match($index % 3) {
                        0 => 'Greffier',
                        1 => 'Rapporteur',
                        default => 'Procureur Général',
                    },
                    'url_fichier_reclamation' => 'storage/reclamations/rec_' . $dossier->id . '.pdf',
                    'dossier_pil_id' => $dossier->id,
                ];
            }
        }

        foreach ($reclamations as $reclamation) {
            Reclamation::create($reclamation);
        }

        $this->command->info('✅ ' . count($reclamations) . ' réclamations de test créées avec succès!');
    }
}
