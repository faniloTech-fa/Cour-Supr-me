<?php

namespace App\Services;

use App\Enums\RoleUtilisateur;
use App\Models\Utilisateur;
use Illuminate\Contracts\Pagination\Paginator;
use Illuminate\Support\Facades\Hash;
use Tymon\JwtAuth\Facades\JwtAuth;

class UtilisateurService
{
    /**
     * Récupérer tous les utilisateurs avec pagination
     */
    public function getAllUtilisateurs(int $perPage = 15): Paginator
    {
        return Utilisateur::with('dossiersEnregistres')
            ->paginate($perPage);
    }

    /**
     * Créer un nouvel utilisateur
     */
    public function createUtilisateur(array $data): Utilisateur
    {
        // Hash du mot de passe
        if (isset($data['password'])) {
            $data['password'] = Hash::make($data['password']);
        }

        // Vérifier et convertir le rôle en Enum
        if (isset($data['role'])) {
            $data['role'] = RoleUtilisateur::from($data['role']);
        }

        // Par défaut, est_admin est déterminé par le rôle
        if (!isset($data['est_admin'])) {
            $data['est_admin'] = isset($data['role']) && $data['role']->isAdmin();
        }

        return Utilisateur::create($data);
    }

    /**
     * Récupérer un utilisateur par ID
     */
    public function getUtilisateurById(int $id): ?Utilisateur
    {
        return Utilisateur::with('dossiersEnregistres')
            ->find($id);
    }

    /**
     * Mettre à jour un utilisateur
     */
    public function updateUtilisateur(int $id, array $data): Utilisateur
    {
        $utilisateur = Utilisateur::findOrFail($id);

        // Hash du mot de passe si présent
        if (isset($data['password'])) {
            $data['password'] = Hash::make($data['password']);
        }

        // Convertir le rôle en Enum si présent
        if (isset($data['role'])) {
            $data['role'] = RoleUtilisateur::from($data['role']);
        }

        $utilisateur->update($data);

        return $utilisateur;
    }

    /**
     * Supprimer un utilisateur
     */
    public function deleteUtilisateur(int $id): bool
    {
        $utilisateur = Utilisateur::find($id);

        if (!$utilisateur) {
            return false;
        }

        return $utilisateur->delete();
    }

    /**
     * Authentifier un utilisateur et retourner un token JWT
     */
    public function authenticate(string $nom, string $password): ?string
    {
        $utilisateur = Utilisateur::where('nom', $nom)->first();

        if (!$utilisateur || !Hash::check($password, $utilisateur->password)) {
            return null;
        }

        return JwtAuth::fromUser($utilisateur);
    }

    /**
     * Récupérer un utilisateur par son nom
     */
    public function getUtilisateurByNom(string $nom): ?Utilisateur
    {
        return Utilisateur::where('nom', $nom)->first();
    }

    /**
     * Récupérer les utilisateurs par rôle
     */
    public function getUtilisateurByRole(string $role, int $perPage = 15): Paginator
    {
        $roleEnum = RoleUtilisateur::from($role);

        return Utilisateur::where('role', $roleEnum->value)
            ->with('dossiersEnregistres')
            ->paginate($perPage);
    }

    /**
     * Récupérer tous les Greffiers
     */
    public function getGreffiers(int $perPage = 15): Paginator
    {
        return Utilisateur::where('role', RoleUtilisateur::GREFFIER->value)
            ->with('dossiersEnregistres')
            ->paginate($perPage);
    }

    /**
     * Récupérer tous les Greffiers En Chef
     */
    public function getGreffierEnChef(int $perPage = 15): Paginator
    {
        return Utilisateur::where('role', RoleUtilisateur::GREFFIER_EN_CHEF->value)
            ->with('dossiersEnregistres')
            ->paginate($perPage);
    }

    /**
     * Récupérer tous les PPCS
     */
    public function getPPCS(int $perPage = 15): Paginator
    {
        return Utilisateur::where('role', RoleUtilisateur::PPCS->value)
            ->with('dossiersEnregistres')
            ->paginate($perPage);
    }

    /**
     * Récupérer tous les Rapporteurs
     */
    public function getRapporteurs(int $perPage = 15): Paginator
    {
        return Utilisateur::where('role', RoleUtilisateur::RAPPORTEUR->value)
            ->with('dossiersEnregistres')
            ->paginate($perPage);
    }

    /**
     * Récupérer tous les administrateurs
     */
    public function getAdmins(int $perPage = 15): Paginator
    {
        return Utilisateur::where('est_admin', true)
            ->with('dossiersEnregistres')
            ->paginate($perPage);
    }

    /**
     * Récupérer les dossiers d'un utilisateur
     */
    public function getUtilisateurDossiers(int $userId, int $perPage = 15): Paginator
    {
        $utilisateur = Utilisateur::findOrFail($userId);

        return $utilisateur->dossiersEnregistres()
            ->paginate($perPage);
    }

    /**
     * Changer le rôle d'un utilisateur
     */
    public function changeRole(int $id, string $newRole): Utilisateur
    {
        $utilisateur = Utilisateur::findOrFail($id);

        try {
            $roleEnum = RoleUtilisateur::from($newRole);
            $utilisateur->update(['role' => $roleEnum]);

            return $utilisateur;
        } catch (\ValueError $e) {
            throw new \InvalidArgumentException("Rôle invalide: {$newRole}");
        }
    }

    /**
     * Promouvoir un utilisateur en administrateur
     */
    public function promoteToAdmin(int $id): Utilisateur
    {
        $utilisateur = Utilisateur::findOrFail($id);
        $utilisateur->update(['est_admin' => true]);

        return $utilisateur;
    }

    /**
     * Retirer les droits administrateur
     */
    public function removeAdminRights(int $id): Utilisateur
    {
        $utilisateur = Utilisateur::findOrFail($id);
        $utilisateur->update(['est_admin' => false]);

        return $utilisateur;
    }

    /**
     * Compter les utilisateurs par rôle
     */
    public function countByRole(): array
    {
        $counts = [];

        foreach (RoleUtilisateur::cases() as $role) {
            $counts[$role->value] = Utilisateur::where('role', $role->value)->count();
        }

        return $counts;
    }

    /**
     * Chercher des utilisateurs par nom
     */
    public function search(string $query, int $perPage = 15): Paginator
    {
        return Utilisateur::where('nom', 'ilike', "%{$query}%")
            ->with('dossiersEnregistres')
            ->paginate($perPage);
    }

    /**
     * Vérifier si un utilisateur est administrateur
     */
    public function isAdmin(int $id): bool
    {
        $utilisateur = Utilisateur::find($id);

        return $utilisateur ? $utilisateur->isAdmin() : false;
    }

    /**
     * Vérifier si un utilisateur a un rôle spécifique
     */
    public function hasRole(int $id, RoleUtilisateur $role): bool
    {
        $utilisateur = Utilisateur::find($id);

        return $utilisateur ? $utilisateur->hasRole($role) : false;
    }

    /**
     * Compter le nombre total d'utilisateurs
     */
    public function countTotal(): int
    {
        return Utilisateur::count();
    }

    /**
     * Récupérer le profil utilisateur
     */
    public function getProfile(int $id): ?array
    {
        $utilisateur = Utilisateur::find($id);

        if (!$utilisateur) {
            return null;
        }

        return [
            'id' => $utilisateur->id,
            'nom' => $utilisateur->nom,
            'role' => $utilisateur->role->value,
            'est_admin' => $utilisateur->est_admin,
            'url_photo_profile' => $utilisateur->url_photo_profile,
            'created_at' => $utilisateur->created_at,
            'updated_at' => $utilisateur->updated_at,
        ];
    }
}
