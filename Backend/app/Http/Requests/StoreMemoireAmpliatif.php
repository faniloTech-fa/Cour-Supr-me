<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreMemoireAmpliatif extends FormRequest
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
     * Pour ajouter un Mémoire Ampliatif à un DossierPIL existant.
     */
    public function rules(): array
    {
        $numeroRule = 'required|string|max:255|unique:memoires_ampliatifs,numero_depot_ampliatif';

        // Si le flag skip_unique_validation_numero est présent, ignorer la validation unique
        // (utile lors de modifications où on ne change pas le numéro)
        if ($this->input('skip_unique_validation_numero')) {
            $numeroRule = 'required|string|max:255';
            \Log::info("✅ Skip unique validation for numero_depot_ampliatif");
        }

        return [
            'date_depot_ampliatif' => 'required|date',
            'numero_depot_ampliatif' => $numeroRule,
            'ref_notification_ampliatif' => 'nullable|string|max:255',
        ];
    }

    /**
     * Obtenir les messages de validation personnalisés.
     */
    public function messages(): array
    {
        return [
            'date_depot_ampliatif.required' => 'La date de dépôt est obligatoire',
            'date_depot_ampliatif.date' => 'La date de dépôt doit être une date valide',
            'numero_depot_ampliatif.required' => 'Le numéro de dépôt ampliatif est obligatoire',
            'numero_depot_ampliatif.unique' => 'Ce numéro de dépôt ampliatif existe déjà',
            'numero_depot_ampliatif.max' => 'Le numéro de dépôt ne doit pas dépasser 255 caractères',
            'ref_notification_ampliatif.max' => 'La référence de notification ne doit pas dépasser 255 caractères',
        ];
    }
}
