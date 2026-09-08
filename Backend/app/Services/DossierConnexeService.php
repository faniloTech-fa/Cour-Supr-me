<?php

namespace App\Services;

use App\Models\DossierConnexe;
use Illuminate\Contracts\Pagination\Paginator;

class DossierConnexeService
{
    /**
     * Récupérer tous les dossiers connexes avec pagination
     */
    public function getAllDossiers(int $perPage = 15): Paginator
    {
        return DossierConnexe::with(['dossierPIL'])
            ->paginate($perPage);
    }

    /**
     * Ajouter un Dossier Connexe comme complément à un DossierPIL
     */
    public function addDossierComplement(array $data): DossierConnexe
    {
        return DossierConnexe::create($data);
    }

    /**
     * Récupérer un dossier par ID
     */
    public function getDossierById(int $id): DossierConnexe
    {
        return DossierConnexe::with(['dossierPIL'])
            ->findOrFail($id);
    }

    /**
     * Mettre à jour le Dossier Connexe d'un DossierPIL
     * Retourne null si le dossier n'existe pas
     */
    public function updateDossierComplement(int $dossierPILId, array $data): ?DossierConnexe
    {
        $dossier = DossierConnexe::where('dossier_pil_id', $dossierPILId)->first();

        if (!$dossier) {
            return null;
        }

        $dossier->update($data);
        return $dossier;
    }

    /**
     * Supprimer le Dossier Connexe d'un DossierPIL
     * Retourne true si supprimé, false si non trouvé
     */
    public function deleteDossierComplement(int $dossierPILId): bool
    {
        $dossier = DossierConnexe::where('dossier_pil_id', $dossierPILId)->first();

        if (!$dossier) {
            return false;
        }

        return $dossier->delete();
    }

    /**
     * Rechercher des dossiers connexes
     */
    public function search(string $query, int $perPage = 15): Paginator
    {
        return DossierConnexe::whereHas('dossierPIL', function ($q) use ($query) {
            $q->where('numero_dossier_pil', 'ilike', "%{$query}%")
              ->orWhere('demandeur', 'ilike', "%{$query}%");
        })
        ->orWhere('numero_dossier_connexe', 'ilike', "%{$query}%")
        ->with(['dossierPIL'])
        ->paginate($perPage);
    }
}
