<?php

namespace App\Services;

use App\Models\DossierPIL;
use App\Models\RequettePourvoi;
use App\Models\MemoireAmpliatif;
use App\Models\MemoireDefense;
use App\Models\Rapport;
use App\Models\DossierConnexe;
use App\Models\Audiance;
use Illuminate\Contracts\Pagination\Paginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class DossierPILService
{
    /**
     * Constante pour les 6 complements relationships (camelCase - noms des méthodes du modèle)
     */
    private const COMPLEMENTS = [
        'requettePourvoi',
        'memoireAmpliatif',
        'memoireDefense',
        'rapport',
        'dossierConnexe',
        'audiance'
    ];

    /**
     * Récupérer tous les dossiers avec pagination - AVEC utilisateur, updater ET les relations
     * Charge les 6 compléments (requettePourvoi, memoireAmpliatif, etc.)
     * Triés par numéro de dossier PIL en ordre croissant
     */
    public function getAllDossiers(int $perPage = 15, int $page = 1): Paginator
    {
        return DossierPIL::select([
            'id',
            'numero_dossier_pil',
            'demandeur',
            'nom_defendeurs',
            'domicile_defendeurs',
            'decision_attaquee',
            'juridiction_provenance',
            'observation',
            'url_fichiers_pil',
            'est_enroller',
            'user_id',
            'updated_by',
            'created_at',
            'updated_at'
        ])
        ->with([
            ...self::COMPLEMENTS,
            'utilisateur:id,nom,role',
            'updater:id,nom,role'
        ])
        ->orderBy('numero_dossier_pil', 'asc')
        ->paginate($perPage, ['*'], 'page', $page);
    }

    /**
     * Récupérer les dossiers ayant une requête de pourvoi (dossiers PIL avec requettePourvoi)
     */
    public function getDossiersWithPourvoi(int $perPage = 15, int $page = 1): Paginator
    {
        return DossierPIL::select([
            'id',
            'numero_dossier_pil',
            'demandeur',
            'nom_defendeurs',
            'domicile_defendeurs',
            'decision_attaquee',
            'juridiction_provenance',
            'observation',
            'url_fichiers_pil',
            'est_enroller',
            'user_id',
            'updated_by',
            'created_at',
            'updated_at'
        ])
        ->whereHas('requettePourvoi')  // Filter: only dossiers that have a requettePourvoi
        ->with([
            ...self::COMPLEMENTS,
            'utilisateur:id,nom,role',
            'updater:id,nom,role'
        ])
        ->orderBy('numero_dossier_pil', 'asc')
        ->paginate($perPage, ['*'], 'page', $page);
    }

    /**
     * Récupérer les dossiers N'AYANT PAS de requête de pourvoi (dossiers PIL sans requettePourvoi)
     * Utilisé pour le formulaire d'ajout de requette pourvoi (affiche seulement dossiers disponibles)
     */
    public function getDossiersWithoutPourvoi(int $perPage = 15, int $page = 1): Paginator
    {
        $query = DossierPIL::select([
            'id',
            'numero_dossier_pil',
            'demandeur',
            'nom_defendeurs',
            'domicile_defendeurs',
            'decision_attaquee',
            'juridiction_provenance',
            'observation',
            'url_fichiers_pil',
            'est_enroller',
            'user_id',
            'updated_by',
            'created_at',
            'updated_at'
        ])
        ->whereDoesntHave('requettePourvoi')  // Filter: only dossiers that DON'T have a requettePourvoi
        ->with([
            ...self::COMPLEMENTS,
            'utilisateur:id,nom,role',
            'updater:id,nom,role'
        ])
        ->orderBy('numero_dossier_pil', 'asc');

        // ✅ Debug logging
        $totalBeforeFilter = DossierPIL::count();
        $totalAfterFilter = $query->count();

        \Log::info("🔍 Filtre getDossiersWithoutPourvoi", [
            'total_dossiers' => $totalBeforeFilter,
            'dossiers_sans_pourvoi' => $totalAfterFilter,
            'query' => $query->toSql(),
            'page' => $page,
            'per_page' => $perPage
        ]);

        return $query->paginate($perPage, ['*'], 'page', $page);
    }

    /**
     * Récupérer les dossiers ayant un mémoire ampliatif (dossiers PIL avec memoireAmpliatif)
     */
    public function getDossiersWithAmpliatif(int $perPage = 15, int $page = 1): Paginator
    {
        return DossierPIL::select([
            'id',
            'numero_dossier_pil',
            'demandeur',
            'nom_defendeurs',
            'domicile_defendeurs',
            'decision_attaquee',
            'juridiction_provenance',
            'observation',
            'url_fichiers_pil',
            'est_enroller',
            'user_id',
            'updated_by',
            'created_at',
            'updated_at'
        ])
        ->whereHas('memoireAmpliatif')  // Filter: only dossiers that have a memoireAmpliatif
        ->with([
            ...self::COMPLEMENTS,
            'utilisateur:id,nom,role',
            'updater:id,nom,role'
        ])
        ->orderBy('numero_dossier_pil', 'asc')
        ->paginate($perPage, ['*'], 'page', $page);
    }

    /**
     * Récupérer les dossiers N'AYANT PAS de mémoire ampliatif (dossiers PIL sans memoireAmpliatif)
     * Utilisé pour le formulaire d'ajout de mémoire ampliatif (affiche seulement dossiers disponibles)
     */
    public function getDossiersWithoutAmpliatif(int $perPage = 15, int $page = 1): Paginator
    {
        $query = DossierPIL::select([
            'id',
            'numero_dossier_pil',
            'demandeur',
            'nom_defendeurs',
            'domicile_defendeurs',
            'decision_attaquee',
            'juridiction_provenance',
            'observation',
            'url_fichiers_pil',
            'est_enroller',
            'user_id',
            'updated_by',
            'created_at',
            'updated_at'
        ])
        ->whereDoesntHave('memoireAmpliatif')  // Filter: only dossiers that DON'T have a memoireAmpliatif
        ->with([
            ...self::COMPLEMENTS,
            'utilisateur:id,nom,role',
            'updater:id,nom,role'
        ])
        ->orderBy('numero_dossier_pil', 'asc');

        // ✅ Debug logging
        $totalBeforeFilter = DossierPIL::count();
        $totalAfterFilter = $query->count();

        \Log::info("🔍 Filtre getDossiersWithoutAmpliatif", [
            'total_dossiers' => $totalBeforeFilter,
            'dossiers_sans_ampliatif' => $totalAfterFilter,
            'query' => $query->toSql(),
            'page' => $page,
            'per_page' => $perPage
        ]);

        return $query->paginate($perPage, ['*'], 'page', $page);
    }

    /**
     * Créer un nouveau dossier PIL (base SANS type)
     * Génère automatiquement le numéro au format "XX/YY-PIL"
     *
     * @param array $data Données du dossier (sans numero_dossier_pil)
     * @return DossierPIL Le dossier créé
     * @throws \Exception Si le numéro existe déjà et force_replace n'est pas true
     */
    public function createDossier(array $data): DossierPIL
    {
        // Supprimer le champ type s'il existe (architecture Composition, pas STI)
        unset($data['type']);

        // Extraire le flag force_replace s'il existe
        $forceReplace = (bool) ($data['force_replace'] ?? false);
        unset($data['force_replace']);

        // Traiter le fichier s'il existe
        if (isset($data['url_fichiers_pil']) && $data['url_fichiers_pil'] instanceof UploadedFile) {
            $data['url_fichiers_pil'] = $this->storeFile($data['url_fichiers_pil']);
        } else {
            // Si pas de fichier, mettre à null
            unset($data['url_fichiers_pil']);
        }

        // Générer le numéro de dossier PIL
        $numero = $this->generateNumeroDossier($forceReplace);
        $data['numero_dossier_pil'] = $numero;

        return DossierPIL::create($data);
    }

    /**
     * Stocker un fichier uploadé dans le stockage public
     *
     * @param UploadedFile $file Le fichier à stocker
     * @return string Le chemin du fichier stocké (relatif à storage/app/public)
     */
    private function storeFile(UploadedFile $file): string
    {
        // Créer un dossier pour les fichiers PIL avec un UUID unique
        $folderName = 'dossiers-pil/' . Str::uuid();

        // Générer un nom de fichier sécurisé avec timestamp
        $fileName = time() . '_' . Str::slug(pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME))
                   . '.' . $file->getClientOriginalExtension();

        \Log::info("💾 Préparation du stockage du fichier", [
            'folder_name' => $folderName,
            'file_name' => $fileName,
            'original_name' => $file->getClientOriginalName(),
            'file_size' => $file->getSize(),
            'file_mime' => $file->getMimeType()
        ]);

        try {
            // Stocker le fichier dans public/storage/dossiers-pil/{uuid}/{filename}
            $path = Storage::disk('public')->putFileAs(
                $folderName,
                $file,
                $fileName
            );

            \Log::info("✅ Fichier PIL stocké avec succès", [
                'path' => $path,
                'original_name' => $file->getClientOriginalName(),
                'size' => $file->getSize(),
                'full_path' => Storage::disk('public')->path($path),
                'exists' => Storage::disk('public')->exists($path)
            ]);

            return $path;
        } catch (\Exception $e) {
            \Log::error("❌ Erreur lors du stockage du fichier", [
                'error' => $e->getMessage(),
                'folder_name' => $folderName,
                'file_name' => $fileName,
                'trace' => $e->getTraceAsString()
            ]);
            throw $e;
        }
    }

    /**
     * Générer le numéro du dossier PIL au format "XX/YY-PIL"
     * XX = numéro séquentiel (01, 02, 03...)
     * YY = année actuelle (derniers 2 chiffres)
     *
     * @param bool $forceReplace Si true, retourne le dernier numéro même s'il existe
     * @return string Le numéro généré
     * @throws \Exception Si le numéro existe déjà et force_replace est false
     */
    private function generateNumeroDossier(bool $forceReplace = false): string
    {
        $currentYear = now()->format('y'); // 2 derniers chiffres de l'année (26 pour 2026)
        $fullYear = now()->format('Y'); // Année complète (2026)

        // Récupérer TOUS les dossiers de l'année actuelle (peu importe le format)
        $allDossiers = DossierPIL::where(function($query) use ($currentYear, $fullYear) {
            // Format nouveau: "XX/YY-PIL"
            $query->where('numero_dossier_pil', 'like', "%/{$currentYear}-PIL")
            // OU Format legacy: "PIL-YYYY-XXX"
            ->orWhere('numero_dossier_pil', 'like', "PIL-{$fullYear}-%");
        })
        ->orderBy('id', 'desc')
        ->get();

        // Extraire le plus grand numéro séquentiel (quel que soit le format)
        $lastNumber = 0;

        foreach ($allDossiers as $dossier) {
            $numero = null;

            // Essayer le format nouveau "XX/YY-PIL"
            if (preg_match('/^(\d+)\//', $dossier->numero_dossier_pil, $matches)) {
                $numero = (int) $matches[1];
            }
            // Sinon essayer le format legacy "PIL-YYYY-XXX"
            elseif (preg_match('/PIL-\d+-(\d+)$/', $dossier->numero_dossier_pil, $matches)) {
                $numero = (int) $matches[1];
            }

            // Garder le maximum trouvé
            if ($numero !== null && $numero > $lastNumber) {
                $lastNumber = $numero;
            }
        }

        // Incrémenter le numéro
        $nextNumber = $lastNumber + 1;
        $numeroFormaté = str_pad($nextNumber, 2, '0', STR_PAD_LEFT);
        $numeroDossier = "{$numeroFormaté}/{$currentYear}-PIL";

        // Vérifier si ce numéro existe déjà (dans BOTH formats)
        $existingDossierNewFormat = DossierPIL::where('numero_dossier_pil', $numeroDossier)->first();
        $existingDossierLegacyFormat = DossierPIL::where('numero_dossier_pil', 'like', "PIL-{$fullYear}-" . str_pad($nextNumber, 3, '0', STR_PAD_LEFT))->first();

        if (($existingDossierNewFormat || $existingDossierLegacyFormat) && !$forceReplace) {
            throw new \Exception("Le numéro de dossier PIL {$numeroDossier} existe déjà", 409);
        }

        \Log::info("📊 Génération du nouveau numéro PIL", [
            'dernier_numero_trouvé' => $lastNumber,
            'nouveau_numero' => $nextNumber,
            'nouveau_numero_formaté' => $numeroDossier,
            'total_dossiers_année' => count($allDossiers)
        ]);

        return $numeroDossier;
    }

    /**
     * Récupérer un dossier par ID avec TOUS ses complements
     */
    public function getDossierById(int $id): DossierPIL
    {
        return DossierPIL::with([...self::COMPLEMENTS, 'utilisateur', 'updater'])
            ->findOrFail($id);
    }

    /**
     * Mettre à jour un dossier
     */
    public function updateDossier(int $id, array $data): DossierPIL
    {
        $dossier = DossierPIL::findOrFail($id);

        // Ajouter l'ID de l'utilisateur qui effectue la mise à jour
        $data['updated_by'] = auth('api')->id();

        // Traiter le fichier s'il existe
        if (isset($data['url_fichiers_pil'])) {
            $fichier = $data['url_fichiers_pil'];

            // Debug: Log le type du fichier reçu
            \Log::info("📥 Traitement du fichier PIL", [
                'file_type' => get_class($fichier),
                'is_uploaded_file' => $fichier instanceof UploadedFile,
                'dossier_id' => $id
            ]);

            // Vérifier si c'est un fichier uploadé
            if ($fichier instanceof UploadedFile) {
                // Supprimer l'ancien fichier si existant
                if ($dossier->url_fichiers_pil) {
                    \Log::info("🗑️ Suppression de l'ancien fichier", [
                        'old_path' => $dossier->url_fichiers_pil,
                        'dossier_id' => $id
                    ]);
                    Storage::disk('public')->delete($dossier->url_fichiers_pil);
                }

                // Stocker le nouveau fichier
                $storedPath = $this->storeFile($fichier);
                $data['url_fichiers_pil'] = $storedPath;

                \Log::info("✅ Fichier PIL stocké avec succès", [
                    'stored_path' => $storedPath,
                    'dossier_id' => $id
                ]);
            } elseif (is_null($fichier)) {
                // Si explicitement null, supprimer l'ancien fichier
                if ($dossier->url_fichiers_pil) {
                    Storage::disk('public')->delete($dossier->url_fichiers_pil);
                }
                $data['url_fichiers_pil'] = null;
            } else {
                // Type inconnu - ne pas modifier le champ fichier
                \Log::warning("⚠️ Type de fichier non reconnu", [
                    'file_type' => get_class($fichier),
                    'dossier_id' => $id
                ]);
                unset($data['url_fichiers_pil']);
            }
        }

        $dossier->update($data);

        // Rafraîchir le dossier avec ses complements
        $dossier->refresh()->load(self::COMPLEMENTS);

        \Log::info("📊 Dossier PIL mis à jour", [
            'dossier_id' => $id,
            'url_fichiers_pil' => $dossier->url_fichiers_pil
        ]);

        return $dossier;
    }

    /**
     * Supprimer un dossier (cascade supprime aussi les complements)
     */
    public function deleteDossier(int $id): bool
    {
        $dossier = DossierPIL::findOrFail($id);
        return $dossier->delete();
    }

    /**
     * Enrôler un dossier
     */
    public function enrollDossier(int $id): DossierPIL
    {
        $dossier = DossierPIL::findOrFail($id);
        $dossier->update(['est_enroller' => true]);

        return $dossier->load(self::COMPLEMENTS);
    }

    /**
     * Désactiver l'enrôlement d'un dossier
     */
    public function unenrollDossier(int $id): DossierPIL
    {
        $dossier = DossierPIL::findOrFail($id);
        $dossier->update(['est_enroller' => false]);

        return $dossier->load(self::COMPLEMENTS);
    }

    /**
     * Récupérer les dossiers d'un utilisateur avec TOUS les complements
     */
    public function getDossiersByUser(int $userId, int $perPage = 15): Paginator
    {
        return DossierPIL::where('user_id', $userId)
            ->with(self::COMPLEMENTS)
            ->paginate($perPage);
    }

    /**
     * Récupérer les dossiers enrôlés avec TOUS les complements
     */
    public function getEnrolledDossiers(int $perPage = 15): Paginator
    {
        return DossierPIL::where('est_enroller', true)
            ->with(self::COMPLEMENTS)
            ->paginate($perPage);
    }

    /**
     * Compter les complements (pas par "type" qui n'existe plus)
     */
    public function countComplements(): array
    {
        return [
            'requette_pourvoi_count' => RequettePourvoi::count(),
            'memoire_ampliatif_count' => MemoireAmpliatif::count(),
            'memoire_defense_count' => MemoireDefense::count(),
            'rapport_count' => Rapport::count(),
            'dossier_connexe_count' => DossierConnexe::count(),
            'audiance_count' => Audiance::count(),
        ];
    }

    /**
     * Chercher des dossiers dans TOUS les attributs des 7 entités
     * Recherche dans DossierPIL + les 6 complements
     */
    public function search(string $query, int $perPage = 15, int $page = 1): Paginator
    {
        return DossierPIL::where('numero_dossier_pil', 'ilike', "%{$query}%")
            ->orWhere('demandeur', 'ilike', "%{$query}%")
            ->orWhere('nom_defendeurs', 'ilike', "%{$query}%")
            ->orWhereHas('requettePourvoi', function ($q) use ($query) {
                $q->where('date_depot_pourvoi', 'ilike', "%{$query}%")
                  ->orWhere('ref_notification_pourvoi', 'ilike', "%{$query}%");
            })
            ->orWhereHas('memoireAmpliatif', function ($q) use ($query) {
                $q->where('date_depot_ampliatif', 'ilike', "%{$query}%")
                  ->orWhere('numero_depot_ampliatif', 'ilike', "%{$query}%")
                  ->orWhere('ref_notification_ampliatif', 'ilike', "%{$query}%");
            })
            ->orWhereHas('memoireDefense', function ($q) use ($query) {
                $q->where('expediteur', 'ilike', "%{$query}%")
                  ->orWhere('date_depot_defense', 'ilike', "%{$query}%")
                  ->orWhere('numero_defense', 'ilike', "%{$query}%");
            })
            ->orWhereHas('rapport', function ($q) use ($query) {
                $q->where('nom_rapporteur', 'ilike', "%{$query}%")
                  ->orWhere('numero_depot_rapporteur', 'ilike', "%{$query}%");
            })
            ->orWhereHas('dossierConnexe', function ($q) use ($query) {
                $q->where('numero_dossier_connexe', 'ilike', "%{$query}%")
                  ->orWhere('ref_connexe', 'ilike', "%{$query}%")
                  ->orWhere('ref_rappel_connexe', 'ilike', "%{$query}%");
            })
            ->orWhereHas('audiance', function ($q) use ($query) {
                $q->where('date_audience', 'ilike', "%{$query}%")
                  ->orWhere('ref_audience', 'ilike', "%{$query}%")
                  ->orWhere('dispo_arret_audience', 'ilike', "%{$query}%");
            })
            ->with(array_merge(self::COMPLEMENTS, ['utilisateur:id,nom,role', 'updater:id,nom,role']))
            ->orderBy('numero_dossier_pil', 'asc')
            ->paginate($perPage, ['*'], 'page', $page);
    }

    /**
     * Filtrer les dossiers par statut d'enrôlement et dates (date unique par type)
     * Charge les 6 compléments AVEC les relations pour affichage complet
     */
    public function filterDossiers(int $perPage = 15, int $page = 1, array $filters = []): Paginator
    {
        $query = DossierPIL::select([
            'id',
            'numero_dossier_pil',
            'demandeur',
            'nom_defendeurs',
            'domicile_defendeurs',
            'decision_attaquee',
            'juridiction_provenance',
            'observation',
            'est_enroller',
            'user_id',
            'updated_by',
            'created_at',
            'updated_at'
        ])
        ->with([
            ...self::COMPLEMENTS,
            'utilisateur:id,nom,role',
            'updater:id,nom,role'
        ]);

        // Filtre par statut d'enrôlement
        if (isset($filters['status']) && in_array($filters['status'], ['enrolle', 'not_enrolle'])) {
            $query->where('est_enroller', $filters['status'] === 'enrolle');
        }

        // Filtre par date de création du dossier PIL
        if (isset($filters['created_at']) && !empty($filters['created_at'])) {
            $query->whereDate('created_at', '=', $filters['created_at']);
        }

        // Filtre par date de dépôt de Pourvoi
        if (isset($filters['date_depot_pourvoi']) && !empty($filters['date_depot_pourvoi'])) {
            $query->orWhereHas('requettePourvoi', function ($q) use ($filters) {
                $q->whereDate('date_depot_pourvoi', '=', $filters['date_depot_pourvoi']);
            });
        }

        // Filtre par date de dépôt de Mémoire Ampliatif
        if (isset($filters['date_depot_ampliatif']) && !empty($filters['date_depot_ampliatif'])) {
            $query->orWhereHas('memoireAmpliatif', function ($q) use ($filters) {
                $q->whereDate('date_depot_ampliatif', '=', $filters['date_depot_ampliatif']);
            });
        }

        // Filtre par date de dépôt de Mémoire de Défense
        if (isset($filters['date_depot_defense']) && !empty($filters['date_depot_defense'])) {
            $query->orWhereHas('memoireDefense', function ($q) use ($filters) {
                $q->whereDate('date_depot_defense', '=', $filters['date_depot_defense']);
            });
        }

        // Filtre par date de dépôt de Rapport
        if (isset($filters['date_depot_rapporteur']) && !empty($filters['date_depot_rapporteur'])) {
            $query->orWhereHas('rapport', function ($q) use ($filters) {
                $q->whereDate('date_depot_rapporteur', '=', $filters['date_depot_rapporteur']);
            });
        }

        // Filtre par date d'Audience
        if (isset($filters['date_audience']) && !empty($filters['date_audience'])) {
            $query->orWhereHas('audiance', function ($q) use ($filters) {
                $q->whereDate('date_audience', '=', $filters['date_audience']);
            });
        }

        // Trier par numéro de dossier PIL en ordre croissant
        return $query->orderBy('numero_dossier_pil', 'asc')->paginate($perPage, ['*'], 'page', $page);
    }
}
