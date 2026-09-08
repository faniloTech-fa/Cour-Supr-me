<?php

namespace App\Http\Middleware;

use App\Enums\RoleUtilisateur;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckRolePPCS
{
    /**
     * Middleware pour vérifier que l'utilisateur a le rôle "PPCS"
     * S'applique à tous les endpoints Rapporteur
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

        // Vérifier que l'utilisateur a le rôle "PPCS"
        // Note: $user->role est une Enum RoleUtilisateur, pas une chaîne
        if ($user->role !== RoleUtilisateur::PPCS) {
            return response()->json([
                'message' => 'Accès refusé - Rôle PPCS requis',
                'error' => 'Unauthorized',
                'user_role' => $user->role->value,
                'required_role' => 'PPCS'
            ], 403);
        }

        return $next($request);
    }
}
