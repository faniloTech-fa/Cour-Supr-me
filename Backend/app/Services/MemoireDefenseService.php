<?php

namespace App\Services;

use App\Models\MemoireDefense;
use Illuminate\Contracts\Pagination\Paginator;

class MemoireDefenseService
{
    /**
     * Récupérer tous les mémoires de défense avec pagination
     */
    public function getAllMemoires(int $perPage = 15): Paginator
    {
        return MemoireDefense::with(['dossierPIL'])
            ->paginate($perPage);
    }

    /**
     * Ajouter un Mémoire de Défense comme complément à un DossierPIL
     */
    public function addMemoireComplement(array $data): MemoireDefense
    {
        return MemoireDefense::create($data);
    }

    /**
     * Récupérer un mémoire par ID
     */
    public function getMemoireById(int $id): MemoireDefense
    {
        return MemoireDefense::with(['dossierPIL'])
            ->findOrFail($id);
    }

    /**
     * Mettre à jour le Mémoire de Défense d'un DossierPIL
     * Retourne null si le mémoire n'existe pas
     */
    public function updateMemoireComplement(int $dossierPILId, array $data): ?MemoireDefense
    {
        $memoire = MemoireDefense::where('dossier_pil_id', $dossierPILId)->first();

        if (!$memoire) {
            return null;
        }

        $memoire->update($data);
        return $memoire;
    }

    /**
     * Supprimer le Mémoire de Défense d'un DossierPIL
     * Retourne true si supprimé, false si non trouvé
     */
    public function deleteMemoireComplement(int $dossierPILId): bool
    {
        $memoire = MemoireDefense::where('dossier_pil_id', $dossierPILId)->first();

        if (!$memoire) {
            return false;
        }

        return $memoire->delete();
    }

    /**
     * Rechercher des mémoires
     */
    public function search(string $query, int $perPage = 15): Paginator
    {
        return MemoireDefense::whereHas('dossierPIL', function ($q) use ($query) {
            $q->where('numero_dossier_pil', 'ilike', "%{$query}%")
              ->orWhere('demandeur', 'ilike', "%{$query}%");
        })
        ->with(['dossierPIL'])
        ->paginate($perPage);
    }
}
