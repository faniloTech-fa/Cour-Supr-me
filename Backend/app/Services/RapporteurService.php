<?php

namespace App\Services;

use App\Models\Rapporteur;
use Illuminate\Contracts\Pagination\Paginator;

class RapporteurService
{
    /**
     * Récupérer tous les rapporteurs avec pagination
     */
    public function getAllRapporteurs(int $perPage = 15): Paginator
    {
        return Rapporteur::with('bordereaux')
            ->paginate($perPage);
    }

    /**
     * Créer un nouveau rapporteur
     */
    public function createRapporteur(array $data): Rapporteur
    {
        return Rapporteur::create($data);
    }

    /**
     * Récupérer un rapporteur par ID
     */
    public function getRapporteurById(int $id): Rapporteur
    {
        return Rapporteur::with('bordereaux')
            ->findOrFail($id);
    }

    /**
     * Mettre à jour un rapporteur
     */
    public function updateRapporteur(int $id, array $data): Rapporteur
    {
        $rapporteur = Rapporteur::findOrFail($id);
        $rapporteur->update($data);

        return $rapporteur;
    }

    /**
     * Supprimer un rapporteur
     */
    public function deleteRapporteur(int $id): bool
    {
        $rapporteur = Rapporteur::findOrFail($id);
        return $rapporteur->delete();
    }

    /**
     * Récupérer les bordereaux assignés à un rapporteur
     */
    public function getRapporteurBordereaux(int $rapporteurId, int $perPage = 15): Paginator
    {
        $rapporteur = Rapporteur::findOrFail($rapporteurId);

        return $rapporteur->bordereaux()
            ->with(['dossierPIL', 'notification'])
            ->paginate($perPage);
    }

    /**
     * Compter les bordereaux assignés à chaque rapporteur
     */
    public function countBordereauByRapporteur(): array
    {
        return Rapporteur::selectRaw('rapporteurs.id, rapporteurs.nom_rapporteur, COUNT(bordereaux_envoi.id) as count')
            ->leftJoin('bordereaux_envoi', 'rapporteurs.id', '=', 'bordereaux_envoi.rapporteur_id')
            ->groupBy('rapporteurs.id', 'rapporteurs.nom_rapporteur')
            ->pluck('count', 'nom_rapporteur')
            ->toArray();
    }

    /**
     * Chercher des rapporteurs par nom
     */
    public function search(string $query, int $perPage = 15): Paginator
    {
        return Rapporteur::where('nom_rapporteur', 'ilike', "%{$query}%")
            ->orWhere('im_rapporteur', 'ilike', "%{$query}%")
            ->with('bordereaux')
            ->paginate($perPage);
    }

    /**
     * Récupérer les rapporteurs avec le plus de bordereaux
     */
    public function getTopRapporteurs(int $limit = 10): array
    {
        return Rapporteur::withCount('bordereaux')
            ->orderByDesc('bordereaux_count')
            ->limit($limit)
            ->get()
            ->toArray();
    }

    /**
     * Compter le total des rapporteurs
     */
    public function countTotal(): int
    {
        return Rapporteur::count();
    }
}
