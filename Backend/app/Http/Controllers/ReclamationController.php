<?php

namespace App\Http\Controllers;

use App\Models\Reclamation;
use App\Models\DossierPIL;
use App\Traits\CacheableTrait;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class ReclamationController extends Controller
{
    use CacheableTrait;

    /**
     * Récupérer toutes les réclamations (AVEC CACHE REDIS)
     * GET /api/reclamations
     */
    public function index(): JsonResponse
    {
        $cacheKey = $this->getCacheKey('reclamations');

        $reclamations = $this->remember($cacheKey, $this->getTTL('list'), function () {
            return Reclamation::with('dossierPIL')->paginate(15);
        });

        return response()->json($reclamations);
    }

    /**
     * Créer une nouvelle réclamation
     * POST /api/reclamations
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'numero_reclamation' => 'required|string|unique:reclamations',
            'destinataire' => 'required|string',
            'url_fichier_reclamation' => 'nullable|string',
            'dossier_pil_id' => 'required|exists:dossiers_pil,id',
        ]);

        $reclamation = Reclamation::create($validated);

        // Invalider les caches pertinents
        $this->forgetResourceCache('reclamations');
        $this->forgetResourceCache('reclamations_by_dossier');

        return response()->json($reclamation, 201);
    }

    /**
     * Récupérer une réclamation spécifique (AVEC CACHE REDIS)
     * GET /api/reclamations/{id}
     */
    public function show($id): JsonResponse
    {
        $cacheKey = $this->getCacheKey('reclamation', $id);

        $reclamation = $this->remember($cacheKey, $this->getTTL('detail'), function () use ($id) {
            return Reclamation::with('dossierPIL')->findOrFail($id);
        });

        return response()->json($reclamation);
    }

    /**
     * Mettre à jour une réclamation
     * PUT /api/reclamations/{id}
     */
    public function update(Request $request, $id): JsonResponse
    {
        $reclamation = Reclamation::findOrFail($id);

        $validated = $request->validate([
            'numero_reclamation' => 'string|unique:reclamations,numero_reclamation,' . $id,
            'destinataire' => 'string',
            'url_fichier_reclamation' => 'nullable|string',
        ]);

        $reclamation->update($validated);

        // Invalider les caches pertinents
        $this->forgetCache($this->getCacheKey('reclamation', $id));
        $this->forgetResourceCache('reclamations');

        return response()->json($reclamation);
    }

    /**
     * Supprimer une réclamation
     * DELETE /api/reclamations/{id}
     */
    public function destroy($id): JsonResponse
    {
        $reclamation = Reclamation::findOrFail($id);
        $reclamation->delete();

        // Invalider les caches pertinents
        $this->forgetCache($this->getCacheKey('reclamation', $id));
        $this->forgetResourceCache('reclamations');

        return response()->json(['message' => 'Réclamation supprimée avec succès']);
    }

    /**
     * Récupérer les réclamations par dossier (AVEC CACHE REDIS)
     * GET /api/dossiers/{dossierId}/reclamations
     */
    public function getByDossier($dossierId): JsonResponse
    {
        $cacheKey = $this->getCacheKey('reclamations_by_dossier', $dossierId);

        $reclamations = $this->remember($cacheKey, $this->getTTL('list'), function () use ($dossierId) {
            return Reclamation::where('dossier_pil_id', $dossierId)->get();
        });

        return response()->json($reclamations);
    }

    /**
     * Rechercher des réclamations (AVEC CACHE REDIS)
     * GET /api/reclamations/search
     */
    public function search(Request $request): JsonResponse
    {
        $query = $request->get('query', '');
        $perPage = $request->get('per_page', 15);

        $cacheKey = $this->getCacheKey('reclamations_search', null, ['query' => $query, 'per_page' => $perPage]);

        $reclamations = $this->remember($cacheKey, $this->getTTL('search'), function () use ($query, $perPage) {
            return Reclamation::where('numero_reclamation', 'ilike', "%{$query}%")
                ->orWhere('destinataire', 'ilike', "%{$query}%")
                ->with('dossierPIL')
                ->paginate($perPage);
        });

        return response()->json($reclamations);
    }

    /**
     * Filtrer par destinataire (AVEC CACHE REDIS)
     * GET /api/reclamations/filter/destinataire
     */
    public function filterByDestinataire(Request $request): JsonResponse
    {
        $destinataire = $request->get('destinataire', '');
        $perPage = $request->get('per_page', 15);

        $cacheKey = $this->getCacheKey('reclamations_filter_destinataire', null, ['destinataire' => $destinataire, 'per_page' => $perPage]);

        $reclamations = $this->remember($cacheKey, $this->getTTL('search'), function () use ($destinataire, $perPage) {
            return Reclamation::where('destinataire', 'ilike', "%{$destinataire}%")
                ->with('dossierPIL')
                ->paginate($perPage);
        });

        return response()->json($reclamations);
    }

    /**
     * Statistiques globales des réclamations (AVEC CACHE REDIS)
     * GET /api/reclamations/stats
     */
    public function getStats(): JsonResponse
    {
        $cacheKey = $this->getCacheKey('reclamations_stats');

        $stats = $this->remember($cacheKey, $this->getTTL('stats'), function () {
            return ['total_reclamations' => Reclamation::count()];
        });

        return response()->json([
            'total_reclamations' => $stats['total_reclamations'],
            'message' => 'Statistiques des réclamations'
        ]);
    }

    /**
     * Statistiques des réclamations par dossier (AVEC CACHE REDIS)
     * GET /api/reclamations/stats/by-dossier
     */
    public function getStatsByDossier(): JsonResponse
    {
        $cacheKey = $this->getCacheKey('reclamations_stats_by_dossier');

        $stats = $this->remember($cacheKey, $this->getTTL('stats'), function () {
            return Reclamation::selectRaw('dossier_pil_id, COUNT(*) as count')
                ->groupBy('dossier_pil_id')
                ->with('dossierPIL')
                ->get()
                ->map(function ($item) {
                    return [
                        'dossier_pil_id' => $item->dossier_pil_id,
                        'count' => $item->count,
                        'dossierPIL' => $item->dossierPIL
                    ];
                });
        });

        return response()->json([
            'reclamations_by_dossier' => $stats,
            'total_dossiers_with_reclamations' => count($stats)
        ]);
    }
}

