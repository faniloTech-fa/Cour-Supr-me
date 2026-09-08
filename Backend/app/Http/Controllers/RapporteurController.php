<?php

namespace App\Http\Controllers;

use App\Models\Rapporteur;
use App\Traits\CacheableTrait;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class RapporteurController extends Controller
{
    use CacheableTrait;

    /**
     * Récupérer tous les rapporteurs (AVEC CACHE REDIS)
     * GET /api/rapporteurs
     */
    public function index(): JsonResponse
    {
        $cacheKey = $this->getCacheKey('rapporteurs');

        $rapporteurs = $this->remember($cacheKey, $this->getTTL('list'), function () {
            return Rapporteur::with('bordereaux')->paginate(15);
        });

        return response()->json($rapporteurs);
    }

    /**
     * Créer un nouveau rapporteur
     * POST /api/rapporteurs
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom_rapporteur' => 'required|string',
            'nom_designateur' => 'nullable|string',
            'photo_rapporteur' => 'nullable|string',
            'im_rapporteur' => 'nullable|string',
        ]);

        $rapporteur = Rapporteur::create($validated);

        // Invalider les caches pertinents
        $this->forgetResourceCache('rapporteurs');
        $this->forgetResourceCache('rapporteurs_stats');
        $this->forgetResourceCache('rapporteurs_top');

        return response()->json($rapporteur, 201);
    }

    /**
     * Récupérer un rapporteur spécifique (AVEC CACHE REDIS)
     * GET /api/rapporteurs/{id}
     */
    public function show($id): JsonResponse
    {
        $cacheKey = $this->getCacheKey('rapporteur', $id);

        $rapporteur = $this->remember($cacheKey, $this->getTTL('detail'), function () use ($id) {
            return Rapporteur::with('bordereaux')->findOrFail($id);
        });

        return response()->json($rapporteur);
    }

    /**
     * Mettre à jour un rapporteur
     * PUT /api/rapporteurs/{id}
     */
    public function update(Request $request, $id): JsonResponse
    {
        $rapporteur = Rapporteur::findOrFail($id);

        $validated = $request->validate([
            'nom_rapporteur' => 'string',
            'nom_designateur' => 'nullable|string',
            'photo_rapporteur' => 'nullable|string',
            'im_rapporteur' => 'nullable|string',
        ]);

        $rapporteur->update($validated);

        // Invalider les caches pertinents
        $this->forgetCache($this->getCacheKey('rapporteur', $id));
        $this->forgetResourceCache('rapporteurs');
        $this->forgetResourceCache('rapporteurs_stats');
        $this->forgetResourceCache('rapporteurs_top');

        return response()->json($rapporteur);
    }

    /**
     * Supprimer un rapporteur
     * DELETE /api/rapporteurs/{id}
     */
    public function destroy($id): JsonResponse
    {
        $rapporteur = Rapporteur::findOrFail($id);
        $rapporteur->delete();

        // Invalider les caches pertinents
        $this->forgetCache($this->getCacheKey('rapporteur', $id));
        $this->forgetResourceCache('rapporteurs');
        $this->forgetResourceCache('rapporteurs_stats');
        $this->forgetResourceCache('rapporteurs_top');

        return response()->json(['message' => 'Rapporteur supprimé avec succès']);
    }

    /**
     * Récupérer les bordereaux assignés à un rapporteur (AVEC CACHE REDIS)
     * GET /api/rapporteurs/{id}/bordereaux
     */
    public function getBordereaux($id): JsonResponse
    {
        $cacheKey = $this->getCacheKey('rapporteur_bordereaux', $id);

        $bordereaux = $this->remember($cacheKey, $this->getTTL('list'), function () use ($id) {
            $rapporteur = Rapporteur::findOrFail($id);
            return $rapporteur->bordereaux()
                ->with(['dossierPIL', 'notification'])
                ->paginate(15);
        });

        return response()->json($bordereaux);
    }

    /**
     * Rechercher des rapporteurs (AVEC CACHE REDIS)
     * GET /api/rapporteurs/search
     */
    public function search(Request $request): JsonResponse
    {
        $query = $request->get('query', '');
        $perPage = $request->get('per_page', 15);

        $cacheKey = $this->getCacheKey('rapporteurs_search', null, ['query' => $query, 'per_page' => $perPage]);

        $rapporteurs = $this->remember($cacheKey, $this->getTTL('search'), function () use ($query, $perPage) {
            return Rapporteur::where('nom_rapporteur', 'ilike', "%{$query}%")
                ->orWhere('im_rapporteur', 'ilike', "%{$query}%")
                ->with('bordereaux')
                ->paginate($perPage);
        });

        return response()->json($rapporteurs);
    }

    /**
     * Récupérer les statistiques des rapporteurs (AVEC CACHE REDIS)
     * GET /api/rapporteurs/stats
     */
    public function getStats(): JsonResponse
    {
        $cacheKey = $this->getCacheKey('rapporteurs_stats');

        $stats = $this->remember($cacheKey, $this->getTTL('stats'), function () {
            return [
                'total' => Rapporteur::count(),
                'with_bordereaux' => Rapporteur::has('bordereaux')->count(),
                'bordereaux_total' => Rapporteur::selectRaw('COUNT(bordereaux_envoi.id) as total')
                    ->leftJoin('bordereaux_envoi', 'rapporteurs.id', '=', 'bordereaux_envoi.rapporteur_id')
                    ->value('total') ?? 0,
            ];
        });

        return response()->json($stats);
    }

    /**
     * Récupérer les top rapporteurs (AVEC CACHE REDIS)
     * GET /api/rapporteurs/top
     */
    public function getTopRapporteurs(Request $request): JsonResponse
    {
        $limit = $request->get('limit', 10);

        $cacheKey = $this->getCacheKey('rapporteurs_top', null, ['limit' => $limit]);

        $rapporteurs = $this->remember($cacheKey, $this->getTTL('stats'), function () use ($limit) {
            return Rapporteur::withCount('bordereaux')
                ->orderByDesc('bordereaux_count')
                ->limit($limit)
                ->get();
        });

        return response()->json($rapporteurs);
    }
}
