<?php

namespace App\Services;

use App\Models\Audiance;
use Illuminate\Contracts\Pagination\Paginator;

class AudianceService
{
    /**
     * Récupérer toutes les audiences avec pagination
     */
    public function getAllAudiences(int $perPage = 15): Paginator
    {
        return Audiance::with(['dossierPIL'])
            ->paginate($perPage);
    }

    /**
     * Ajouter une Audience comme complément à un DossierPIL
     */
    public function addAudianceComplement(array $data): Audiance
    {
        return Audiance::create($data);
    }

    /**
     * Récupérer une audience par ID
     */
    public function getAudianceById(int $id): Audiance
    {
        return Audiance::with(['dossierPIL'])
            ->findOrFail($id);
    }

    /**
     * Mettre à jour l'Audience d'un DossierPIL
     * Retourne null si l'audience n'existe pas
     */
    public function updateAudianceComplement(int $dossierPILId, array $data): ?Audiance
    {
        $audience = Audiance::where('dossier_pil_id', $dossierPILId)->first();

        if (!$audience) {
            return null;
        }

        $audience->update($data);
        return $audience;
    }

    /**
     * Supprimer l'Audience d'un DossierPIL
     * Retourne true si supprimée, false si non trouvée
     */
    public function deleteAudianceComplement(int $dossierPILId): bool
    {
        $audience = Audiance::where('dossier_pil_id', $dossierPILId)->first();

        if (!$audience) {
            return false;
        }

        return $audience->delete();
    }

    /**
     * Rechercher des audiences
     */
    public function search(string $query, int $perPage = 15): Paginator
    {
        return Audiance::whereHas('dossierPIL', function ($q) use ($query) {
            $q->where('numero_dossier_pil', 'ilike', "%{$query}%")
              ->orWhere('demandeur', 'ilike', "%{$query}%");
        })
        ->orWhere('ref_audience', 'ilike', "%{$query}%")
        ->with(['dossierPIL'])
        ->paginate($perPage);
    }
}
