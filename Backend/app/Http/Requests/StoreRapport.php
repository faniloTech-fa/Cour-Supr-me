<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreRapport extends FormRequest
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
     * Pour ajouter un Rapport à un DossierPIL existant.
     */
    public function rules(): array
    {
        return [
            'date_designation_rapporteur' => 'nullable|date',
            'nom_rapporteur' => 'nullable|string|max:255',
            'date_depot_rapporteur' => 'nullable|date',
            'numero_depot_rapporteur' => 'nullable|string|max:255',
            'url_fichier_rapport' => 'nullable|file|mimes:pdf,doc,docx|max:10240',
            'est_envoye_au_rapporteur' => 'sometimes|boolean',
        ];
    }

    /**
     * Obtenir les messages de validation personnalisés.
     */
    public function messages(): array
    {
        return [
            'date_designation_rapporteur.date' => 'La date de désignation doit être une date valide',
            'nom_rapporteur.max' => 'Le nom du rapporteur ne doit pas dépasser 255 caractères',
            'date_depot_rapporteur.date' => 'La date de dépôt doit être une date valide',
            'numero_depot_rapporteur.max' => 'Le numéro de dépôt ne doit pas dépasser 255 caractères',
            'url_fichier_rapport.file' => 'Le fichier doit être un fichier valide',
            'url_fichier_rapport.mimes' => 'Le fichier doit être en PDF, DOC, DOCX',
            'url_fichier_rapport.max' => 'Le fichier ne doit pas dépasser 10 MB',
        ];
    }
}
