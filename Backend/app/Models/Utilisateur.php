<?php

namespace App\Models;

use App\Enums\RoleUtilisateur;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Tymon\JWTAuth\Contracts\JWTSubject;

class Utilisateur extends Authenticatable implements JWTSubject
{
    use HasFactory, Notifiable;

    /**
     * Le nom de la table associée au modèle.
     *
     * @var string
     */
    protected $table = 'utilisateurs';

    /**
     * Les attributs qui peuvent être assignés en masse.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'nom',
        'email',
        'role',
        'password',
        'est_admin',
        'url_photo_profile',
    ];

    /**
     * Les attributs qui doivent être mastqués pour la sérialisation.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Les attributs à ajouter lors de la sérialisation.
     *
     * @var array<int, string>
     */
    protected $appends = [
        'role_label',
    ];

    /**
     * Les attributs qui doivent être castés.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'est_admin' => 'boolean',
        'role' => RoleUtilisateur::class,
    ];

    /**
     * Récupérer les dossiers PILs enregistrés par cet utilisateur.
     */
    public function dossiersEnregistres()
    {
        return $this->hasMany(DossierPIL::class, 'user_id');
    }

    /**
     * Obtenir le label du rôle pour la sérialisation JSON.
     * Convertit l'énumération role en sa valeur string.
     */
    public function getRoleLabelAttribute(): string
    {
        return $this->role?->value ?? 'Inconnu';
    }

    /**
     * Implémentation de JwtSubject : Récupérer l'identifiant stocké dans le JWT.
     */
    public function getJWTIdentifier()
    {
        return $this->getKey();
    }

    /**
     * Implémentation de JwtSubject : Retourner un tableau clé/valeur contenant les claims à ajouter au JWT.
     */
    public function getJWTCustomClaims()
    {
        return [
            'role' => $this->role->value,
            'est_admin' => $this->est_admin,
        ];
    }

    /**
     * Vérifie si l'utilisateur a un rôle spécifique.
     */
    public function hasRole(RoleUtilisateur $role): bool
    {
        return $this->role === $role;
    }

    /**
     * Vérifie si l'utilisateur a un des rôles spécifiés.
     */
    public function hasAnyRole(RoleUtilisateur ...$roles): bool
    {
        foreach ($roles as $role) {
            if ($this->hasRole($role)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Vérifie si l'utilisateur est administrateur (Greffier En Chef).
     */
    public function isAdmin(): bool
    {
        return $this->est_admin || $this->role->isAdmin();
    }

    /**
     * Vérifie si l'utilisateur est un Greffier.
     */
    public function isGreffier(): bool
    {
        return $this->hasRole(RoleUtilisateur::GREFFIER);
    }

    /**
     * Vérifie si l'utilisateur est un Greffier En Chef.
     */
    public function isGreffierEnChef(): bool
    {
        return $this->hasRole(RoleUtilisateur::GREFFIER_EN_CHEF);
    }

    /**
     * Vérifie si l'utilisateur est PPCS.
     */
    public function isPPCS(): bool
    {
        return $this->hasRole(RoleUtilisateur::PPCS);
    }

    /**
     * Vérifie si l'utilisateur est un Rapporteur.
     */
    public function isRapporteur(): bool
    {
        return $this->hasRole(RoleUtilisateur::RAPPORTEUR);
    }
}
