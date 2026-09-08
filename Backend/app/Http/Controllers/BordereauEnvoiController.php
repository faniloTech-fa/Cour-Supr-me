<?php

namespace App\Http\Controllers;

use App\Models\BordereauEnvoi;
use App\Models\DossierPIL;
use App\Models\Rapporteur;
use App\Traits\CacheableTrait;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class BordereauEnvoiController extends Controller
{
    use CacheableTrait;

    /**
     * Récupérer tous les bordereaux (AVEC CACHE REDIS)
     * GET /api/bordereaux
     */
    public function index(): JsonResponse
    {
        $cacheKey = $this->getCacheKey('bordereaux');

        $bordereaux = $this->remember($cacheKey, $this->getTTL('list'), function () {
            return BordereauEnvoi::with(['dossierPIL', 'rapporteur', 'notification'])->paginate(15);
        });

        return response()->json($bordereaux);
    }

    /**
     * Créer un nouveau bordereau
     * POST /api/bordereaux
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'numero_bordereau' => 'required|string|unique:bordereaux_envoi',
            'rang' => 'required|integer',
            'designation' => 'required|string',
            'nombre' => 'required|integer',
            'observation' => 'nullable|string',
            'dossier_pil_id' => 'required|exists:dossiers_pil,id',
            'rapporteur_id' => 'nullable|exists:rapporteurs,id',
            'notification_id' => 'nullable|exists:notifications,id',
        ]);

        $bordereau = BordereauEnvoi::create($validated);

        // Invalider les caches pertinents
        $this->forgetResourceCache('bordereaux');
        $this->forgetResourceCache('bordereaux_stats');

        return response()->json($bordereau, 201);
    }

    /**
     * Récupérer un bordereau spécifique (AVEC CACHE REDIS)
     * GET /api/bordereaux/{id}
     */
    public function show($id): JsonResponse
    {
        $cacheKey = $this->getCacheKey('bordereau', $id);

        $bordereau = $this->remember($cacheKey, $this->getTTL('detail'), function () use ($id) {
            return BordereauEnvoi::with(['dossierPIL', 'rapporteur', 'notification'])->findOrFail($id);
        });

        return response()->json($bordereau);
    }

    /**
     * Mettre à jour un bordereau
     * PUT /api/bordereaux/{id}
     */
    public function update(Request $request, $id): JsonResponse
    {
        $bordereau = BordereauEnvoi::findOrFail($id);

        $validated = $request->validate([
            'numero_bordereau' => 'string|unique:bordereaux_envoi,numero_bordereau,' . $id,
            'rang' => 'integer',
            'designation' => 'string',
            'nombre' => 'integer',
            'observation' => 'nullable|string',
            'est_signer_gec' => 'boolean',
            'est_envoye_ppcs' => 'boolean',
            'rapporteur_id' => 'nullable|exists:rapporteurs,id',
        ]);

        $bordereau->update($validated);

        // Invalider les caches pertinents
        $this->forgetCache($this->getCacheKey('bordereau', $id));
        $this->forgetResourceCache('bordereaux');
        $this->forgetResourceCache('bordereaux_stats');

        return response()->json($bordereau);
    }

    /**
     * Supprimer un bordereau
     * DELETE /api/bordereaux/{id}
     */
    public function destroy($id): JsonResponse
    {
        $bordereau = BordereauEnvoi::findOrFail($id);
        $bordereau->delete();

        // Invalider les caches pertinents
        $this->forgetCache($this->getCacheKey('bordereau', $id));
        $this->forgetResourceCache('bordereaux');
        $this->forgetResourceCache('bordereaux_stats');

        return response()->json(['message' => 'Bordereau supprimé avec succès']);
    }

    /**
     * Signer un bordereau (GEC)
     * PATCH /api/bordereaux/{id}/signer-gec
     */
    public function signerGEC($id): JsonResponse
    {
        $bordereau = BordereauEnvoi::findOrFail($id);
        $bordereau->update(['est_signer_gec' => true]);

        // Invalider les caches pertinents
        $this->forgetCache($this->getCacheKey('bordereau', $id));
        $this->forgetResourceCache('bordereaux');
        $this->forgetResourceCache('bordereaux_stats');
        $this->forgetResourceCache('bordereaux_signed_gec');

        return response()->json(['message' => 'Bordereau signé GEC', 'bordereau' => $bordereau]);
    }

    /**
     * Envoyer un bordereau (PPCS)
     * PATCH /api/bordereaux/{id}/envoyer-ppcs
     */
    public function envoyerPPCS($id): JsonResponse
    {
        $bordereau = BordereauEnvoi::findOrFail($id);
        $bordereau->update(['est_envoye_ppcs' => true]);

        // Invalider les caches pertinents
        $this->forgetCache($this->getCacheKey('bordereau', $id));
        $this->forgetResourceCache('bordereaux');
        $this->forgetResourceCache('bordereaux_stats');
        $this->forgetResourceCache('bordereaux_sent_ppcs');

        return response()->json(['message' => 'Bordereau envoyé PPCS', 'bordereau' => $bordereau]);
    }

    /**
     * Assigner un rapporteur à un bordereau
     * PATCH /api/bordereaux/{id}/assigner-rapporteur
     */
    public function assignerRapporteur(Request $request, $id): JsonResponse
    {
        $validated = $request->validate([
            'rapporteur_id' => 'required|exists:rapporteurs,id',
        ]);

        $bordereau = BordereauEnvoi::findOrFail($id);
        $bordereau->update($validated);

        // Invalider les caches pertinents
        $this->forgetCache($this->getCacheKey('bordereau', $id));
        $this->forgetResourceCache('bordereaux');
        $this->forgetResourceCache('bordereaux_stats');

        return response()->json(['message' => 'Rapporteur assigné', 'bordereau' => $bordereau]);
    }

    /**
     * Récupérer les bordereaux par dossier (AVEC CACHE REDIS)
     * GET /api/dossiers/{dossierId}/bordereaux
     */
    public function getByDossier($dossierId): JsonResponse
    {
        $cacheKey = $this->getCacheKey('bordereaux_by_dossier', $dossierId);

        $bordereaux = $this->remember($cacheKey, $this->getTTL('list'), function () use ($dossierId) {
            return BordereauEnvoi::where('dossier_pil_id', $dossierId)
                ->with(['rapporteur', 'notification'])
                ->get();
        });

        return response()->json($bordereaux);
    }

    /**
     * Rechercher des bordereaux (AVEC CACHE REDIS)
     * GET /api/bordereaux/search
     */
    public function search(Request $request): JsonResponse
    {
        $query = $request->get('query', '');
        $perPage = $request->get('per_page', 15);

        $cacheKey = $this->getCacheKey('bordereaux_search', null, ['query' => $query, 'per_page' => $perPage]);

        $bordereaux = $this->remember($cacheKey, $this->getTTL('search'), function () use ($query, $perPage) {
            return BordereauEnvoi::where('numero_bordereau', 'ilike', "%{$query}%")
                ->orWhere('designation', 'ilike', "%{$query}%")
                ->with(['dossierPIL', 'rapporteur', 'notification'])
                ->paginate($perPage);
        });

        return response()->json($bordereaux);
    }

    /**
     * Récupérer les statistiques des bordereaux (AVEC CACHE REDIS)
     * GET /api/bordereaux/stats
     */
    public function getStats(): JsonResponse
    {
        $cacheKey = $this->getCacheKey('bordereaux_stats');

        $stats = $this->remember($cacheKey, $this->getTTL('stats'), function () {
            return [
                'total' => BordereauEnvoi::count(),
                'signed_gec' => BordereauEnvoi::where('est_signer_gec', true)->count(),
                'sent_ppcs' => BordereauEnvoi::where('est_envoye_ppcs', true)->count(),
                'with_rapporteur' => BordereauEnvoi::whereNotNull('rapporteur_id')->count(),
            ];
        });

        return response()->json($stats);
    }

    /**
     * Récupérer les bordereaux signés par le GEC (AVEC CACHE REDIS)
     * GET /api/bordereaux/signer
     */
    public function getSignedByGEC(): JsonResponse
    {
        $cacheKey = $this->getCacheKey('bordereaux_signed_gec');

        $bordereaux = $this->remember($cacheKey, $this->getTTL('list'), function () {
            return BordereauEnvoi::where('est_signer_gec', true)
                ->with(['dossierPIL', 'rapporteur', 'notification'])
                ->paginate(15);
        });

        return response()->json($bordereaux);
    }

    /**
     * Récupérer les bordereaux envoyés via PPCS (AVEC CACHE REDIS)
     * GET /api/bordereaux/envoye
     */
    public function getSentViaPPCS(): JsonResponse
    {
        $cacheKey = $this->getCacheKey('bordereaux_sent_ppcs');

        $bordereaux = $this->remember($cacheKey, $this->getTTL('list'), function () {
            return BordereauEnvoi::where('est_envoye_ppcs', true)
                ->with(['dossierPIL', 'rapporteur', 'notification'])
                ->paginate(15);
        });

        return response()->json($bordereaux);
    }
}
