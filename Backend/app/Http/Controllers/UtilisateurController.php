<?php

namespace App\Http\Controllers;

use App\Enums\RoleUtilisateur;
use App\Models\Utilisateur;
use App\Services\UtilisateurService;
use App\Traits\CacheableTrait;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Tymon\JwtAuth\Facades\JwtAuth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

class UtilisateurController extends Controller
{
    use CacheableTrait;

    protected UtilisateurService $utilisateurService;

    /**
     * Initialiser le service UtilisateurService par injection de dépendance.
     */
    public function __construct(UtilisateurService $utilisateurService)
    {
        $this->utilisateurService = $utilisateurService;
    }

    /**
     * Vérifier si l'utilisateur authentifié est administrateur.
     */
    private function checkAdminAccess(): ?JsonResponse
    {
        $user = auth('api')->user();

        if (!$user || !$user->est_admin) {
            return response()->json([
                'message' => 'Accès refusé',
                'error' => 'Seuls les administrateurs peuvent effectuer cette action',
            ], 403);
        }

        return null;
    }

    /**
     * Récupérer tous les utilisateurs avec pagination (AVEC CACHE REDIS).
     */
    public function index(Request $request): JsonResponse
    {
        // Vérifier l'accès administrateur
        $adminCheck = $this->checkAdminAccess();
        if ($adminCheck !== null) {
            return $adminCheck;
        }

        try {
            $perPage = $request->get('per_page', 15);

            // Clé de cache avec pagination
            $cacheKey = $this->getCacheKey('utilisateurs', null, ['per_page' => $perPage]);

            // Mémoriser avec TTL de 10 minutes
            $result = $this->remember($cacheKey, $this->getTTL('list'), function () use ($perPage) {
                $utilisateurs = $this->utilisateurService->getAllUtilisateurs($perPage);
                return [
                    'items' => $utilisateurs->items(),
                    'total' => $utilisateurs->total(),
                    'per_page' => $utilisateurs->perPage(),
                    'current_page' => $utilisateurs->currentPage(),
                    'last_page' => $utilisateurs->lastPage(),
                ];
            });

            return response()->json([
                'message' => 'Utilisateurs récupérés avec succès',
                'data' => $result['items'],
                'pagination' => [
                    'total' => $result['total'],
                    'per_page' => $result['per_page'],
                    'current_page' => $result['current_page'],
                    'last_page' => $result['last_page'],
                ],
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la récupération des utilisateurs',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Créer un nouvel utilisateur.
     */
    public function store(Request $request): JsonResponse
    {
        // Vérifier l'accès administrateur
        $adminCheck = $this->checkAdminAccess();
        if ($adminCheck !== null) {
            return $adminCheck;
        }

        try {
            $validator = Validator::make($request->all(), [
                'nom' => 'required|string|unique:utilisateurs|max:255',
                'email' => 'required|email|unique:utilisateurs|max:255',
                'role' => 'required|string|in:' . implode(',', RoleUtilisateur::values()),
                'password' => 'required|string|min:8|confirmed',
                'url_photo_profile' => 'nullable|string',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'message' => 'Validation échouée',
                    'errors' => $validator->errors(),
                ], 422);
            }

            $utilisateur = $this->utilisateurService->createUtilisateur($request->all());

            // Invalider le cache des utilisateurs après création
            $this->forgetResourceCache('utilisateurs');

            return response()->json([
                'message' => 'Utilisateur créé avec succès',
                'data' => $utilisateur,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la création de l\'utilisateur',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Récupérer les détails d'un utilisateur (AVEC CACHE REDIS).
     */
    public function show($id): JsonResponse
    {
        try {
            // Clé de cache spécifique à l'utilisateur
            $cacheKey = $this->getCacheKey('utilisateur', $id);

            // Mémoriser avec TTL de 30 minutes
            $utilisateur = $this->remember($cacheKey, $this->getTTL('detail'), function () use ($id) {
                return $this->utilisateurService->getUtilisateurById($id);
            });

            if (!$utilisateur) {
                return response()->json([
                    'message' => 'Utilisateur non trouvé',
                ], 404);
            }

            return response()->json([
                'message' => 'Utilisateur récupéré avec succès',
                'data' => $utilisateur,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la récupération de l\'utilisateur',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Mettre à jour un utilisateur.
     */
    public function update(Request $request, $id): JsonResponse
    {
        // Vérifier l'accès administrateur
        $adminCheck = $this->checkAdminAccess();
        if ($adminCheck !== null) {
            return $adminCheck;
        }

        try {
            $utilisateur = $this->utilisateurService->getUtilisateurById($id);

            if (!$utilisateur) {
                return response()->json([
                    'message' => 'Utilisateur non trouvé',
                ], 404);
            }

            $validator = Validator::make($request->all(), [
                'nom' => 'sometimes|string|unique:utilisateurs,nom,' . $id . '|max:255',
                'role' => 'sometimes|string|in:' . implode(',', RoleUtilisateur::values()),
                'password' => 'sometimes|string|min:8|confirmed',
                'url_photo_profile' => 'nullable|string',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'message' => 'Validation échouée',
                    'errors' => $validator->errors(),
                ], 422);
            }

            $updated = $this->utilisateurService->updateUtilisateur($id, $request->all());

            // Invalider les caches pertinents après mise à jour
            $this->forgetCache($this->getCacheKey('utilisateur', $id));
            $this->forgetResourceCache('utilisateurs');

            return response()->json([
                'message' => 'Utilisateur mis à jour avec succès',
                'data' => $updated,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la mise à jour de l\'utilisateur',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Supprimer un utilisateur.
     */
    public function destroy($id): JsonResponse
    {
        // Vérifier l'accès administrateur
        $adminCheck = $this->checkAdminAccess();
        if ($adminCheck !== null) {
            return $adminCheck;
        }

        try {
            $utilisateur = $this->utilisateurService->getUtilisateurById($id);

            if (!$utilisateur) {
                return response()->json([
                    'message' => 'Utilisateur non trouvé',
                ], 404);
            }

            $deleted = $this->utilisateurService->deleteUtilisateur($id);

            if ($deleted) {
                // Invalider les caches pertinents après suppression
                $this->forgetCache($this->getCacheKey('utilisateur', $id));
                $this->forgetResourceCache('utilisateurs');

                return response()->json([
                    'message' => 'Utilisateur supprimé avec succès',
                ], 200);
            }

            return response()->json([
                'message' => 'Erreur lors de la suppression de l\'utilisateur',
            ], 500);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la suppression de l\'utilisateur',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Authentification : Login avec nom OU email et mot de passe, retourner un JWT.
     */
    public function login(Request $request): JsonResponse
    {
        try {
            $validator = Validator::make($request->all(), [
                'nom' => 'required|string',
                'password' => 'required|string|min:8',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'message' => 'Validation échouée',
                    'errors' => $validator->errors(),
                ], 422);
            }

            // Chercher l'utilisateur par nom OU par email
            $nomOrEmail = $request->input('nom');
            $utilisateur = Utilisateur::where('nom', $nomOrEmail)
                ->orWhere('email', $nomOrEmail)
                ->first();

            // Vérifier les credentials
            if (!$utilisateur || !Hash::check($request->input('password'), $utilisateur->password)) {
                return response()->json([
                    'message' => 'Identifiants invalides',
                ], 401);
            }

            // Générer le token avec auth
            $token = auth('api')->login($utilisateur);

            if (!$token) {
                return response()->json([
                    'message' => 'Erreur lors de la génération du token',
                ], 401);
            }

            $utilisateur = auth('api')->user();

            return response()->json([
                'message' => 'Connexion réussie',
                'access_token' => $token,
                'token_type' => 'Bearer',
                'expires_in' => auth('api')->factory()->getTTL() * 60,
                'user' => [
                    'id' => $utilisateur->id,
                    'nom' => $utilisateur->nom,
                    'role' => $utilisateur->role->value,
                    'est_admin' => $utilisateur->est_admin,
                ],
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la connexion',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Mettre à jour le profil de l'utilisateur connecté
     * NOTE: L'email est maintenant modifiable par l'utilisateur
     */
    public function updateMe(Request $request): JsonResponse
    {
        try {
            \Log::info("👤 [updateMe] Début de la mise à jour du profil");

            $user = auth('api')->user();
            if (!$user) {
                \Log::warning("⚠️ [updateMe] Utilisateur non authentifié");
                return response()->json(['error' => 'Utilisateur non authentifié'], 401);
            }

            \Log::info("✅ [updateMe] User trouvé: {$user->id} ({$user->nom})");
            \Log::info("📝 [updateMe] Clés reçues:", array_keys($request->all()));

            $validator = Validator::make($request->all(), [
                'nom' => 'nullable|string|max:191|unique:utilisateurs,nom,' . $user->id,
                'email' => 'nullable|string|email|max:191|unique:utilisateurs,email,' . $user->id,
                'url_photo_profile' => 'nullable|string',
            ]);

            if ($validator->fails()) {
                \Log::warning("❌ [updateMe] Validation échouée:");
                \Log::warning("   Erreurs:", $validator->errors()->toArray());
                return response()->json(['error' => 'Données invalides', 'details' => $validator->errors()], 422);
            }

            \Log::info("✅ [updateMe] Validations OK");

            // Accepter nom, email et url_photo_profile
            $data = $request->only(['nom', 'email', 'url_photo_profile']);
            \Log::info("📤 [updateMe] Données à mettre à jour:", $data);

            $updated = $this->utilisateurService->updateUtilisateur($user->id, $data);

            // Invalider le cache de ce profil après la mise à jour
            \Cache::forget("user_profile_{$user->id}");

            \Log::info("✅ [updateMe] Profil mis à jour avec succès");
            \Log::info("📧 [updateMe] Email mis à jour:", ["email" => $updated->email]);

            return response()->json([
                'message' => 'Profil mis à jour',
                'data' => [
                    'id' => $updated->id,
                    'nom' => $updated->nom,
                    'email' => $updated->email,
                    'role' => $updated->role->value,
                    'est_admin' => $updated->est_admin,
                    'url_photo_profile' => $updated->url_photo_profile,
                ],
            ], 200);
        } catch (\Exception $e) {
            \Log::error("❌ [updateMe] ERREUR:", [
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
            ]);
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Changer le mot de passe pour l'utilisateur connecté
     */
    public function changePassword(Request $request): JsonResponse
    {
        try {
            \Log::info("🔐 [changePassword] Début du changement de mot de passe");

            $user = auth('api')->user();
            if (!$user) {
                \Log::warning("⚠️ [changePassword] Utilisateur non authentifié");
                return response()->json(['error' => 'Utilisateur non authentifié'], 401);
            }

            \Log::info("✅ [changePassword] User trouvé: {$user->id}");
            \Log::info("📝 [changePassword] Clés reçues:", array_keys($request->all()));

            // IMPORTANT: La règle 'confirmed' cherche new_password_confirmation (pas password_confirmation)
            $validator = Validator::make($request->all(), [
                'current_password' => 'required|string|min:1',
                'new_password' => 'required|string|min:8|confirmed',  // ← Cherche new_password_confirmation
                'new_password_confirmation' => 'required|string|min:8',
            ]);

            if ($validator->fails()) {
                \Log::warning("❌ [changePassword] Validation échouée:");
                \Log::warning("   Erreurs:", $validator->errors()->toArray());
                return response()->json([
                    'error' => 'Données invalides',
                    'details' => $validator->errors(),
                    'message' => 'Veuillez vérifier vos données: mot de passe actuel et nouveau mot de passe (avec confirmation)'
                ], 422);
            }

            \Log::info("✅ [changePassword] Validations OK");

            $current = $request->input('current_password');
            $new = $request->input('new_password');

            if (!Hash::check($current, $user->password)) {
                \Log::warning("🔒 [changePassword] Mot de passe actuel incorrect pour user {$user->id}");
                return response()->json(['error' => 'Mot de passe actuel incorrect'], 403);
            }

            \Log::info("✅ [changePassword] Mot de passe actuel vérifié");

            $this->utilisateurService->updateUtilisateur($user->id, ['password' => $new]);

            \Log::info("✅ [changePassword] Mot de passe mis à jour avec succès");
            return response()->json(['message' => 'Mot de passe mis à jour'], 200);
        } catch (\Exception $e) {
            \Log::error("❌ [changePassword] ERREUR:", [
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString(),
            ]);
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Upload profile photo for authenticated user
     * Photos sont stockées dans storage/app/public/profiles/{userId}/
     * Accessibles via /storage/profiles/{userId}/filename.ext
     */
    public function uploadProfilePhoto(Request $request): JsonResponse
    {
        try {
            \Log::info("📸 [uploadProfilePhoto] Début de l'upload");

            $user = auth('api')->user();
            if (!$user) {
                \Log::warning("⚠️ [uploadProfilePhoto] Utilisateur non authentifié");
                return response()->json(['error' => 'Utilisateur non authentifié'], 401);
            }

            if (!$request->hasFile('photo')) {
                \Log::warning("❌ [uploadProfilePhoto] Aucun fichier photo");
                return response()->json(['error' => 'Aucun fichier envoyé'], 400);
            }

            $file = $request->file('photo');
            if (!$file->isValid()) {
                \Log::warning("❌ [uploadProfilePhoto] Fichier invalide");
                return response()->json(['error' => 'Fichier invalide'], 400);
            }

            // Créer un dossier unique pour l'utilisateur
            $userFolder = "profiles/{$user->id}";

            // Générer un nom de fichier unique
            $filename = 'profile_' . time() . '.' . $file->getClientOriginalExtension();

            // Stocker dans storage/app/public/profiles/{userId}/
            $path = $file->storeAs($userFolder, $filename, 'public');

            // URL accessible: /storage/profiles/{userId}/profile_timestamp.ext
            $url = '/storage/' . $path;

            \Log::info("✅ [uploadProfilePhoto] Fichier stocké: {$path}");
            \Log::info("🔗 [uploadProfilePhoto] URL accessible: {$url}");

            // Mettre à jour la base de données
            $this->utilisateurService->updateUtilisateur($user->id, ['url_photo_profile' => $url]);

            // Invalider le cache de ce profil après l'upload
            \Cache::forget("user_profile_{$user->id}");

            \Log::info("✅ [uploadProfilePhoto] Upload réussi pour user {$user->id}");

            return response()->json([
                'message' => 'Photo uploadée avec succès',
                'url' => $url,
                'data' => [
                    'id' => $user->id,
                    'url_photo_profile' => $url
                ]
            ], 200);
        } catch (\Exception $e) {
            \Log::error("❌ [uploadProfilePhoto] ERREUR:", [
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
            ]);
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Récupérer l'utilisateur actuellement authentifié (avec cache Redis).
     * Cache expire après 1 heure ou au changement de données
     */
    public function me(): JsonResponse
    {
        try {
            $utilisateur = auth('api')->user();

            if (!$utilisateur) {
                return response()->json([
                    'message' => 'Utilisateur non authentifié',
                ], 401);
            }

            // Clé de cache unique pour cet utilisateur
            $cacheKey = "user_profile_{$utilisateur->id}";
            $ttl = 3600; // 1 heure

            // Essayer de récupérer du cache Redis
            $userData = \Cache::remember($cacheKey, $ttl, function () use ($utilisateur) {
                return [
                    'id' => $utilisateur->id,
                    'nom' => $utilisateur->nom,
                    'email' => $utilisateur->email,
                    'role' => $utilisateur->role->value,
                    'est_admin' => $utilisateur->est_admin,
                    'url_photo_profile' => $utilisateur->url_photo_profile,
                    'created_at' => $utilisateur->created_at,
                ];
            });

            return response()->json([
                'message' => 'Profil utilisateur récupéré',
                'data' => $userData,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la récupération du profil',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Renouveler le token JWT.
     */
    public function refresh(): JsonResponse
    {
        try {
            $token = auth('api')->refresh();

            return response()->json([
                'message' => 'Token renouvelé avec succès',
                'access_token' => $token,
                'token_type' => 'Bearer',
                'expires_in' => auth('api')->factory()->getTTL() * 60,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors du renouvellement du token',
                'error' => $e->getMessage(),
            ], 401);
        }
    }

    /**
     * Déconnexion : Invalider le token JWT.
     */
    public function logout(): JsonResponse
    {
        try {
            auth('api')->logout();

            return response()->json([
                'message' => 'Déconnexion réussie',
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la déconnexion',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Récupérer les utilisateurs par rôle (AVEC CACHE REDIS).
     */
    public function getByRole(Request $request): JsonResponse
    {
        // Vérifier l'accès administrateur
        $adminCheck = $this->checkAdminAccess();
        if ($adminCheck !== null) {
            return $adminCheck;
        }

        try {
            $validator = Validator::make($request->all(), [
                'role' => 'required|string|in:' . implode(',', RoleUtilisateur::values()),
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'message' => 'Validation échouée',
                    'errors' => $validator->errors(),
                ], 422);
            }

            $perPage = $request->get('per_page', 15);
            $role = $request->role;

            // Clé de cache avec rôle et pagination
            $cacheKey = $this->getCacheKey('utilisateurs_by_role', $role, ['per_page' => $perPage]);

            // Mémoriser avec TTL de 10 minutes
            $result = $this->remember($cacheKey, $this->getTTL('list'), function () use ($role, $perPage) {
                $utilisateurs = $this->utilisateurService->getUtilisateurByRole($role, $perPage);
                return [
                    'items' => $utilisateurs->items(),
                    'total' => $utilisateurs->total(),
                    'per_page' => $utilisateurs->perPage(),
                    'current_page' => $utilisateurs->currentPage(),
                    'last_page' => $utilisateurs->lastPage(),
                ];
            });

            return response()->json([
                'message' => 'Utilisateurs filtrés par rôle',
                'data' => $result['items'],
                'pagination' => [
                    'total' => $result['total'],
                    'per_page' => $result['per_page'],
                    'current_page' => $result['current_page'],
                    'last_page' => $result['last_page'],
                ],
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors du filtrage',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Récupérer les administrateurs (AVEC CACHE REDIS).
     */
    public function getAdmins(Request $request): JsonResponse
    {
        // Vérifier l'accès administrateur
        $adminCheck = $this->checkAdminAccess();
        if ($adminCheck !== null) {
            return $adminCheck;
        }

        try {
            $perPage = $request->get('per_page', 15);

            // Clé de cache pour les administrateurs
            $cacheKey = $this->getCacheKey('utilisateurs_admins', null, ['per_page' => $perPage]);

            // Mémoriser avec TTL de 10 minutes
            $result = $this->remember($cacheKey, $this->getTTL('list'), function () use ($perPage) {
                $admins = $this->utilisateurService->getAdmins($perPage);
                return [
                    'items' => $admins->items(),
                    'total' => $admins->total(),
                    'per_page' => $admins->perPage(),
                    'current_page' => $admins->currentPage(),
                    'last_page' => $admins->lastPage(),
                ];
            });

            return response()->json([
                'message' => 'Administrateurs récupérés',
                'data' => $result['items'],
                'pagination' => [
                    'total' => $result['total'],
                    'per_page' => $result['per_page'],
                    'current_page' => $result['current_page'],
                    'last_page' => $result['last_page'],
                ],
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la récupération des administrateurs',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Promouvoir un utilisateur en administrateur (avec invalidation du cache).
     */
    public function promoteToAdmin($id): JsonResponse
    {
        // Vérifier l'accès administrateur
        $adminCheck = $this->checkAdminAccess();
        if ($adminCheck !== null) {
            return $adminCheck;
        }

        try {
            $utilisateur = $this->utilisateurService->getUtilisateurById($id);

            if (!$utilisateur) {
                return response()->json([
                    'message' => 'Utilisateur non trouvé',
                ], 404);
            }

            $promoted = $this->utilisateurService->promoteToAdmin($id);

            // Invalider les caches pertinents
            $this->forgetCache($this->getCacheKey('utilisateur', $id));
            $this->forgetResourceCache('utilisateurs');
            $this->forgetResourceCache('utilisateurs_admins');

            return response()->json([
                'message' => 'Utilisateur promu administrateur',
                'data' => $promoted,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la promotion',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Retirer les droits d'administrateur (avec invalidation du cache).
     */
    public function removeAdminRights($id): JsonResponse
    {
        // Vérifier l'accès administrateur
        $adminCheck = $this->checkAdminAccess();
        if ($adminCheck !== null) {
            return $adminCheck;
        }

        try {
            $utilisateur = $this->utilisateurService->getUtilisateurById($id);

            if (!$utilisateur) {
                return response()->json([
                    'message' => 'Utilisateur non trouvé',
                ], 404);
            }

            $removed = $this->utilisateurService->removeAdminRights($id);

            // Invalider les caches pertinents
            $this->forgetCache($this->getCacheKey('utilisateur', $id));
            $this->forgetResourceCache('utilisateurs');
            $this->forgetResourceCache('utilisateurs_admins');

            return response()->json([
                'message' => 'Droits d\'administrateur retirés',
                'data' => $removed,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors du retrait des droits',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Chercher des utilisateurs (AVEC CACHE REDIS).
     */
    public function search(Request $request): JsonResponse
    {
        // Vérifier l'accès administrateur
        $adminCheck = $this->checkAdminAccess();
        if ($adminCheck !== null) {
            return $adminCheck;
        }

        try {
            $query = $request->get('query', '');
            $perPage = $request->get('per_page', 15);

            if (strlen($query) < 2) {
                return response()->json([
                    'message' => 'La requête doit contenir au moins 2 caractères',
                ], 422);
            }

            // Clé de cache avec requête de recherche
            $cacheKey = $this->getCacheKey('utilisateurs_search', null, ['query' => $query, 'per_page' => $perPage]);

            // Mémoriser avec TTL de 5 minutes (les résultats de recherche changent plus souvent)
            $result = $this->remember($cacheKey, $this->getTTL('search'), function () use ($query, $perPage) {
                $utilisateurs = $this->utilisateurService->search($query, $perPage);
                return [
                    'items' => $utilisateurs->items(),
                    'total' => $utilisateurs->total(),
                    'per_page' => $utilisateurs->perPage(),
                    'current_page' => $utilisateurs->currentPage(),
                    'last_page' => $utilisateurs->lastPage(),
                ];
            });

            return response()->json([
                'message' => 'Résultats de la recherche',
                'data' => $result['items'],
                'pagination' => [
                    'total' => $result['total'],
                    'per_page' => $result['per_page'],
                    'current_page' => $result['current_page'],
                    'last_page' => $result['last_page'],
                ],
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la recherche',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
