<?php

namespace App\Services;

use App\Models\Rapport;
use Illuminate\Contracts\Pagination\Paginator;

class RapportService
{
    /**
     * Récupérer tous les rapports avec pagination
     */
    public function getAllRapports(int $perPage = 15): Paginator
    {
        return Rapport::with(['dossierPIL'])
            ->paginate($perPage);
    }

    /**
     * Ajouter un Rapport comme complément à un DossierPIL
     */
    public function addRapportComplement(array $data): Rapport
    {
        return Rapport::create($data);
    }

    /**
     * Récupérer un rapport par ID
     */
    public function getRapportById(int $id): Rapport
    {
        return Rapport::with(['dossierPIL'])
            ->findOrFail($id);
    }

    /**
     * Mettre à jour le Rapport d'un DossierPIL
     * Retourne null si le rapport n'existe pas
     */
    public function updateRapportComplement(int $dossierPILId, array $data): ?Rapport
    {
        $rapport = Rapport::where('dossier_pil_id', $dossierPILId)->first();

        if (!$rapport) {
            return null;
        }

        $rapport->update($data);
        return $rapport;
    }

    /**
     * Supprimer le Rapport d'un DossierPIL
     * Retourne true si supprimé, false si non trouvé
     */
    public function deleteRapportComplement(int $dossierPILId): bool
    {
        $rapport = Rapport::where('dossier_pil_id', $dossierPILId)->first();

        if (!$rapport) {
            return false;
        }

        return $rapport->delete();
    }

    /**
     * Rechercher des rapports
     */
    public function search(string $query, int $perPage = 15): Paginator
    {
        return Rapport::whereHas('dossierPIL', function ($q) use ($query) {
            $q->where('numero_dossier_pil', 'ilike', "%{$query}%")
              ->orWhere('demandeur', 'ilike', "%{$query}%");
        })
        ->orWhere('nom_rapporteur', 'ilike', "%{$query}%")
        ->with(['dossierPIL'])
        ->paginate($perPage);
    }
}
