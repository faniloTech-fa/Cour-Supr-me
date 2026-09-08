<?php

namespace Database\Seeders;

use App\Models\Notification;
use App\Models\DossierPIL;
use Illuminate\Database\Seeder;

class NotificationSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $dossiers = DossierPIL::all();
        $notifications = [];

        foreach ($dossiers as $index => $dossier) {
            $notifications[] = [
                'numero_notification' => 'NOTIF-' . str_pad($index + 1, 4, '0', STR_PAD_LEFT),
                'partie_concernee' => match($index % 3) {
                    0 => 'Demandeur',
                    1 => 'Défendeur',
                    default => 'Ministère Public',
                },
                'ordonnance_ou_arret' => match($index % 2) {
                    0 => 'Ordonnance du 15 Janvier 2026',
                    default => 'Arrêt du 20 Janvier 2026',
                },
                'adresse' => match($index % 3) {
                    0 => 'Port-au-Prince, Rue Pavée',
                    1 => 'Cap-Haïtien, Boulevard du Nord',
                    default => 'Les Cayes, Rue Clérissaint',
                },
                'url_fichier_notification' => 'storage/notifications/notif_' . $dossier->id . '.pdf',
                'statut_notification' => match($index % 2) {
                    0 => 'envoyee',
                    default => 'en_attente',
                },
                'dossier_pil_id' => $dossier->id,
            ];
        }

        foreach ($notifications as $notification) {
            Notification::create($notification);
        }

        $this->command->info('✅ ' . count($notifications) . ' notifications de test créées avec succès!');
    }
}
