<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreMemoireDefense extends FormRequest
{
    /**
     * Déterminer si l'utilisateur est autorisé à faire cette requête.
     */
    public function authorize(): bool
    {
        return auth('api')->check();
    }

    /**
     * Obtenir les règles de validation qui s'appliquent à la requête.
     * Pour ajouter un Mémoire de Défense à un DossierPIL existant.
     */
    public function rules(): array
    {
        return [
            'expediteur' => 'nullable|string|max:255',
            'date_depot_defense' => 'nullable|date',
            'numero_defense' => 'nullable|string|max:255',
        ];
    }

    /**
     * Obtenir les messages de validation personnalisés.
     */
    public function messages(): array
    {
        return [
            'expediteur.max' => 'L\'expéditeur ne doit pas dépasser 255 caractères',
            'date_depot_defense.date' => 'La date de dépôt doit être une date valide',
            'numero_defense.max' => 'Le numéro de défense ne doit pas dépasser 255 caractères',
        ];
    }
}
