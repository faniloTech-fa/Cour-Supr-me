<?php

namespace App\Enums;

enum RoleUtilisateur: string
{
    case GREFFIER = 'Greffier';
    case GREFFIER_EN_CHEF = 'Greffier En Chef';
    case PPCS = 'PPCS';
    case RAPPORTEUR = 'Rapporteur';

    /**
     * Récupère toutes les valeurs des rôles disponibles.
     *
     * @return array<string>
     */
    public static function values(): array
    {
        return array_map(fn($case) => $case->value, self::cases());
    }

    /**
     * Récupère tous les rôles avec leurs labels.
     *
     * @return array<string, string>
     */
    public static function options(): array
    {
        return array_combine(
            array_map(fn($case) => $case->name, self::cases()),
            array_map(fn($case) => $case->value, self::cases())
        );
    }

    /**
     * Vérifie si un utilisateur avec ce rôle est administrateur.
     */
    public function isAdmin(): bool
    {
        return $this === self::GREFFIER_EN_CHEF;
    }

    /**
     * Récupère le label affiché du rôle.
     */
    public function label(): string
    {
        return match($this) {
            self::GREFFIER => 'Greffier',
            self::GREFFIER_EN_CHEF => 'Greffier En Chef',
            self::PPCS => 'PPCS',
            self::RAPPORTEUR => 'Rapporteur',
        };
    }
}
