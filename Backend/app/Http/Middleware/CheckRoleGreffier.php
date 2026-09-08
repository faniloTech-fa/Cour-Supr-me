<?php

namespace App\Http\Middleware;

use App\Enums\RoleUtilisateur;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckRoleGreffier
{
    /**
     * Middleware pour vérifier que l'utilisateur a le rôle "Greffier"
     * S'applique à tous les endpoints Notification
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

        // Vérifier que l'utilisateur a le rôle "Greffier" ou "Greffier En Chef" (chef = admin)
        // Note: $user->role est une Enum RoleUtilisateur, pas une chaîne
        if ($user->role !== RoleUtilisateur::GREFFIER && $user->role !== RoleUtilisateur::GREFFIER_EN_CHEF) {
            return response()->json([
                'message' => 'Accès refusé - Rôle Greffier requis',
                'error' => 'Unauthorized',
                'user_role' => $user->role->value,
                'required_role' => 'Greffier ou Greffier En Chef'
            ], 403);
        }

        return $next($request);
    }
}
