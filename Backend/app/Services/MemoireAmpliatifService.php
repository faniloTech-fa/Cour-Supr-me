<?php

namespace App\Services;

use App\Models\MemoireAmpliatif;
use Illuminate\Contracts\Pagination\Paginator;

class MemoireAmpliatifService
{
    /**
     * Récupérer tous les mémoires ampliatifs avec pagination
     */
    public function getAllMemoires(int $perPage = 15): Paginator
    {
        return MemoireAmpliatif::with(['dossierPIL'])
            ->paginate($perPage);
    }

    /**
     * Ajouter un Mémoire Ampliatif comme complément à un DossierPIL
     */
    public function addMemoireComplement(array $data): MemoireAmpliatif
    {
        return MemoireAmpliatif::create($data);
    }

    /**
     * Récupérer un mémoire par ID
     */
    public function getMemoireById(int $id): MemoireAmpliatif
    {
        return MemoireAmpliatif::with(['dossierPIL'])
            ->findOrFail($id);
    }

    /**
     * Mettre à jour le Mémoire Ampliatif d'un DossierPIL
     * Retourne null si le mémoire n'existe pas
     */
    public function updateMemoireComplement(int $dossierPILId, array $data): ?MemoireAmpliatif
    {
        $memoire = MemoireAmpliatif::where('dossier_pil_id', $dossierPILId)->first();

        if (!$memoire) {
            return null;
        }

        $memoire->update($data);
        return $memoire;
    }

    /**
     * Supprimer le Mémoire Ampliatif d'un DossierPIL
     * Retourne true si supprimé, false si non trouvé
     */
    public function deleteMemoireComplement(int $dossierPILId): bool
    {
        $memoire = MemoireAmpliatif::where('dossier_pil_id', $dossierPILId)->first();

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
        return MemoireAmpliatif::whereHas('dossierPIL', function ($q) use ($query) {
            $q->where('numero_dossier_pil', 'ilike', "%{$query}%")
              ->orWhere('demandeur', 'ilike', "%{$query}%");
        })
        ->with(['dossierPIL'])
        ->paginate($perPage);
    }
}
