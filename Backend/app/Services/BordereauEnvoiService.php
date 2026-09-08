<?php

namespace App\Services;

use App\Models\BordereauEnvoi;
use App\Models\Rapporteur;
use Illuminate\Contracts\Pagination\Paginator;
use Illuminate\Database\Eloquent\Collection;

class BordereauEnvoiService
{
    /**
     * Récupérer tous les bordereaux avec pagination
     */
    public function getAllBordereaux(int $perPage = 15): Paginator
    {
        return BordereauEnvoi::with(['dossierPIL', 'rapporteur', 'notification'])
            ->paginate($perPage);
    }

    /**
     * Créer un nouveau bordereau
     */
    public function createBordereau(array $data): BordereauEnvoi
    {
        return BordereauEnvoi::create($data);
    }

    /**
     * Récupérer un bordereau par ID
     */
    public function getBordereauById(int $id): BordereauEnvoi
    {
        return BordereauEnvoi::with(['dossierPIL', 'rapporteur', 'notification'])
            ->findOrFail($id);
    }

    /**
     * Mettre à jour un bordereau
     */
    public function updateBordereau(int $id, array $data): BordereauEnvoi
    {
        $bordereau = BordereauEnvoi::findOrFail($id);
        $bordereau->update($data);

        return $bordereau;
    }

    /**
     * Supprimer un bordereau
     */
    public function deleteBordereau(int $id): bool
    {
        $bordereau = BordereauEnvoi::findOrFail($id);
        return $bordereau->delete();
    }

    /**
     * Signer un bordereau par le GEC
     */
    public function signerGEC(int $id): BordereauEnvoi
    {
        $bordereau = BordereauEnvoi::findOrFail($id);
        $bordereau->update(['est_signer_gec' => true]);

        return $bordereau;
    }

    /**
     * Envoyer un bordereau via PPCS
     */
    public function envoyerPPCS(int $id): BordereauEnvoi
    {
        $bordereau = BordereauEnvoi::findOrFail($id);
        $bordereau->update(['est_envoye_ppcs' => true]);

        return $bordereau;
    }

    /**
     * Assigner un rapporteur à un bordereau
     */
    public function assignerRapporteur(int $bordereauId, int $rapporteurId): BordereauEnvoi
    {
        $bordereau = BordereauEnvoi::findOrFail($bordereauId);

        // Vérifier que le rapporteur existe
        Rapporteur::findOrFail($rapporteurId);

        $bordereau->update(['rapporteur_id' => $rapporteurId]);

        return $bordereau;
    }

    /**
     * Récupérer les bordereaux par dossier
     */
    public function getBordereauByDossier(int $dossierId): Collection
    {
        return BordereauEnvoi::where('dossier_pil_id', $dossierId)
            ->with(['rapporteur', 'notification'])
            ->get();
    }

    /**
     * Récupérer les bordereaux signés par GEC
     */
    public function getBordereauSignedByGEC(int $perPage = 15): Paginator
    {
        return BordereauEnvoi::where('est_signer_gec', true)
            ->with(['dossierPIL', 'rapporteur'])
            ->paginate($perPage);
    }

    /**
     * Récupérer les bordereaux envoyés via PPCS
     */
    public function getBordereauSentViaPPCS(int $perPage = 15): Paginator
    {
        return BordereauEnvoi::where('est_envoye_ppcs', true)
            ->with(['dossierPIL', 'rapporteur'])
            ->paginate($perPage);
    }

    /**
     * Récupérer les bordereaux assignés à un rapporteur
     */
    public function getBordereauByRapporteur(int $rapporteurId, int $perPage = 15): Paginator
    {
        return BordereauEnvoi::where('rapporteur_id', $rapporteurId)
            ->with(['dossierPIL', 'notification'])
            ->paginate($perPage);
    }

    /**
     * Compter les bordereaux par statut
     */
    public function countByStatus(): array
    {
        return [
            'total' => BordereauEnvoi::count(),
            'signed_gec' => BordereauEnvoi::where('est_signer_gec', true)->count(),
            'sent_ppcs' => BordereauEnvoi::where('est_envoye_ppcs', true)->count(),
            'with_rapporteur' => BordereauEnvoi::whereNotNull('rapporteur_id')->count(),
        ];
    }
}
