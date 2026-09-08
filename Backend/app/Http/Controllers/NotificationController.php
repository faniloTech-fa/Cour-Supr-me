<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use App\Models\DossierPIL;
use App\Traits\CacheableTrait;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class NotificationController extends Controller
{
    use CacheableTrait;

    /**
     * Récupérer toutes les notifications (AVEC CACHE REDIS)
     * GET /api/notifications
     */
    public function index(): JsonResponse
    {
        $cacheKey = $this->getCacheKey('notifications');

        $notifications = $this->remember($cacheKey, $this->getTTL('list'), function () {
            return Notification::with(['dossierPIL', 'bordereaux'])->paginate(15);
        });

        return response()->json($notifications);
    }

    /**
     * Créer une nouvelle notification
     * POST /api/notifications
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'numero_notification' => 'required|string|unique:notifications',
            'partie_concernee' => 'required|string',
            'ordonnance_ou_arret' => 'nullable|string',
            'adresse' => 'nullable|string',
            'url_fichier_notification' => 'nullable|string',
            'statut_notification' => 'required|in:en_attente,envoyee,recue,rejetee',
            'dossier_pil_id' => 'required|exists:dossiers_pil,id',
        ]);

        $notification = Notification::create($validated);

        // Invalider les caches pertinents
        $this->forgetResourceCache('notifications');
        $this->forgetResourceCache('notifications_stats');

        return response()->json($notification, 201);
    }

    /**
     * Récupérer une notification spécifique (AVEC CACHE REDIS)
     * GET /api/notifications/{id}
     */
    public function show($id): JsonResponse
    {
        $cacheKey = $this->getCacheKey('notification', $id);

        $notification = $this->remember($cacheKey, $this->getTTL('detail'), function () use ($id) {
            return Notification::with(['dossierPIL', 'bordereaux'])->findOrFail($id);
        });

        return response()->json($notification);
    }

    /**
     * Mettre à jour une notification
     * PUT /api/notifications/{id}
     */
    public function update(Request $request, $id): JsonResponse
    {
        $notification = Notification::findOrFail($id);

        $validated = $request->validate([
            'numero_notification' => 'string|unique:notifications,numero_notification,' . $id,
            'partie_concernee' => 'string',
            'ordonnance_ou_arret' => 'nullable|string',
            'adresse' => 'nullable|string',
            'url_fichier_notification' => 'nullable|string',
            'statut_notification' => 'in:en_attente,envoyee,recue,rejetee',
        ]);

        $notification->update($validated);

        // Invalider les caches pertinents
        $this->forgetCache($this->getCacheKey('notification', $id));
        $this->forgetResourceCache('notifications');
        $this->forgetResourceCache('notifications_stats');

        return response()->json($notification);
    }

    /**
     * Supprimer une notification
     * DELETE /api/notifications/{id}
     */
    public function destroy($id): JsonResponse
    {
        $notification = Notification::findOrFail($id);
        $notification->delete();

        // Invalider les caches pertinents
        $this->forgetCache($this->getCacheKey('notification', $id));
        $this->forgetResourceCache('notifications');
        $this->forgetResourceCache('notifications_stats');

        return response()->json(['message' => 'Notification supprimée avec succès']);
    }

    /**
     * Changer le statut d'une notification
     * PATCH /api/notifications/{id}/statut
     */
    public function changeStatut(Request $request, $id): JsonResponse
    {
        $validated = $request->validate([
            'statut_notification' => 'required|in:en_attente,envoyee,recue,rejetee',
        ]);

        $notification = Notification::findOrFail($id);
        $notification->update($validated);

        // Invalider les caches pertinents
        $this->forgetCache($this->getCacheKey('notification', $id));
        $this->forgetResourceCache('notifications');
        $this->forgetResourceCache('notifications_stats');

        return response()->json(['message' => 'Statut modifié', 'notification' => $notification]);
    }

    /**
     * Récupérer les notifications par dossier (AVEC CACHE REDIS)
     * GET /api/dossiers/{dossierId}/notifications
     */
    public function getByDossier($dossierId): JsonResponse
    {
        $cacheKey = $this->getCacheKey('notifications_by_dossier', $dossierId);

        $notifications = $this->remember($cacheKey, $this->getTTL('list'), function () use ($dossierId) {
            return Notification::where('dossier_pil_id', $dossierId)
                ->with('bordereaux')
                ->get();
        });

        return response()->json($notifications);
    }

    /**
     * Récupérer les notifications par statut (AVEC CACHE REDIS)
     * GET /api/notifications/statut/{statut}
     */
    public function getByStatut($statut): JsonResponse
    {
        $cacheKey = $this->getCacheKey('notifications_by_statut', $statut);

        $notifications = $this->remember($cacheKey, $this->getTTL('list'), function () use ($statut) {
            return Notification::where('statut_notification', $statut)
                ->with(['dossierPIL', 'bordereaux'])
                ->paginate(15);
        });

        return response()->json($notifications);
    }

    /**
     * Associer des bordereaux à une notification
     * POST /api/notifications/{id}/bordereaux
     */
    public function attachBordereaux(Request $request, $id): JsonResponse
    {
        $validated = $request->validate([
            'bordereau_ids' => 'required|array',
            'bordereau_ids.*' => 'exists:bordereaux_envoi,id',
        ]);

        $notification = Notification::findOrFail($id);
        $notification->bordereaux()->sync($validated['bordereau_ids']);

        // Invalider le cache
        $this->forgetCache($this->getCacheKey('notification', $id));
        $this->forgetResourceCache('notifications');

        return response()->json(['message' => 'Bordereaux associés', 'notification' => $notification->load('bordereaux')]);
    }

    /**
     * Rechercher des notifications (AVEC CACHE REDIS)
     * GET /api/notifications/search
     */
    public function search(Request $request): JsonResponse
    {
        $query = $request->get('query', '');
        $perPage = $request->get('per_page', 15);

        $cacheKey = $this->getCacheKey('notifications_search', null, ['query' => $query, 'per_page' => $perPage]);

        $notifications = $this->remember($cacheKey, $this->getTTL('search'), function () use ($query, $perPage) {
            return Notification::where('numero_notification', 'ilike', "%{$query}%")
                ->orWhere('partie_concernee', 'ilike', "%{$query}%")
                ->with(['dossierPIL', 'bordereaux'])
                ->paginate($perPage);
        });

        return response()->json($notifications);
    }

    /**
     * Statistiques des notifications (AVEC CACHE REDIS)
     * GET /api/notifications/stats
     */
    public function getStats(): JsonResponse
    {
        $cacheKey = $this->getCacheKey('notifications_stats');

        $stats = $this->remember($cacheKey, $this->getTTL('stats'), function () {
            return [
                'total' => Notification::count(),
                'en_attente' => Notification::where('statut_notification', 'en_attente')->count(),
                'envoyee' => Notification::where('statut_notification', 'envoyee')->count(),
                'recue' => Notification::where('statut_notification', 'recue')->count(),
                'rejetee' => Notification::where('statut_notification', 'rejetee')->count(),
            ];
        });

        return response()->json($stats);
    }
}
