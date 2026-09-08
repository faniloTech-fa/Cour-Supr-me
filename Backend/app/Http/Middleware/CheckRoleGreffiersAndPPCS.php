<?php

namespace App\Http\Middleware;

use App\Enums\RoleUtilisateur;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckRoleGreffiersAndPPCS
{
    /**
     * Middleware pour vérifier que l'utilisateur a les rôles "Greffier", "Greffier En Chef" ou "PPCS"
     * S'applique à tous les endpoints Bordereau
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (!$user) {
            return response()->json([
                'message' => 'Authentification requise',
                'error' => 'Unauthenticated'
            ], 401);
        }

        // Vérifier que l'utilisateur a l'un des trois rôles
        // Note: $user->role est une Enum RoleUtilisateur, pas une chaîne
        $allowedRoles = [
            RoleUtilisateur::GREFFIER,
            RoleUtilisateur::GREFFIER_EN_CHEF,
            RoleUtilisateur::PPCS,
        ];

        if (!in_array($user->role, $allowedRoles)) {
            return response()->json([
                'message' => 'Accès refusé - Rôle Greffier, Greffier En Chef ou PPCS requis',
                'error' => 'Unauthorized',
                'user_role' => $user->role->value,
                'required_roles' => ['Greffier', 'Greffier En Chef', 'PPCS']
            ], 403);
        }

        return $next($request);
    }
}
