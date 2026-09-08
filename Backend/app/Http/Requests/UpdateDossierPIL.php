<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateDossierPIL extends FormRequest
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
     */
    public function rules(): array
    {
        $id = $this->route('id');

        return [
            'numero_dossier_pil' => 'sometimes|string|unique:dossiers_pil,numero_dossier_pil,' . $id,
            'demandeur' => 'sometimes|string|max:255',
            'nom_defendeurs' => 'sometimes|string|max:255',
            'domicile_defendeurs' => 'sometimes|string|max:255',
            'decision_attaquee' => 'sometimes|string|max:255',
            'juridiction_provenance' => 'sometimes|string|max:255',
            'observation' => 'sometimes|nullable|string',
            'url_fichiers_pil' => 'sometimes|nullable|file|mimes:pdf,doc,docx,txt,xlsx,xls,jpg,jpeg,png|max:10240',
            'est_enroller' => 'sometimes|boolean',
            // Champs spécifiques pour RequettePourvoi
            'date_depot_pourvoi' => 'sometimes|nullable|date',
            'ref_notification_pourvoi' => 'sometimes|nullable|string',
            // Champs spécifiques pour MemoireAmpliatif
            'date_depot_ampliatif' => 'sometimes|nullable|date',
            'numero_depot_ampliatif' => 'sometimes|nullable|string',
            'ref_notification_ampliatif' => 'sometimes|nullable|string',
            // Champs spécifiques pour MemoireDefense
            'expediteur' => 'sometimes|nullable|string',
            'date_depot_defense' => 'sometimes|nullable|date',
            'numero_defense' => 'sometimes|nullable|string',
            // Champs spécifiques pour Rapport
            'date_designation_rapporteur' => 'sometimes|nullable|date',
            'nom_rapporteur' => 'sometimes|nullable|string',
            'date_depot_rapporteur' => 'sometimes|nullable|date',
            'numero_depot_rapporteur' => 'sometimes|nullable|string',
            'url_fichier_rapport' => 'sometimes|nullable|string|url',
            'est_envoye_au_rapporteur' => 'sometimes|boolean',
            // Champs spécifiques pour DossierConnexe
            'est_connexe' => 'sometimes|boolean',
            'numero_dossier_connexe' => 'sometimes|nullable|string',
            'ref_connexe' => 'sometimes|nullable|string',
            'dispo_arret_connexe' => 'sometimes|nullable|string',
            'ref_rappel_connexe' => 'sometimes|nullable|string',
            // Champs spécifiques pour Audiance
            'date_audience' => 'sometimes|nullable|date',
            'ref_audience' => 'sometimes|nullable|string',
            'dispo_arret_audience' => 'sometimes|nullable|string',
        ];
    }

    /**
     * Obtenir les messages d'erreur personnalisés.
     */
    public function messages(): array
    {
        return [
            'numero_dossier_pil.unique' => 'Ce numéro de dossier PIL existe déjà',
            'demandeur.string' => 'Le demandeur doit être un texte',
            'nom_defendeurs.string' => 'Le nom des défendeurs doit être un texte',
            'domicile_defendeurs.string' => 'Le domicile des défendeurs doit être un texte',
            'url_fichiers_pil.url' => 'L\'URL des fichiers PIL doit être une URL valide',
            'url_fichier_rapport.url' => 'L\'URL du fichier rapport doit être une URL valide',
        ];
    }
}
