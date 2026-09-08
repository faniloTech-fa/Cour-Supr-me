<?php

namespace App\Http\Controllers;

use App\Enums\RoleUtilisateur;
use App\Http\Requests\StoreDossierPIL;
use App\Http\Requests\UpdateDossierPIL;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use App\Http\Requests\StoreRequettePourvoi;
use App\Http\Requests\StoreRapport;
use App\Http\Requests\StoreMemoireAmpliatif;
use App\Http\Requests\StoreMemoireDefense;
use App\Http\Requests\StoreDossierConnexe;
use App\Http\Requests\StoreAudiance;
use App\Services\DossierPILService;
use App\Services\RequettePourvoiService;
use App\Services\MemoireAmpliatifService;
use App\Services\MemoireDefenseService;
use App\Services\RapportService;
use App\Services\DossierConnexeService;
use App\Services\AudianceService;
use App\Models\DossierPIL;
use App\Traits\CacheableTrait;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DossierPILController extends Controller
{
    use CacheableTrait;

    protected DossierPILService $dossierService;
    protected RequettePourvoiService $requettePourvoiService;
    protected MemoireAmpliatifService $memoireAmpliatifService;
    protected MemoireDefenseService $memoireDefenseService;
    protected RapportService $rapportService;
    protected DossierConnexeService $dossierConnexeService;
    protected AudianceService $audianceService;

    public function __construct(
        DossierPILService $dossierService,
        RequettePourvoiService $requettePourvoiService,
        MemoireAmpliatifService $memoireAmpliatifService,
        MemoireDefenseService $memoireDefenseService,
        RapportService $rapportService,
        DossierConnexeService $dossierConnexeService,
        AudianceService $audianceService
    ) {
        $this->dossierService = $dossierService;
        $this->requettePourvoiService = $requettePourvoiService;
        $this->memoireAmpliatifService = $memoireAmpliatifService;
        $this->memoireDefenseService = $memoireDefenseService;
        $this->rapportService = $rapportService;
        $this->dossierConnexeService = $dossierConnexeService;
        $this->audianceService = $audianceService;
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
     * Vérifier si l'utilisateur a un rôle autorisé pour gérer les dossiers PIL
     * Rôles autorisés: Greffier, Greffier En Chef
     *
     * Note: $user->role est un objet enum RoleUtilisateur (castée via le modèle)
     */
    private function checkGreffiersAccess(): ?JsonResponse
    {
        $user = auth('api')->user();

        if (!$user) {
            return response()->json([
                'message' => 'Non authentifié',
                'error' => 'Vous devez être connecté',
            ], 401);
        }

        // Vérifier si le rôle est Greffier ou Greffier En Chef
        // Note: $user->role est un objet enum, on le compare avec des constantes d'enum
        if ($user->role !== RoleUtilisateur::GREFFIER && $user->role !== RoleUtilisateur::GREFFIER_EN_CHEF) {
            return response()->json([
                'message' => 'Accès refusé',
                'error' => 'Seuls les Greffiers peuvent effectuer cette action',
                'user_role' => $user->role->value,
            ], 403);
        }

        return null;
    }

    /**
     * Invalider le cache des dossiers PIL en incrémentant la version
     * Cette méthode doit être appelée après chaque modification (créer, modifier, supprimer)
     */
    private function invalidatePILCache(): void
    {
        try {
            $version = Cache::get('dossiers_pil_version', 0) + 1;
            Cache::put('dossiers_pil_version', $version, 86400 * 30);

            // Aussi essayer de supprimer directement les clés principales
            $this->forgetResourceCache('dossiers_pil');
            $this->forgetResourceCache('dossiers_pil_stats');
            $this->forgetResourceCache('dossiers_pil_enrolled');

            \Log::info("✅ PIL cache invalidated - version: {$version}");
        } catch (\Exception $e) {
            \Log::error("Error invalidating PIL cache", ['error' => $e->getMessage()]);
        }
    }

    /**
     * Récupérer tous les dossiers PIL avec pagination
     * GET /api/dossiers-pil
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = (int) $request->get('per_page', 15);
            $page = (int) $request->get('page', 1);
            $search = $request->get('search', ''); // Recherche optionnelle

            // Récupérer les filtres depuis la requête
            $filters = [];
            $filterFields = [
                'status',
                'created_at',
                'date_depot_pourvoi',
                'date_depot_ampliatif',
                'date_depot_defense',
                'date_depot_rapporteur',
                'date_audience',
            ];

            foreach ($filterFields as $field) {
                if ($request->has($field)) {
                    $filters[$field] = $request->get($field);
                }
            }

            // Récupérer la version du cache pour forcer un invalidation si nécessaire
            $cacheVersion = Cache::get('dossiers_pil_version', 0);

            // Vérifier si un filtre 'type' est demandé (par exemple 'pourvoi' pour dossiers avec requettePourvoi)
            $type = $request->get('type', ''); // 'pourvoi', 'without-pourvoi', 'ampliatif', 'defense', etc.

            // Créer une clé de cache unique avec tous les filtres ET la version ET la recherche ET le type
            $filterKey = json_encode($filters);
            $cacheKey = $this->getCacheKey('dossiers_pil', null, [
                'version' => $cacheVersion,
                'per_page' => $perPage,
                'page' => $page,
                'filters' => $filterKey,
                'search' => $search,
                'type' => $type  // ✅ AJOUTÉ: Le type doit être dans la clé de cache
            ]);

            // Si des filtres, une recherche, ou un type spécifique sont appliqués, ne pas utiliser le cache long (ou cache court)
            $ttl = (!empty($filters) || !empty($search) || !empty($type)) ? 300 : $this->getTTL('list');

            $result = $this->remember($cacheKey, $ttl, function () use ($perPage, $page, $filters, $search, $type) {
                // Priorité: recherche > filtres > type > tous les dossiers
                \Log::info("🔄 Exécution requête dossiers", [
                    'type' => $type,
                    'search' => $search,
                    'filters' => $filters,
                    'per_page' => $perPage,
                    'page' => $page
                ]);

                if (!empty($search)) {
                    // Si une recherche existe, l'utiliser
                    $dossiers = $this->dossierService->search($search, $perPage, $page);
                } elseif (!empty($filters)) {
                    // Sinon si des filtres existent, les utiliser
                    $dossiers = $this->dossierService->filterDossiers($perPage, $page, $filters);
                } elseif ($type === 'pourvoi') {
                    // Si type='pourvoi', retourner les dossiers avec requettePourvoi
                    \Log::info("✅ Filtrage: dossiers AVEC pourvoi");
                    $dossiers = $this->dossierService->getDossiersWithPourvoi($perPage, $page);
                } elseif ($type === 'without-pourvoi') {
                    // Si type='without-pourvoi', retourner les dossiers SANS requettePourvoi
                    \Log::info("✅ Filtrage: dossiers SANS pourvoi");
                    $dossiers = $this->dossierService->getDossiersWithoutPourvoi($perPage, $page);
                } elseif ($type === 'ampliatif') {
                    // Si type='ampliatif', retourner les dossiers avec memoireAmpliatif
                    \Log::info("✅ Filtrage: dossiers AVEC mémoire ampliatif");
                    $dossiers = $this->dossierService->getDossiersWithAmpliatif($perPage, $page);
                } elseif ($type === 'without-ampliatif') {
                    // Si type='without-ampliatif', retourner les dossiers SANS memoireAmpliatif
                    \Log::info("✅ Filtrage: dossiers SANS mémoire ampliatif");
                    $dossiers = $this->dossierService->getDossiersWithoutAmpliatif($perPage, $page);
                } else {
                    // Sinon récupérer tous les dossiers
                    \Log::info("ℹ️ Aucun filtre: tous les dossiers");
                    $dossiers = $this->dossierService->getAllDossiers($perPage, $page);
                }

                \Log::info("📊 Résultat requête", [
                    'count' => count($dossiers->items()),
                    'total' => $dossiers->total(),
                    'type' => $type
                ]);

                return [
                    'items' => $dossiers->items(),
                    'total' => $dossiers->total(),
                    'per_page' => $dossiers->perPage(),
                    'current_page' => $dossiers->currentPage(),
                    'last_page' => $dossiers->lastPage(),
                ];
            });

            return response()->json([
                'message' => 'Dossiers PIL récupérés avec succès',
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
                'message' => 'Erreur lors de la récupération des dossiers',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Récupérer un dossier PIL spécifique (AVEC CACHE REDIS).
     * GET /api/dossiers-pil/{id}
     */
    public function show($id): JsonResponse
    {
        try {
            $cacheKey = $this->getCacheKey('dossier_pil', $id);

            $dossier = $this->remember($cacheKey, $this->getTTL('detail'), function () use ($id) {
                $dossier = $this->dossierService->getDossierById($id);
                // Convertir le modèle en array pour assurer que les relations sont sérialisées correctement
                return $dossier->toArray();
            });

            if (!$dossier) {
                return response()->json([
                    'message' => 'Dossier non trouvé',
                ], 404);
            }

            return response()->json([
                'message' => 'Dossier récupéré avec succès',
                'data' => $dossier,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la récupération du dossier',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Télécharger le fichier PIL d'un dossier.
     * GET /api/dossiers-pil/{id}/fichier
     */
    public function downloadFile($id): StreamedResponse | JsonResponse
    {
        try {
            $dossier = $this->dossierService->getDossierById($id);

            if (!$dossier) {
                return response()->json([
                    'message' => 'Dossier non trouvé',
                ], 404);
            }

            // Vérifier si le dossier a un fichier
            if (!$dossier->url_fichiers_pil) {
                return response()->json([
                    'message' => 'Aucun fichier n\'est associé à ce dossier',
                ], 404);
            }

            // Utiliser le disque 'public' pour le stockage
            if (!Storage::disk('public')->exists($dossier->url_fichiers_pil)) {
                \Log::warning("Fichier PIL non trouvé", [
                    'path' => $dossier->url_fichiers_pil,
                    'dossier_id' => $id
                ]);
                return response()->json([
                    'message' => 'Le fichier n\'existe plus sur le serveur',
                ], 404);
            }

            // Extraire le nom du fichier du chemin
            $fileName = basename($dossier->url_fichiers_pil);

            // Déterminer le type MIME basé sur l'extension
            $mimeType = $this->getMimeType($fileName);

            \Log::info("📥 Téléchargement du fichier", [
                'path' => $dossier->url_fichiers_pil,
                'fileName' => $fileName,
                'mimeType' => $mimeType,
                'dossier_id' => $id
            ]);

            // Retourner le fichier avec le bon type MIME
            return Storage::disk('public')->download(
                $dossier->url_fichiers_pil,
                $fileName,
                ['Content-Type' => $mimeType]
            );
        } catch (\Exception $e) {
            \Log::error("Erreur lors du téléchargement du fichier", [
                'dossier_id' => $id,
                'error' => $e->getMessage()
            ]);
            return response()->json([
                'message' => 'Erreur lors du téléchargement du fichier',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Déterminer le type MIME du fichier basé sur l'extension
     * Supporte: PDF, Word (.doc, .docx), Excel (.xls, .xlsx)
     */
    private function getMimeType(string $fileName): string
    {
        $extension = strtolower(pathinfo($fileName, PATHINFO_EXTENSION));

        $mimeTypes = [
            'pdf' => 'application/pdf',
            'doc' => 'application/msword',
            'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'xls' => 'application/vnd.ms-excel',
            'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ];

        return $mimeTypes[$extension] ?? 'application/octet-stream';
    }

    /**
     * Vérifier si un numéro de dossier existe déjà
     * GET /api/dossiers-pil/check-numero?numero=XX/YY-PIL
     *
     * Utilisé lors de la création/modification d'un dossier pour valider l'unicité du numéro.
     * Response: { exists: boolean }
     */
    public function checkNumero(Request $request): JsonResponse
    {
        try {
            $numero = $request->query('numero');

            if (!$numero) {
                return response()->json([
                    'exists' => false,
                    'message' => 'Numéro non fourni'
                ], 200);
            }

            $exists = DossierPIL::where('numero_dossier_pil', $numero)
                ->exists();

            return response()->json([
                'exists' => $exists
            ], 200);
        } catch (\Exception $e) {
            \Log::error("Erreur lors de la vérification du numéro", [
                'numero' => $request->query('numero'),
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'exists' => false,
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Créer un nouveau dossier PIL base (SANS compléments).
     * POST /api/dossiers-pil
     *
     * Crée uniquement le dossier PIL de base. Les compléments (RequettePourvoi, etc.)
     * doivent être ajoutés via les endpoints spécifiques: /api/dossiers-pil/{id}/add-requette-pourvoi, etc.
     *
     * Le numéro de dossier est généré automatiquement au format "XX/YY-PIL".
     * Autorisé pour: Greffier, Greffier En Chef
     */
    public function store(StoreDossierPIL $request): JsonResponse
    {
        // Vérifier l'accès pour les Greffiers
        $accessCheck = $this->checkGreffiersAccess();
        if ($accessCheck !== null) {
            return $accessCheck;
        }

        try {
            $data = $request->validated();
            $data['user_id'] = auth('api')->id();

            // Créer uniquement le dossier PIL base
            $dossier = $this->dossierService->createDossier($data);

            // Invalider le cache des dossiers PIL
            $this->invalidatePILCache();

            return response()->json([
                'message' => 'Dossier PIL créé avec succès',
                'data' => $dossier,
            ], 201);
        } catch (\Exception $e) {
            // Vérifier si l'erreur vient d'un numéro en doublon
            if ($e->getCode() === 409) {
                // Extraire le numéro depuis le message d'erreur
                preg_match('/(\d+\/\d+-PIL)/', $e->getMessage(), $matches);
                $numero = $matches[1] ?? 'inconnu';

                return response()->json([
                    'message' => 'Le numéro de dossier PIL existe déjà',
                    'code' => 'NUMERO_EXISTS',
                    'numero_dossier_pil' => $numero,
                    'error' => $e->getMessage(),
                ], 409);
            }

            return response()->json([
                'message' => 'Erreur lors de la création du dossier',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Mettre à jour un dossier PIL base.
     * PUT /api/dossiers-pil/{id}
     *
     * Met à jour uniquement les champs du dossier PIL base.
     * Pour mettre à jour un complément, utiliser les endpoints spécifiques.
     * Autorisé pour: Greffier, Greffier En Chef
     */
    public function update(Request $request, $id): JsonResponse
    {
        // Vérifier l'accès pour les Greffiers
        $accessCheck = $this->checkGreffiersAccess();
        if ($accessCheck !== null) {
            return $accessCheck;
        }

        try {
            // LOG AVANT la validation - voir ce qui est vraiment reçu
            \Log::info("🔍 REQUÊTE REÇUE dans update()", [
                'method' => $request->method(),
                'dossier_id' => $id,
                'has_file' => $request->hasFile('url_fichiers_pil'),
                'request_all_keys' => array_keys($request->all()),
                'request_input_keys' => array_keys($request->input()),
                'request_files_keys' => array_keys($request->allFiles()),
                'content_type' => $request->header('Content-Type'),
                'content_length' => $request->header('Content-Length'),
                'php_files' => array_keys($_FILES),
                'php_post' => array_keys($_POST)
            ]);

            // Log du contenu brut pour debug
            if ($request->header('Content-Type') && strpos($request->header('Content-Type'), 'multipart') !== false) {
                \Log::info("📦 Contenu multipart détecté", [
                    'content_length' => strlen($request->getContent()),
                    'input_test' => $request->input('url_fichiers_pil'),
                    'file_test' => $request->file('url_fichiers_pil') ? true : false
                ]);
            }

            if ($request->hasFile('url_fichiers_pil')) {
                $file = $request->file('url_fichiers_pil');
                \Log::info("📁 Fichier DÉTECTÉ dans update()", [
                    'name' => $file->getClientOriginalName(),
                    'size' => $file->getSize(),
                    'mime' => $file->getMimeType(),
                    'type' => get_class($file)
                ]);
            }

            $dossier = $this->dossierService->getDossierById($id);

            if (!$dossier) {
                return response()->json([
                    'message' => 'Dossier non trouvé',
                ], 404);
            }

            // Valider manuellement les champs de texte SEULEMENT
            // (pas le fichier pour éviter la validation stricte de FormRequest)
            $validated = $request->validate([
                'numero_dossier_pil' => 'sometimes|string|unique:dossiers_pil,numero_dossier_pil,' . $id,
                'demandeur' => 'sometimes|string|max:255',
                'nom_defendeurs' => 'sometimes|string|max:255',
                'domicile_defendeurs' => 'sometimes|string|max:255',
                'decision_attaquee' => 'sometimes|string|max:255',
                'juridiction_provenance' => 'sometimes|string|max:255',
                'observation' => 'sometimes|nullable|string',
                'est_enroller' => 'sometimes|boolean',
            ]);

            \Log::info("📋 Données texte validées", [
                'validated_keys' => array_keys($validated),
                'dossier_id' => $id
            ]);

            // Traiter le fichier SÉPARÉMENT
            $data = $validated;

            if ($request->hasFile('url_fichiers_pil')) {
                $uploadedFile = $request->file('url_fichiers_pil');

                // Valider le fichier manuellement
                if (!($uploadedFile instanceof UploadedFile)) {
                    return response()->json([
                        'message' => 'Erreur de validation',
                        'errors' => ['url_fichiers_pil' => ['Le fichier doit être un fichier valide']]
                    ], 422);
                }

                if ($uploadedFile->getSize() > 10 * 1024 * 1024) {
                    return response()->json([
                        'message' => 'Erreur de validation',
                        'errors' => ['url_fichiers_pil' => ['Le fichier est trop volumineux. Limite: 10 MB']]
                    ], 422);
                }

                // Vérifier le type MIME - Accepter uniquement PDF, Word et Excel
                $allowedMimes = [
                    'application/pdf',
                    'application/msword',
                    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                    'application/vnd.ms-excel',
                    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                ];

                if (!in_array($uploadedFile->getMimeType(), $allowedMimes)) {
                    return response()->json([
                        'message' => 'Erreur de validation',
                        'errors' => ['url_fichiers_pil' => ['Type de fichier non autorisé. Acceptés: PDF, Word (.doc, .docx), Excel (.xls, .xlsx)']]
                    ], 422);
                }

                \Log::info("📥 Fichier validé et ajouté aux données", [
                    'file_name' => $uploadedFile->getClientOriginalName(),
                    'file_size' => $uploadedFile->getSize(),
                    'file_mime' => $uploadedFile->getMimeType()
                ]);

                $data['url_fichiers_pil'] = $uploadedFile;
            }

            \Log::info("🔄 Appel updateDossier() avec données finales", [
                'data_keys' => array_keys($data),
                'has_file' => isset($data['url_fichiers_pil']),
                'dossier_id' => $id
            ]);

            $updated = $this->dossierService->updateDossier($id, $data);

            // Invalider le cache des dossiers PIL
            $this->invalidatePILCache();

            return response()->json([
                'message' => 'Dossier PIL mis à jour avec succès',
                'data' => $updated,
            ], 200);
        } catch (\Exception $e) {
            \Log::error("❌ Exception dans update()", [
                'dossier_id' => $id,
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine()
            ]);
            return response()->json([
                'message' => 'Erreur lors de la mise à jour du dossier',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * DELETE /api/dossiers-pil/{id}/fichier
     * Supprimer le fichier PIL d'un dossier
     * @param int $id ID du dossier PIL
     * @return JsonResponse
     */
    public function deleteFile($id): JsonResponse
    {
        try {
            \Log::info("🗑️ deleteFile() appelée", ['dossier_id' => $id]);

            // Récupérer le dossier
            $dossier = DossierPIL::findOrFail($id);

            // Vérifier si le dossier a un fichier
            if (!$dossier->url_fichiers_pil) {
                return response()->json([
                    'message' => 'Aucun fichier à supprimer',
                ], 404);
            }

            \Log::info("📄 Fichier trouvé", [
                'dossier_id' => $id,
                'file_path' => $dossier->url_fichiers_pil,
            ]);

            // Supprimer le fichier du stockage
            if (Storage::disk('public')->exists($dossier->url_fichiers_pil)) {
                Storage::disk('public')->delete($dossier->url_fichiers_pil);
                \Log::info("✓ Fichier supprimé du stockage", [
                    'file_path' => $dossier->url_fichiers_pil,
                ]);
            }

            // Mettre à jour la base de données
            $dossier->update(['url_fichiers_pil' => null]);

            // Invalider le cache des dossiers PIL
            $this->invalidatePILCache();

            \Log::info("✅ Fichier supprimé avec succès", ['dossier_id' => $id]);

            return response()->json([
                'message' => 'Fichier supprimé avec succès',
                'data' => $dossier,
            ], 200);
        } catch (\Exception $e) {
            \Log::error("❌ Exception dans deleteFile()", [
                'dossier_id' => $id,
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine()
            ]);
            return response()->json([
                'message' => 'Erreur lors de la suppression du fichier',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    // ==================== COMPLEMENT MANAGEMENT ENDPOINTS ====================

    /**
     * Ajouter une Requête de Pourvoi à un dossier PIL existant.
     * POST /api/dossiers-pil/{id}/add-requette-pourvoi
     */
    public function addRequettePourvoi(StoreRequettePourvoi $request, $id): JsonResponse
    {
        // Vérifier que l'utilisateur a les permissions Greffier (pas admin uniquement)
        $greffiersCheck = $this->checkGreffiersAccess();
        if ($greffiersCheck !== null) {
            return $greffiersCheck;
        }

        try {
            // Convertir l'ID de string (route param) en int
            $dossierId = (int) $id;

            $dossier = $this->dossierService->getDossierById($dossierId);
            if (!$dossier) {
                return response()->json(['message' => 'Dossier PIL non trouvé'], 404);
            }

            $data = $request->validated();
            $data['dossier_pil_id'] = $dossierId;

            $requette = $this->requettePourvoiService->addRequetteComplement($data);

            // Charger la requette avec ses relations complètes
            $requette = $requette->load('dossierPIL');

            // Invalider complètement le cache pour forcer une rechargement des données
            $this->invalidatePILCache();

            \Log::info("✅ RequettePourvoi ajoutée - Cache invalidé", [
                'dossier_id' => $dossierId,
                'requette_id' => $requette->id,
                'ref' => $requette->ref_notification_pourvoi
            ]);

            return response()->json([
                'message' => 'Requête de Pourvoi ajoutée avec succès',
                'data' => $requette,
            ], 201);
        } catch (\Exception $e) {
            \Log::error("❌ Erreur lors de l'ajout de RequettePourvoi", [
                'dossier_id' => (int) $id,
                'error' => $e->getMessage(),
            ]);

            // Retourner 422 pour les erreurs de validation (numéro déjà existant)
            if (strpos($e->getMessage(), 'existe déjà') !== false) {
                return response()->json([
                    'message' => $e->getMessage(),
                    'errors' => [
                        'numero_notification_pourvoi' => [$e->getMessage()]
                    ]
                ], 422);
            }

            return response()->json([
                'message' => 'Erreur lors de l\'ajout de la requête',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Mettre à jour la Requête de Pourvoi d'un dossier.
     * PUT /api/dossiers-pil/{id}/requette-pourvoi
     */
    public function updateRequettePourvoi(StoreRequettePourvoi $request, $id): JsonResponse
    {
        // Vérifier que l'utilisateur a les permissions Greffier (pas admin uniquement)
        $greffiersCheck = $this->checkGreffiersAccess();
        if ($greffiersCheck !== null) {
            return $greffiersCheck;
        }

        try {
            // Convertir l'ID de string (route param) en int
            $dossierId = (int) $id;

            $dossier = $this->dossierService->getDossierById($dossierId);
            if (!$dossier) {
                return response()->json(['message' => 'Dossier PIL non trouvé'], 404);
            }

            $data = $request->validated();
            $updated = $this->requettePourvoiService->updateRequetteComplement($dossierId, $data);

            if (!$updated) {
                return response()->json([
                    'message' => 'Requête de Pourvoi non trouvée pour ce dossier'
                ], 404);
            }

            // Invalider complètement le cache pour forcer une rechargement des données
            $this->invalidatePILCache();

            \Log::info("✅ RequettePourvoi mise à jour - Cache invalidé", [
                'dossier_id' => $dossierId,
                'requette_id' => $updated->id,
                'ref' => $updated->ref_notification_pourvoi,
            ]);

            return response()->json([
                'message' => 'Requête de Pourvoi mise à jour avec succès',
                'data' => $updated,
            ], 200);
        } catch (\Exception $e) {
            \Log::error("❌ Erreur lors de la mise à jour de RequettePourvoi", [
                'dossier_id' => (int) $id,
                'error' => $e->getMessage(),
            ]);

            // Retourner 422 pour les erreurs de validation (numéro déjà existant)
            if (strpos($e->getMessage(), 'existe déjà') !== false) {
                return response()->json([
                    'message' => $e->getMessage(),
                    'errors' => [
                        'numero_notification_pourvoi' => [$e->getMessage()]
                    ]
                ], 422);
            }

            return response()->json([
                'message' => 'Erreur lors de la mise à jour',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Récupérer la Requête de Pourvoi d'un dossier.
     * GET /api/dossiers-pil/{id}/requette-pourvoi
     */
    public function getRequettePourvoi($id): JsonResponse
    {
        try {
            // Convertir l'ID de string (route param) en int
            $dossierId = (int) $id;

            $cacheKey = $this->getCacheKey('dossier_pil_requette_pourvoi', $dossierId);
            $requette = $this->remember($cacheKey, $this->getTTL('detail'), function() use ($dossierId) {
                $dossier = $this->dossierService->getDossierById($dossierId);
                if (!$dossier) {
                    return null;
                }
                return $dossier->requettePourvoi;
            });

            if (!$requette) {
                return response()->json([
                    'message' => 'Ce dossier n\'a pas de Requête de Pourvoi'
                ], 404);
            }

            return response()->json([
                'message' => 'Requête de Pourvoi récupérée',
                'data' => $requette,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la récupération',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Supprimer la Requête de Pourvoi d'un dossier.
     * DELETE /api/dossiers-pil/{id}/requette-pourvoi
     */
    public function deleteRequettePourvoi($id): JsonResponse
    {
        // Vérifier que l'utilisateur a les permissions Greffier (pas admin uniquement)
        $greffiersCheck = $this->checkGreffiersAccess();
        if ($greffiersCheck !== null) {
            return $greffiersCheck;
        }

        try {
            // Convertir l'ID de string (route param) en int
            $dossierId = (int) $id;

            $dossier = $this->dossierService->getDossierById($dossierId);
            if (!$dossier) {
                return response()->json(['message' => 'Dossier PIL non trouvé'], 404);
            }

            $deleted = $this->requettePourvoiService->deleteRequetteComplement($dossierId);
            if (!$deleted) {
                return response()->json([
                    'message' => 'Requête de Pourvoi non trouvée pour ce dossier'
                ], 404);
            }

            // Invalider complètement le cache pour forcer une rechargement des données
            $this->invalidatePILCache();

            \Log::info("✅ RequettePourvoi supprimée - Cache invalidé", [
                'dossier_id' => $dossierId,
            ]);

            return response()->json([
                'message' => 'Requête de Pourvoi supprimée avec succès',
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la suppression',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Ajouter un Mémoire Ampliatif à un dossier PIL.
     * POST /api/dossiers-pil/{id}/add-memoire-ampliatif
     */
    public function addMemoireAmpliatif(StoreMemoireAmpliatif $request, $id): JsonResponse
    {
        // Vérifier que l'utilisateur a les permissions Greffier (pas admin uniquement)
        $greffiersCheck = $this->checkGreffiersAccess();
        if ($greffiersCheck !== null) {
            return $greffiersCheck;
        }

        try {
            $dossier = $this->dossierService->getDossierById($id);
            if (!$dossier) {
                return response()->json(['message' => 'Dossier PIL non trouvé'], 404);
            }

            $data = $request->validated();
            $data['dossier_pil_id'] = $id;

            $memoire = $this->memoireAmpliatifService->addMemoireComplement($data);

            // Invalider les caches pertinents
            $this->forgetCache($this->getCacheKey('dossier_pil', $id));
            $this->forgetResourceCache('dossiers_pil');
            $this->forgetResourceCache('dossiers_pil_stats');

            return response()->json([
                'message' => 'Mémoire Ampliatif ajouté avec succès',
                'data' => $memoire,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de l\'ajout du mémoire',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Mettre à jour le Mémoire Ampliatif d'un dossier.
     * PUT /api/dossiers-pil/{id}/memoire-ampliatif
     */
    public function updateMemoireAmpliatif(StoreMemoireAmpliatif $request, $id): JsonResponse
    {
        // Vérifier que l'utilisateur a les permissions Greffier (pas admin uniquement)
        $greffiersCheck = $this->checkGreffiersAccess();
        if ($greffiersCheck !== null) {
            return $greffiersCheck;
        }

        try {
            $dossier = $this->dossierService->getDossierById($id);
            if (!$dossier) {
                return response()->json(['message' => 'Dossier PIL non trouvé'], 404);
            }

            $data = $request->validated();
            $updated = $this->memoireAmpliatifService->updateMemoireComplement($id, $data);

            if (!$updated) {
                return response()->json([
                    'message' => 'Mémoire Ampliatif non trouvé pour ce dossier'
                ], 404);
            }

            // Invalider les caches pertinents
            $this->forgetCache($this->getCacheKey('dossier_pil', $id));
            $this->forgetCache($this->getCacheKey('dossier_pil_memoire_ampliatif', $id));
            $this->forgetResourceCache('dossiers_pil');
            $this->forgetResourceCache('dossiers_pil_stats');

            return response()->json([
                'message' => 'Mémoire Ampliatif mis à jour avec succès',
                'data' => $updated,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la mise à jour',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Récupérer le Mémoire Ampliatif d'un dossier.
     * GET /api/dossiers-pil/{id}/memoire-ampliatif
     */
    public function getMemoireAmpliatif($id): JsonResponse
    {
        try {
            $cacheKey = $this->getCacheKey('dossier_pil_memoire_ampliatif', $id);
            $memoire = $this->remember($cacheKey, $this->getTTL('detail'), function() use ($id) {
                $dossier = $this->dossierService->getDossierById($id);
                if (!$dossier) {
                    return null;
                }
                return $dossier->memoireAmpliatif;
            });

            if (!$memoire) {
                return response()->json([
                    'message' => 'Ce dossier n\'a pas de Mémoire Ampliatif'
                ], 404);
            }

            return response()->json([
                'message' => 'Mémoire Ampliatif récupéré',
                'data' => $memoire,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la récupération',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Supprimer le Mémoire Ampliatif d'un dossier.
     * DELETE /api/dossiers-pil/{id}/memoire-ampliatif
     */
    public function deleteMemoireAmpliatif($id): JsonResponse
    {
        // Vérifier que l'utilisateur a les permissions Greffier (pas admin uniquement)
        $greffiersCheck = $this->checkGreffiersAccess();
        if ($greffiersCheck !== null) {
            return $greffiersCheck;
        }

        try {
            $dossier = $this->dossierService->getDossierById($id);
            if (!$dossier) {
                return response()->json(['message' => 'Dossier PIL non trouvé'], 404);
            }

            $deleted = $this->memoireAmpliatifService->deleteMemoireComplement($id);
            if (!$deleted) {
                return response()->json([
                    'message' => 'Mémoire Ampliatif non trouvé pour ce dossier'
                ], 404);
            }

            // Invalider les caches pertinents
            $this->forgetCache($this->getCacheKey('dossier_pil', $id));
            $this->forgetCache($this->getCacheKey('dossier_pil_memoire_ampliatif', $id));
            $this->forgetResourceCache('dossiers_pil');
            $this->forgetResourceCache('dossiers_pil_stats');

            return response()->json([
                'message' => 'Mémoire Ampliatif supprimé avec succès',
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la suppression',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Ajouter un Mémoire de Défense à un dossier PIL.
     * POST /api/dossiers-pil/{id}/add-memoire-defense
     */
    public function addMemoireDefense(StoreMemoireDefense $request, $id): JsonResponse
    {
        // Vérifier que l'utilisateur a les permissions Greffier (pas admin uniquement)
        $greffiersCheck = $this->checkGreffiersAccess();
        if ($greffiersCheck !== null) {
            return $greffiersCheck;
        }

        try {
            $dossier = $this->dossierService->getDossierById($id);
            if (!$dossier) {
                return response()->json(['message' => 'Dossier PIL non trouvé'], 404);
            }

            $data = $request->validated();
            $data['dossier_pil_id'] = $id;

            $memoire = $this->memoireDefenseService->addMemoireComplement($data);

            // Invalider les caches pertinents
            $this->forgetCache($this->getCacheKey('dossier_pil', $id));
            $this->forgetResourceCache('dossiers_pil');
            $this->forgetResourceCache('dossiers_pil_stats');

            return response()->json([
                'message' => 'Mémoire de Défense ajouté avec succès',
                'data' => $memoire,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de l\'ajout du mémoire',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Mettre à jour le Mémoire de Défense d'un dossier.
     * PUT /api/dossiers-pil/{id}/memoire-defense
     */
    public function updateMemoireDefense(StoreMemoireDefense $request, $id): JsonResponse
    {
        // Vérifier que l'utilisateur a les permissions Greffier (pas admin uniquement)
        $greffiersCheck = $this->checkGreffiersAccess();
        if ($greffiersCheck !== null) {
            return $greffiersCheck;
        }

        try {
            $dossier = $this->dossierService->getDossierById($id);
            if (!$dossier) {
                return response()->json(['message' => 'Dossier PIL non trouvé'], 404);
            }

            $data = $request->validated();
            $updated = $this->memoireDefenseService->updateMemoireComplement($id, $data);

            if (!$updated) {
                return response()->json([
                    'message' => 'Mémoire de Défense non trouvé pour ce dossier'
                ], 404);
            }

            // Invalider les caches pertinents
            $this->forgetCache($this->getCacheKey('dossier_pil', $id));
            $this->forgetCache($this->getCacheKey('dossier_pil_memoire_defense', $id));
            $this->forgetResourceCache('dossiers_pil');
            $this->forgetResourceCache('dossiers_pil_stats');

            return response()->json([
                'message' => 'Mémoire de Défense mis à jour avec succès',
                'data' => $updated,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la mise à jour',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Récupérer le Mémoire de Défense d'un dossier.
     * GET /api/dossiers-pil/{id}/memoire-defense
     */
    public function getMemoireDefense($id): JsonResponse
    {
        try {
            $cacheKey = $this->getCacheKey('dossier_pil_memoire_defense', $id);
            $memoire = $this->remember($cacheKey, $this->getTTL('detail'), function() use ($id) {
                $dossier = $this->dossierService->getDossierById($id);
                if (!$dossier) {
                    return null;
                }
                return $dossier->memoireDefense;
            });

            if (!$memoire) {
                return response()->json([
                    'message' => 'Ce dossier n\'a pas de Mémoire de Défense'
                ], 404);
            }

            return response()->json([
                'message' => 'Mémoire de Défense récupéré',
                'data' => $memoire,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la récupération',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Supprimer le Mémoire de Défense d'un dossier.
     * DELETE /api/dossiers-pil/{id}/memoire-defense
     */
    public function deleteMemoireDefense($id): JsonResponse
    {
        // Vérifier que l'utilisateur a les permissions Greffier (pas admin uniquement)
        $greffiersCheck = $this->checkGreffiersAccess();
        if ($greffiersCheck !== null) {
            return $greffiersCheck;
        }

        try {
            $dossier = $this->dossierService->getDossierById($id);
            if (!$dossier) {
                return response()->json(['message' => 'Dossier PIL non trouvé'], 404);
            }

            $deleted = $this->memoireDefenseService->deleteMemoireComplement($id);
            if (!$deleted) {
                return response()->json([
                    'message' => 'Mémoire de Défense non trouvé pour ce dossier'
                ], 404);
            }

            // Invalider les caches pertinents
            $this->forgetCache($this->getCacheKey('dossier_pil', $id));
            $this->forgetCache($this->getCacheKey('dossier_pil_memoire_defense', $id));
            $this->forgetResourceCache('dossiers_pil');
            $this->forgetResourceCache('dossiers_pil_stats');

            return response()->json([
                'message' => 'Mémoire de Défense supprimé avec succès',
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la suppression',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Ajouter un Rapport à un dossier PIL.
     * POST /api/dossiers-pil/{id}/add-rapport
     */
    public function addRapport(StoreRapport $request, $id): JsonResponse
    {
        $adminCheck = $this->checkAdminAccess();
        if ($adminCheck !== null) {
            return $adminCheck;
        }

        try {
            $dossier = $this->dossierService->getDossierById($id);
            if (!$dossier) {
                return response()->json(['message' => 'Dossier PIL non trouvé'], 404);
            }

            $data = $request->validated();
            $data['dossier_pil_id'] = $id;

            // Gérer l'upload du fichier rapport
            $data = $this->handleComplementFileUpload($request, 'Rapport', $data);

            $rapport = $this->rapportService->addRapportComplement($data);

            // Invalider les caches pertinents
            $this->forgetCache($this->getCacheKey('dossier_pil', $id));
            $this->forgetResourceCache('dossiers_pil');
            $this->forgetResourceCache('dossiers_pil_stats');

            return response()->json([
                'message' => 'Rapport ajouté avec succès',
                'data' => $rapport,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de l\'ajout du rapport',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Mettre à jour le Rapport d'un dossier.
     * PUT /api/dossiers-pil/{id}/rapport
     */
    public function updateRapport(StoreRapport $request, $id): JsonResponse
    {
        $adminCheck = $this->checkAdminAccess();
        if ($adminCheck !== null) {
            return $adminCheck;
        }

        try {
            $dossier = $this->dossierService->getDossierById($id);
            if (!$dossier) {
                return response()->json(['message' => 'Dossier PIL non trouvé'], 404);
            }

            $data = $request->validated();

            // Gérer l'upload du fichier rapport
            $data = $this->handleComplementFileUpload($request, 'Rapport', $data);

            $updated = $this->rapportService->updateRapportComplement($id, $data);

            if (!$updated) {
                return response()->json([
                    'message' => 'Rapport non trouvé pour ce dossier'
                ], 404);
            }

            // Invalider les caches pertinents
            $this->forgetCache($this->getCacheKey('dossier_pil', $id));
            $this->forgetCache($this->getCacheKey('dossier_pil_rapport', $id));
            $this->forgetResourceCache('dossiers_pil');
            $this->forgetResourceCache('dossiers_pil_stats');

            return response()->json([
                'message' => 'Rapport mis à jour avec succès',
                'data' => $updated,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la mise à jour',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Récupérer le Rapport d'un dossier.
     * GET /api/dossiers-pil/{id}/rapport
     */
    public function getRapport($id): JsonResponse
    {
        try {
            $cacheKey = $this->getCacheKey('dossier_pil_rapport', $id);
            $rapport = $this->remember($cacheKey, $this->getTTL('detail'), function() use ($id) {
                $dossier = $this->dossierService->getDossierById($id);
                if (!$dossier) {
                    return null;
                }
                return $dossier->rapport;
            });

            if (!$rapport) {
                return response()->json([
                    'message' => 'Ce dossier n\'a pas de Rapport'
                ], 404);
            }

            return response()->json([
                'message' => 'Rapport récupéré',
                'data' => $rapport,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la récupération',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Supprimer le Rapport d'un dossier.
     * DELETE /api/dossiers-pil/{id}/rapport
     */
    public function deleteRapport($id): JsonResponse
    {
        $adminCheck = $this->checkAdminAccess();
        if ($adminCheck !== null) {
            return $adminCheck;
        }

        try {
            $dossier = $this->dossierService->getDossierById($id);
            if (!$dossier) {
                return response()->json(['message' => 'Dossier PIL non trouvé'], 404);
            }

            $deleted = $this->rapportService->deleteRapportComplement($id);
            if (!$deleted) {
                return response()->json([
                    'message' => 'Rapport non trouvé pour ce dossier'
                ], 404);
            }

            // Invalider les caches pertinents
            $this->forgetCache($this->getCacheKey('dossier_pil', $id));
            $this->forgetCache($this->getCacheKey('dossier_pil_rapport', $id));
            $this->forgetResourceCache('dossiers_pil');
            $this->forgetResourceCache('dossiers_pil_stats');

            return response()->json([
                'message' => 'Rapport supprimé avec succès',
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la suppression',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Ajouter un Dossier Connexe à un dossier PIL.
     * POST /api/dossiers-pil/{id}/add-dossier-connexe
     */
    public function addDossierConnexe(StoreDossierConnexe $request, $id): JsonResponse
    {
        $adminCheck = $this->checkAdminAccess();
        if ($adminCheck !== null) {
            return $adminCheck;
        }

        try {
            $dossier = $this->dossierService->getDossierById($id);
            if (!$dossier) {
                return response()->json(['message' => 'Dossier PIL non trouvé'], 404);
            }

            $data = $request->validated();
            $data['dossier_pil_id'] = $id;

            $connexe = $this->dossierConnexeService->addDossierComplement($data);

            // Invalider les caches pertinents
            $this->forgetCache($this->getCacheKey('dossier_pil', $id));
            $this->forgetResourceCache('dossiers_pil');
            $this->forgetResourceCache('dossiers_pil_stats');

            return response()->json([
                'message' => 'Dossier Connexe ajouté avec succès',
                'data' => $connexe,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de l\'ajout du dossier connexe',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Mettre à jour le Dossier Connexe d'un dossier.
     * PUT /api/dossiers-pil/{id}/dossier-connexe
     */
    public function updateDossierConnexe(StoreDossierConnexe $request, $id): JsonResponse
    {
        $adminCheck = $this->checkAdminAccess();
        if ($adminCheck !== null) {
            return $adminCheck;
        }

        try {
            $dossier = $this->dossierService->getDossierById($id);
            if (!$dossier) {
                return response()->json(['message' => 'Dossier PIL non trouvé'], 404);
            }

            $data = $request->validated();
            $updated = $this->dossierConnexeService->updateDossierComplement($id, $data);

            if (!$updated) {
                return response()->json([
                    'message' => 'Dossier Connexe non trouvé pour ce dossier'
                ], 404);
            }

            // Invalider les caches pertinents
            $this->forgetCache($this->getCacheKey('dossier_pil', $id));
            $this->forgetCache($this->getCacheKey('dossier_pil_dossier_connexe', $id));
            $this->forgetResourceCache('dossiers_pil');
            $this->forgetResourceCache('dossiers_pil_stats');

            return response()->json([
                'message' => 'Dossier Connexe mis à jour avec succès',
                'data' => $updated,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la mise à jour',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Récupérer le Dossier Connexe d'un dossier.
     * GET /api/dossiers-pil/{id}/dossier-connexe
     */
    public function getDossierConnexe($id): JsonResponse
    {
        try {
            $cacheKey = $this->getCacheKey('dossier_pil_dossier_connexe', $id);
            $connexe = $this->remember($cacheKey, $this->getTTL('detail'), function() use ($id) {
                $dossier = $this->dossierService->getDossierById($id);
                if (!$dossier) {
                    return null;
                }
                return $dossier->dossierConnexe;
            });

            if (!$connexe) {
                return response()->json([
                    'message' => 'Ce dossier n\'a pas de Dossier Connexe'
                ], 404);
            }

            return response()->json([
                'message' => 'Dossier Connexe récupéré',
                'data' => $connexe,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la récupération',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Supprimer le Dossier Connexe d'un dossier.
     * DELETE /api/dossiers-pil/{id}/dossier-connexe
     */
    public function deleteDossierConnexe($id): JsonResponse
    {
        $adminCheck = $this->checkAdminAccess();
        if ($adminCheck !== null) {
            return $adminCheck;
        }

        try {
            $dossier = $this->dossierService->getDossierById($id);
            if (!$dossier) {
                return response()->json(['message' => 'Dossier PIL non trouvé'], 404);
            }

            $deleted = $this->dossierConnexeService->deleteDossierComplement($id);
            if (!$deleted) {
                return response()->json([
                    'message' => 'Dossier Connexe non trouvé pour ce dossier'
                ], 404);
            }

            // Invalider les caches pertinents
            $this->forgetCache($this->getCacheKey('dossier_pil', $id));
            $this->forgetCache($this->getCacheKey('dossier_pil_dossier_connexe', $id));
            $this->forgetResourceCache('dossiers_pil');
            $this->forgetResourceCache('dossiers_pil_stats');

            return response()->json([
                'message' => 'Dossier Connexe supprimé avec succès',
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la suppression',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Ajouter une Audience à un dossier PIL.
     * POST /api/dossiers-pil/{id}/add-audience
     */
    public function addAudiance(StoreAudiance $request, $id): JsonResponse
    {
        $adminCheck = $this->checkAdminAccess();
        if ($adminCheck !== null) {
            return $adminCheck;
        }

        try {
            $dossier = $this->dossierService->getDossierById($id);
            if (!$dossier) {
                return response()->json(['message' => 'Dossier PIL non trouvé'], 404);
            }

            $data = $request->validated();
            $data['dossier_pil_id'] = $id;

            $audience = $this->audianceService->addAudianceComplement($data);

            // Invalider les caches pertinents
            $this->forgetCache($this->getCacheKey('dossier_pil', $id));
            $this->forgetResourceCache('dossiers_pil');
            $this->forgetResourceCache('dossiers_pil_stats');

            return response()->json([
                'message' => 'Audience ajoutée avec succès',
                'data' => $audience,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de l\'ajout de l\'audience',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Mettre à jour l'Audience d'un dossier.
     * PUT /api/dossiers-pil/{id}/audience
     */
    public function updateAudiance(StoreAudiance $request, $id): JsonResponse
    {
        $adminCheck = $this->checkAdminAccess();
        if ($adminCheck !== null) {
            return $adminCheck;
        }

        try {
            $dossier = $this->dossierService->getDossierById($id);
            if (!$dossier) {
                return response()->json(['message' => 'Dossier PIL non trouvé'], 404);
            }

            $data = $request->validated();
            $updated = $this->audianceService->updateAudianceComplement($id, $data);

            if (!$updated) {
                return response()->json([
                    'message' => 'Audience non trouvée pour ce dossier'
                ], 404);
            }

            // Invalider les caches pertinents
            $this->forgetCache($this->getCacheKey('dossier_pil', $id));
            $this->forgetCache($this->getCacheKey('dossier_pil_audience', $id));
            $this->forgetResourceCache('dossiers_pil');
            $this->forgetResourceCache('dossiers_pil_stats');

            return response()->json([
                'message' => 'Audience mise à jour avec succès',
                'data' => $updated,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la mise à jour',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Récupérer l'Audience d'un dossier.
     * GET /api/dossiers-pil/{id}/audience
     */
    public function getAudiance($id): JsonResponse
    {
        try {
            $cacheKey = $this->getCacheKey('dossier_pil_audience', $id);
            $audience = $this->remember($cacheKey, $this->getTTL('detail'), function() use ($id) {
                $dossier = $this->dossierService->getDossierById($id);
                if (!$dossier) {
                    return null;
                }
                return $dossier->audiance;
            });

            if (!$audience) {
                return response()->json([
                    'message' => 'Ce dossier n\'a pas d\'Audience'
                ], 404);
            }

            return response()->json([
                'message' => 'Audience récupérée',
                'data' => $audience,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la récupération',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Supprimer l'Audience d'un dossier.
     * DELETE /api/dossiers-pil/{id}/audience
     */
    public function deleteAudiance($id): JsonResponse
    {
        $adminCheck = $this->checkAdminAccess();
        if ($adminCheck !== null) {
            return $adminCheck;
        }

        try {
            $dossier = $this->dossierService->getDossierById($id);
            if (!$dossier) {
                return response()->json(['message' => 'Dossier PIL non trouvé'], 404);
            }

            $deleted = $this->audianceService->deleteAudianceComplement($id);
            if (!$deleted) {
                return response()->json([
                    'message' => 'Audience non trouvée pour ce dossier'
                ], 404);
            }

            // Invalider les caches pertinents
            $this->forgetCache($this->getCacheKey('dossier_pil', $id));
            $this->forgetCache($this->getCacheKey('dossier_pil_audience', $id));
            $this->forgetResourceCache('dossiers_pil');
            $this->forgetResourceCache('dossiers_pil_stats');

            return response()->json([
                'message' => 'Audience supprimée avec succès',
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la suppression',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Supprimer un dossier PIL.
     * DELETE /api/dossiers-pil/{id}
     * Autorisé pour: Greffier, Greffier En Chef
     */
    public function destroy($id): JsonResponse
    {
        // Vérifier l'accès pour les Greffiers
        $accessCheck = $this->checkGreffiersAccess();
        if ($accessCheck !== null) {
            return $accessCheck;
        }

        try {
            $dossier = $this->dossierService->getDossierById($id);

            if (!$dossier) {
                return response()->json([
                    'message' => 'Dossier non trouvé',
                ], 404);
            }

            $this->dossierService->deleteDossier($id);

            // Invalider le cache des dossiers PIL
            $this->invalidatePILCache();

            return response()->json([
                'message' => 'Dossier PIL supprimé avec succès',
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la suppression du dossier',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Chercher des dossiers PIL.
     * GET /api/dossiers-pil/search
     */
    public function search(Request $request): JsonResponse
    {
        try {
            $query = $request->get('query', '');
            $perPage = $request->get('per_page', 15);

            if (strlen($query) < 2) {
                return response()->json([
                    'message' => 'La requête doit contenir au moins 2 caractères',
                ], 422);
            }

            $cacheKey = $this->getCacheKey('dossiers_pil_search', null, ['query' => $query, 'per_page' => $perPage]);

            $result = $this->remember($cacheKey, $this->getTTL('search'), function () use ($query, $perPage) {
                $dossiers = $this->dossierService->search($query, $perPage);
                return [
                    'items' => $dossiers->items(),
                    'total' => $dossiers->total(),
                    'per_page' => $dossiers->perPage(),
                    'current_page' => $dossiers->currentPage(),
                    'last_page' => $dossiers->lastPage(),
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

    /**
     * Filtrer les dossiers par type.
     * GET /api/dossiers-pil/filter/type
     *
     * DEPRECATED: Cette méthode n'existe plus car le champ 'type' a été supprimé.
     * L'architecture utilise désormais la Composition (hasOne relationships) au lieu de STI.
     * Utiliser la recherche générale /api/dossiers-pil/search à la place.
     */
    public function filterByType(Request $request): JsonResponse
    {
        return response()->json([
            'message' => 'Endpoint dépréciée',
            'error' => 'Le filtrage par type n\'existe plus. Utilisez /api/dossiers-pil/search pour rechercher dans les complements.',
            'alternative' => 'GET /api/dossiers-pil/search?query=...'
        ], 410);  // HTTP 410 Gone
    }

    /**
     * Filtrer les dossiers par utilisateur (AVEC CACHE REDIS).
     * GET /api/dossiers-pil/filter/user/{userId}
     */
    public function filterByUser(Request $request, $userId): JsonResponse
    {
        try {
            $perPage = $request->get('per_page', 15);

            $cacheKey = $this->getCacheKey('dossiers_pil_by_user', $userId, ['per_page' => $perPage]);

            $result = $this->remember($cacheKey, $this->getTTL('list'), function () use ($userId, $perPage) {
                $dossiers = $this->dossierService->getDossiersByUser($userId, $perPage);
                return [
                    'items' => $dossiers->items(),
                    'total' => $dossiers->total(),
                    'per_page' => $dossiers->perPage(),
                    'current_page' => $dossiers->currentPage(),
                    'last_page' => $dossiers->lastPage(),
                ];
            });

            return response()->json([
                'message' => 'Dossiers de l\'utilisateur',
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
     * Récupérer les dossiers enrôlés (AVEC CACHE REDIS).
     * GET /api/dossiers-pil/enrolled
     */
    public function getEnrolledDossiers(Request $request): JsonResponse
    {
        try {
            $perPage = $request->get('per_page', 15);

            $cacheKey = $this->getCacheKey('dossiers_pil_enrolled', null, ['per_page' => $perPage]);

            $result = $this->remember($cacheKey, $this->getTTL('list'), function () use ($perPage) {
                $dossiers = $this->dossierService->getEnrolledDossiers($perPage);
                return [
                    'items' => $dossiers->items(),
                    'total' => $dossiers->total(),
                    'per_page' => $dossiers->perPage(),
                    'current_page' => $dossiers->currentPage(),
                    'last_page' => $dossiers->lastPage(),
                ];
            });

            return response()->json([
                'message' => 'Dossiers enrôlés',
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
                'message' => 'Erreur lors de la récupération des dossiers',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Enrôler un dossier.
     * PATCH /api/dossiers-pil/{id}/enroll
     * Autorisé pour: Greffier, Greffier En Chef
     */
    public function enrollDossier($id): JsonResponse
    {
        // Vérifier l'accès pour les Greffiers
        $accessCheck = $this->checkGreffiersAccess();
        if ($accessCheck !== null) {
            return $accessCheck;
        }

        try {
            $dossier = $this->dossierService->getDossierById($id);

            if (!$dossier) {
                return response()->json([
                    'message' => 'Dossier non trouvé',
                ], 404);
            }

            $enrolled = $this->dossierService->enrollDossier($id);

            // Invalider le cache des dossiers PIL
            $this->invalidatePILCache();

            return response()->json([
                'message' => 'Dossier enrôlé avec succès',
                'data' => $enrolled,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de l\'enrôlement du dossier',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Dés-enrôler un dossier.
     * PATCH /api/dossiers-pil/{id}/unenroll
     * Autorisé pour: Greffier, Greffier En Chef
     */
    public function unenrollDossier($id): JsonResponse
    {
        // Vérifier l'accès pour les Greffiers
        $accessCheck = $this->checkGreffiersAccess();
        if ($accessCheck !== null) {
            return $accessCheck;
        }

        try {
            $dossier = $this->dossierService->getDossierById($id);

            if (!$dossier) {
                return response()->json([
                    'message' => 'Dossier non trouvé',
                ], 404);
            }

            $unenrolled = $this->dossierService->unenrollDossier($id);

            // Invalider le cache des dossiers PIL
            $this->invalidatePILCache();

            return response()->json([
                'message' => 'Dossier dés-enrôlé avec succès',
                'data' => $unenrolled,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors du dés-enrôlement du dossier',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Récupérer les statistiques des dossiers (AVEC CACHE REDIS).
     * GET /api/dossiers-pil/stats
     */
    public function getStatistics(): JsonResponse
    {
        try {
            $cacheKey = $this->getCacheKey('dossiers_pil_stats');

            $stats = $this->remember($cacheKey, $this->getTTL('stats'), function () {
                // Compter les dossiers totaux et enrôlés
                $totalDossiers = DossierPIL::count();
                $totalEnrolled = DossierPIL::where('est_enroller', true)->count();

                // Compter les complements
                $complementCounts = $this->dossierService->countComplements();

                return [
                    'total_dossiers' => $totalDossiers,
                    'total_enrolled' => $totalEnrolled,
                    'complements' => $complementCounts,
                ];
            });

            return response()->json([
                'message' => 'Statistiques complètes des dossiers',
                'data' => $stats,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de la récupération des statistiques',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

}
