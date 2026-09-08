<?php

namespace App\Services;

use App\Models\Reclamation;
use Illuminate\Contracts\Pagination\Paginator;
use Illuminate\Database\Eloquent\Collection;

class ReclamationService
{
    /**
     * Récupérer toutes les réclamations avec pagination
     */
    public function getAllReclamations(int $perPage = 15): Paginator
    {
        return Reclamation::with('dossierPIL')
            ->paginate($perPage);
    }

    /**
     * Créer une nouvelle réclamation
     */
    public function createReclamation(array $data): Reclamation
    {
        return Reclamation::create($data);
    }

    /**
     * Récupérer une réclamation par ID
     */
    public function getReclamationById(int $id): Reclamation
    {
        return Reclamation::with('dossierPIL')
            ->findOrFail($id);
    }

    /**
     * Mettre à jour une réclamation
     */
    public function updateReclamation(int $id, array $data): Reclamation
    {
        $reclamation = Reclamation::findOrFail($id);
        $reclamation->update($data);

        return $reclamation;
    }

    /**
     * Supprimer une réclamation
     */
    public function deleteReclamation(int $id): bool
    {
        $reclamation = Reclamation::findOrFail($id);
        return $reclamation->delete();
    }

    /**
     * Récupérer les réclamations par dossier
     */
    public function getReclamationByDossier(int $dossierId): Collection
    {
        return Reclamation::where('dossier_pil_id', $dossierId)
            ->get();
    }

    /**
     * Compter les réclamations par dossier
     */
    public function countByDossier(): array
    {
        return Reclamation::selectRaw('dossier_pil_id, COUNT(*) as count')
            ->groupBy('dossier_pil_id')
            ->pluck('count', 'dossier_pil_id')
            ->toArray();
    }

    /**
     * Chercher des réclamations par numéro
     */
    public function search(string $query, int $perPage = 15): Paginator
    {
        return Reclamation::where('numero_reclamation', 'ilike', "%{$query}%")
            ->orWhere('destinataire', 'ilike', "%{$query}%")
            ->with('dossierPIL')
            ->paginate($perPage);
    }

    /**
     * Récupérer les réclamations d'un destinataire
     */
    public function getReclamationByDestinataire(string $destinataire, int $perPage = 15): Paginator
    {
        return Reclamation::where('destinataire', 'ilike', "%{$destinataire}%")
            ->with('dossierPIL')
            ->paginate($perPage);
    }

    /**
     * Compter le total des réclamations
     */
    public function countTotal(): int
    {
        return Reclamation::count();
    }

    /**
     * Obtenir les statistiques par dossier
     */
    public function getStatsByDossier(): array
    {
        return Reclamation::selectRaw('dossier_pil_id, COUNT(*) as count')
            ->groupBy('dossier_pil_id')
            ->pluck('count', 'dossier_pil_id')
            ->toArray();
    }
}
