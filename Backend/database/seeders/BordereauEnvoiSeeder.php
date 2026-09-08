<?php

namespace Database\Seeders;

use App\Models\BordereauEnvoi;
use App\Models\DossierPIL;
use App\Models\Notification;
use App\Models\Rapporteur;
use Illuminate\Database\Seeder;

class BordereauEnvoiSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $dossiers = DossierPIL::all();
        $rapporteurs = Rapporteur::all();
        $notifications = Notification::all();
        $bordereaux = [];
        $rang = 1;

        foreach ($dossiers as $dossier) {
            for ($i = 1; $i <= 2; $i++) {
                $notification = $notifications->random();
                $rapporteur = $rapporteurs->random();

                $bordereaux[] = [
                    'numero_bordereau' => 'BORDER-' . str_pad($dossier->id, 3, '0', STR_PAD_LEFT) . '-' . str_pad($i, 2, '0', STR_PAD_LEFT),
                    'rang' => $rang++,
                    'designation' => 'Dossier ' . $dossier->numero_dossier_pil . ' - Bordereau #' . $i,
                    'nombre' => rand(1, 10),
                    'observation' => 'Bordereau créé automatiquement pour test',
                    'est_signer_gec' => (bool)rand(0, 1),
                    'est_envoye_ppcs' => (bool)rand(0, 1),
                    'url_fichier_bordereau' => 'storage/bordereaux/border_' . $dossier->id . '_' . $i . '.pdf',
                    'dossier_pil_id' => $dossier->id,
                    'rapporteur_id' => $rapporteur->id,
                    'notification_id' => $notification->id,
                ];
            }
        }

        foreach ($bordereaux as $bordereau) {
            BordereauEnvoi::create($bordereau);
        }

        $this->command->info('✅ ' . count($bordereaux) . ' bordereaux d\'envoi de test créés avec succès!');
    }
}
