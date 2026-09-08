<?php

namespace App\Services;

use App\Models\Notification;
use Illuminate\Contracts\Pagination\Paginator;
use Illuminate\Database\Eloquent\Collection;

class NotificationService
{
    /**
     * Récupérer toutes les notifications avec pagination
     */
    public function getAllNotifications(int $perPage = 15): Paginator
    {
        return Notification::with(['dossierPIL', 'bordereaux'])
            ->paginate($perPage);
    }

    /**
     * Créer une nouvelle notification
     */
    public function createNotification(array $data): Notification
    {
        return Notification::create($data);
    }

    /**
     * Récupérer une notification par ID
     */
    public function getNotificationById(int $id): Notification
    {
        return Notification::with(['dossierPIL', 'bordereaux'])
            ->findOrFail($id);
    }

    /**
     * Mettre à jour une notification
     */
    public function updateNotification(int $id, array $data): Notification
    {
        $notification = Notification::findOrFail($id);
        $notification->update($data);

        return $notification;
    }

    /**
     * Supprimer une notification
     */
    public function deleteNotification(int $id): bool
    {
        $notification = Notification::findOrFail($id);
        return $notification->delete();
    }

    /**
     * Changer le statut d'une notification
     */
    public function changeStatus(int $id, string $newStatus): Notification
    {
        $statuses = ['en_attente', 'envoyee', 'recue', 'rejetee'];

        if (!in_array($newStatus, $statuses)) {
            throw new \InvalidArgumentException("Statut invalide: {$newStatus}");
        }

        $notification = Notification::findOrFail($id);
        $notification->update(['statut_notification' => $newStatus]);

        return $notification;
    }

    /**
     * Récupérer les notifications par dossier
     */
    public function getNotificationByDossier(int $dossierId): Collection
    {
        return Notification::where('dossier_pil_id', $dossierId)
            ->with('bordereaux')
            ->get();
    }

    /**
     * Récupérer les notifications par statut
     */
    public function getNotificationByStatus(string $status, int $perPage = 15): Paginator
    {
        return Notification::where('statut_notification', $status)
            ->with(['dossierPIL', 'bordereaux'])
            ->paginate($perPage);
    }

    /**
     * Associer des bordereaux à une notification
     */
    public function attachBordereaux(int $notificationId, array $bordereauIds): Notification
    {
        $notification = Notification::findOrFail($notificationId);
        $notification->bordereaux()->sync($bordereauIds);

        return $notification->load('bordereaux');
    }

    /**
     * Détacher des bordereaux d'une notification
     */
    public function detachBordereaux(int $notificationId, array $bordereauIds): Notification
    {
        $notification = Notification::findOrFail($notificationId);
        $notification->bordereaux()->detach($bordereauIds);

        return $notification->load('bordereaux');
    }

    /**
     * Récupérer les notifications envoyées
     */
    public function getNotificationsSent(int $perPage = 15): Paginator
    {
        return Notification::where('statut_notification', 'envoyee')
            ->with(['dossierPIL', 'bordereaux'])
            ->paginate($perPage);
    }

    /**
     * Récupérer les notifications reçues
     */
    public function getNotificationsReceived(int $perPage = 15): Paginator
    {
        return Notification::where('statut_notification', 'recue')
            ->with(['dossierPIL', 'bordereaux'])
            ->paginate($perPage);
    }

    /**
     * Compter les notifications par statut
     */
    public function countByStatus(): array
    {
        return [
            'total' => Notification::count(),
            'en_attente' => Notification::where('statut_notification', 'en_attente')->count(),
            'envoyee' => Notification::where('statut_notification', 'envoyee')->count(),
            'recue' => Notification::where('statut_notification', 'recue')->count(),
            'rejetee' => Notification::where('statut_notification', 'rejetee')->count(),
        ];
    }
}
