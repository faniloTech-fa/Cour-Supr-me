<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreRequettePourvoi extends FormRequest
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
     * Pour ajouter une Requête de Pourvoi à un DossierPIL existant.
     */
    public function rules(): array
    {
        return [
            'date_depot_pourvoi' => 'nullable|date',
            'numero_notification_pourvoi' => 'nullable|string|regex:/^\d+$/',
            'ref_notification_pourvoi' => 'nullable|string|max:255', // Legacy support
        ];
    }

    /**
     * Obtenir les messages de validation personnalisés.
     */
    public function messages(): array
    {
        return [
            'date_depot_pourvoi.date' => 'La date de dépôt doit être une date valide',
            'numero_notification_pourvoi.regex' => 'Le numéro doit contenir seulement des chiffres (ex: 01, 02, 122)',
            'ref_notification_pourvoi.max' => 'La référence de notification ne doit pas dépasser 255 caractères',
        ];
    }
}
