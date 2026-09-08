<?php

namespace App\Enums;

enum StatutNotification: string
{
    case EN_ATTENTE = 'en_attente';
    case ENVOYEE = 'envoyee';

    /**
     * Obtenir le libellé français du statut.
     */
    public function label(): string
    {
        return match ($this) {
            self::EN_ATTENTE => 'En attente',
            self::ENVOYEE => 'Envoyée',
        };
    }
}
