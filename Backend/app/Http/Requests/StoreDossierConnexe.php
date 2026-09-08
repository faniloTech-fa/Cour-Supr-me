<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreDossierConnexe extends FormRequest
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
     * Pour ajouter un Dossier Connexe à un DossierPIL existant.
     */
    public function rules(): array
    {
        return [
            'est_connexe' => 'sometimes|boolean',
            'numero_dossier_connexe' => 'nullable|string|max:255',
            'ref_connexe' => 'nullable|string|max:255',
            'dispo_arret_connexe' => 'nullable|string',
            'ref_rappel_connexe' => 'nullable|string|max:255',
        ];
    }

    /**
     * Obtenir les messages de validation personnalisés.
     */
    public function messages(): array
    {
        return [
            'numero_dossier_connexe.max' => 'Le numéro du dossier ne doit pas dépasser 255 caractères',
            'ref_connexe.max' => 'La référence ne doit pas dépasser 255 caractères',
            'ref_rappel_connexe.max' => 'La référence du rappel ne doit pas dépasser 255 caractères',
        ];
    }
}
