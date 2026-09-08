<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreDossierPIL extends FormRequest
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
     * Pour créer un dossier PIL BASE (sans compléments).
     * Le numéro est généré automatiquement par le backend.
     * Les compléments sont ajoutés via des endpoints séparés.
     */
    public function rules(): array
    {
        return [
            'demandeur' => 'required|string|max:255',
            'nom_defendeurs' => 'required|string|max:255',
            'domicile_defendeurs' => 'required|string|max:255',
            'decision_attaquee' => 'required|string|max:255',
            'juridiction_provenance' => 'required|string|max:255',
            'observation' => 'nullable|string',
            'url_fichiers_pil' => 'nullable|file|mimes:pdf,doc,docx,xls,xlsx|max:10240',
            'est_enroller' => 'sometimes|boolean',
            'force_replace' => 'sometimes|boolean',
        ];
    }

    /**
     * Obtenir les messages de validation personnalisés.
     */
    public function messages(): array
    {
        return [
            'demandeur.required' => 'Le demandeur est requis',
            'nom_defendeurs.required' => 'Le nom des défendeurs est requis',
            'domicile_defendeurs.required' => 'Le domicile des défendeurs est requis',
            'decision_attaquee.required' => 'La décision attaquée est requise',
            'juridiction_provenance.required' => 'La juridiction de provenance est requise',
        ];
    }
}
