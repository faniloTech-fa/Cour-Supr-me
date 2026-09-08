<?php

namespace App\Http\Requests;

use App\Enums\RoleUtilisateur;
use Illuminate\Foundation\Http\FormRequest;

class UpdateUtilisateurRequest extends FormRequest
{
    /**
     * Déterminer si l'utilisateur est autorisé à faire cette requête.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Récupérer les règles de validation qui s'appliquent à la requête.
     */
    public function rules(): array
    {
        $id = $this->route('utilisateur') ?? $this->route('id');

        return [
            'nom' => 'sometimes|string|max:255|unique:utilisateurs,nom,' . $id,
            'role' => 'sometimes|string|in:' . implode(',', RoleUtilisateur::values()),
            'password' => 'sometimes|string|min:8|confirmed',
            'url_photo_profile' => 'nullable|string|url',
        ];
    }

    /**
     * Personnaliser les messages de validation.
     */
    public function messages(): array
    {
        return [
            'nom.unique' => 'Ce nom d\'utilisateur est déjà pris',
            'role.in' => 'Le rôle sélectionné est invalide',
            'password.min' => 'Le mot de passe doit contenir au moins 8 caractères',
            'password.confirmed' => 'La confirmation du mot de passe ne correspond pas',
        ];
    }
}
