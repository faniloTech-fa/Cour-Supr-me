<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreAudiance extends FormRequest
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
     * Pour ajouter une Audience à un DossierPIL existant.
     */
    public function rules(): array
    {
        return [
            'date_audience' => 'nullable|date',
            'ref_audience' => 'nullable|string|max:255',
            'dispo_arret_audience' => 'nullable|string',
        ];
    }

    /**
     * Obtenir les messages de validation personnalisés.
     */
    public function messages(): array
    {
        return [
            'date_audience.date' => 'La date d\'audience doit être une date valide',
            'ref_audience.max' => 'La référence d\'audience ne doit pas dépasser 255 caractères',
        ];
    }
}
