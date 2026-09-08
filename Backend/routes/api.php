<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\UtilisateurController;
use App\Http\Controllers\DossierPILController;
use App\Http\Controllers\ReclamationController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\BordereauEnvoiController;
use App\Http\Controllers\RapporteurController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

/**
 * ============================================================================
 * ROUTES D'AUTHENTIFICATION (Sans Protection JWT)
 * ============================================================================
 */
Route::prefix('auth')->name('auth.')->group(function () {
    /**
     * POST /api/auth/login
     * Login avec nom et mot de passe, retourne un JWT
     */
    Route::post('/login', [UtilisateurController::class, 'login'])
        ->name('login');

    /**
     * Routes protégées par JWT
     */
    Route::middleware('auth:api')->group(function () {
        /**
         * GET /api/auth/me
         * Récupérer le profil de l'utilisateur connecté
         */
        Route::get('/me', [UtilisateurController::class, 'me'])
            ->name('me');

        /**
         * POST /api/auth/refresh
         * Renouveler le token JWT
         */
        Route::post('/refresh', [UtilisateurController::class, 'refresh'])
            ->name('refresh');

        /**
         * POST /api/auth/logout
         * Déconnexion et invalidation du token
         */
        Route::post('/logout', [UtilisateurController::class, 'logout'])
            ->name('logout');

            // Routes for authenticated user actions (profile, password, photo)
            Route::put('/me', [UtilisateurController::class, 'updateMe']);
            Route::post('/change-password', [UtilisateurController::class, 'changePassword']);
            Route::post('/upload-profile-photo', [UtilisateurController::class, 'uploadProfilePhoto']);
    });
});

/**
 * ============================================================================
 * ROUTES UTILISATEURS (CRUD + Gestion des Rôles)
 * ============================================================================
 */
Route::prefix('utilisateurs')->name('utilisateurs.')->group(function () {
    /**
     * GET /api/utilisateurs
     * Récupérer tous les utilisateurs avec pagination
     * Query params: per_page (default: 15)
     */
    Route::get('/', [UtilisateurController::class, 'index'])
        ->name('index');

    /**
     * POST /api/utilisateurs
     * Créer un nouvel utilisateur
     * Body: nom, role, password, password_confirmation, url_photo_profile (optionnel)
     */
    Route::post('/', [UtilisateurController::class, 'store'])
        ->name('store');

    /**
     * GET /api/utilisateurs/search
     * Rechercher des utilisateurs par nom
     * Query params: query (min 2 caractères), per_page (default: 15)
     */
    Route::get('/search', [UtilisateurController::class, 'search'])
        ->name('search');

    /**
     * GET /api/utilisateurs/role
     * Filtrer les utilisateurs par rôle
     * Query params: role (requis), per_page (default: 15)
     * Roles: "Greffier", "Greffier En Chef", "PPCS", "Rapporteur"
     */
    Route::get('/role', [UtilisateurController::class, 'getByRole'])
        ->name('getByRole');

    /**
     * GET /api/utilisateurs/admins
     * Récupérer tous les administrateurs
     * Query params: per_page (default: 15)
     */
    Route::get('/admins', [UtilisateurController::class, 'getAdmins'])
        ->name('getAdmins');

    /**
     * GET /api/utilisateurs/{id}
     * Récupérer un utilisateur spécifique
     */
    Route::get('/{id}', [UtilisateurController::class, 'show'])
        ->name('show');

    /**
     * Routes protégées par JWT
     */
    Route::middleware('auth:api')->group(function () {
        /**
         * PUT /api/utilisateurs/{id}
         * Mettre à jour un utilisateur
         * Body: nom, role, password, password_confirmation (optionnel), url_photo_profile
         */
        Route::put('/{id}', [UtilisateurController::class, 'update'])
            ->name('update');

        /**
         * DELETE /api/utilisateurs/{id}
         * Supprimer un utilisateur
         */
        Route::delete('/{id}', [UtilisateurController::class, 'destroy'])
            ->name('destroy');

        /**
         * POST /api/utilisateurs/{id}/promote
         * Promouvoir un utilisateur en administrateur
         */
        Route::post('/{id}/promote', [UtilisateurController::class, 'promoteToAdmin'])
            ->name('promoteToAdmin');

        /**
         * POST /api/utilisateurs/{id}/remove-admin
         * Retirer les droits d'administrateur
         */
        Route::post('/{id}/remove-admin', [UtilisateurController::class, 'removeAdminRights'])
            ->name('removeAdminRights');
    });
});

/**
 * ============================================================================
 * ROUTES DOSSIERS PIL (Avec Protection par Rôle Greffier/Greffier En Chef)
 * ============================================================================
 *
 * ARCHITECTURE:
 * - Le DossierPIL est l'entité base
 * - Les 5 autres types (RequettePourvoi, MemoireAmpliatif, etc.) sont des COMPLÉMENTS
 *   qui sont ajoutés à un DossierPIL existant
 * - Chaque complément a sa propre table avec une clé étrangère vers dossiers_pil
 * ✅ RÉSERVÉES AU RÔLE "GREFFIER" ET "GREFFIER EN CHEF"
 */
Route::prefix('dossiers-pil')->name('dossiers-pil.')->middleware(['auth:api', 'role.greffier'])->group(function () {
    /**
     * GET /api/dossiers-pil
     * Récupérer tous les dossiers PIL avec pagination
     * Query params: per_page (default: 15)
     * Protection: Authentifié
     */
    Route::get('/', [DossierPILController::class, 'index'])
        ->name('index');

    /**
     * POST /api/dossiers-pil
     * Créer un nouveau dossier PIL BASE (sans compléments)
     * Body: numero_dossier_pil, demandeur, nom_defendeurs, domicile_defendeurs,
     *       decision_attaquee, juridiction_provenance, observation, est_enroller
     * Protection: Admin seulement
     */
    Route::post('/', [DossierPILController::class, 'store'])
        ->name('store');

    /**
     * GET /api/dossiers-pil/stats
     * Récupérer les statistiques des dossiers
     * Protection: Authentifié
     */
    Route::get('/stats', [DossierPILController::class, 'getStatistics'])
        ->name('stats');

    /**
     * GET /api/dossiers-pil/search
     * Chercher des dossiers PIL
     * Query params: query (min 2 caractères), per_page (default: 15)
     * Protection: Authentifié
     */
    Route::get('/search', [DossierPILController::class, 'search'])
        ->name('search');

    /**
     * GET /api/dossiers-pil/filter/type
     * Filtrer les dossiers par type (vérifier le type de complément présent)
     * Query params: type, per_page (default: 15)
     * Protection: Authentifié
     */
    Route::get('/filter/type', [DossierPILController::class, 'filterByType'])
        ->name('filterByType');

    /**
     * GET /api/dossiers-pil/filter/user/{userId}
     * Filtrer les dossiers par utilisateur
     * Protection: Authentifié
     */
    Route::get('/filter/user/{userId}', [DossierPILController::class, 'filterByUser'])
        ->name('filterByUser');

    /**
     * GET /api/dossiers-pil/enrolled
     * Récupérer les dossiers enrôlés
     * Query params: per_page (default: 15)
     * Protection: Authentifié
     */
    Route::get('/enrolled', [DossierPILController::class, 'getEnrolledDossiers'])
        ->name('enrolled');

    /**
     * GET /api/dossiers-pil/check-numero
     * Vérifier si un numéro de dossier exist already
     * Query params: numero
     * Response: { exists: boolean }
     * Protection: Authentifié
     */
    Route::get('/check-numero', [DossierPILController::class, 'checkNumero'])
        ->name('check-numero');

    /**
     * GET /api/dossiers-pil/{id}
     * Récupérer un dossier PIL spécifique (avec tous ses compléments)
     * Protection: Authentifié
     */
    Route::get('/{id}', [DossierPILController::class, 'show'])
        ->name('show');

    /**
     * GET /api/dossiers-pil/{id}/fichier
     * Télécharger le fichier PIL d'un dossier
     * Protection: Authentifié
     */
    Route::get('/{id}/fichier', [DossierPILController::class, 'downloadFile'])
        ->name('downloadFile');

    /**
     * DELETE /api/dossiers-pil/{id}/fichier
     * Supprimer le fichier PIL d'un dossier
     * Protection: Greffier+
     */
    Route::delete('/{id}/fichier', [DossierPILController::class, 'deleteFile'])
        ->name('deleteFile');

    /**
     * PUT /api/dossiers-pil/{id}
     * Mettre à jour un dossier PIL BASE
     * Body: demandeur, nom_defendeurs, domicile_defendeurs, decision_attaquee,
     *       juridiction_provenance, observation, est_enroller
     * Protection: Admin seulement
     */
    Route::put('/{id}', [DossierPILController::class, 'update'])
        ->name('update');

    /**
     * DELETE /api/dossiers-pil/{id}
     * Supprimer un dossier PIL (supprime aussi tous ses compléments via cascade)
     * Protection: Admin seulement
     */
    Route::delete('/{id}', [DossierPILController::class, 'destroy'])
        ->name('destroy');

    /**
     * PATCH /api/dossiers-pil/{id}/enroll
     * Enrôler un dossier
     * Protection: Admin seulement
     */
    Route::patch('/{id}/enroll', [DossierPILController::class, 'enrollDossier'])
        ->name('enroll');

    /**
     * PATCH /api/dossiers-pil/{id}/unenroll
     * Dés-enrôler un dossier
     * Protection: Admin seulement
     */
    Route::patch('/{id}/unenroll', [DossierPILController::class, 'unenrollDossier'])
        ->name('unenroll');

    // ==================== REQUETTE POURVOI COMPLEMENT ENDPOINTS ====================

    /**
     * POST /api/dossiers-pil/{id}/add-requette-pourvoi
     * Ajouter une Requête de Pourvoi à un DossierPIL existant
     * Body: date_depot_pourvoi, ref_notification_pourvoi
     * Protection: Admin seulement
     */
    Route::post('/{id}/add-requette-pourvoi', [DossierPILController::class, 'addRequettePourvoi'])
        ->name('requettes.add');

    /**
     * GET /api/dossiers-pil/{id}/requette-pourvoi
     * Récupérer la Requête de Pourvoi d'un DossierPIL
     * Protection: Authentifié
     */
    Route::get('/{id}/requette-pourvoi', [DossierPILController::class, 'getRequettePourvoi'])
        ->name('requettes.get');

    /**
     * PUT /api/dossiers-pil/{id}/requette-pourvoi
     * Mettre à jour la Requête de Pourvoi d'un DossierPIL
     * Body: date_depot_pourvoi, ref_notification_pourvoi
     * Protection: Admin seulement
     */
    Route::put('/{id}/requette-pourvoi', [DossierPILController::class, 'updateRequettePourvoi'])
        ->name('requettes.update');

    /**
     * DELETE /api/dossiers-pil/{id}/requette-pourvoi
     * Supprimer la Requête de Pourvoi d'un DossierPIL
     * Protection: Admin seulement
     */
    Route::delete('/{id}/requette-pourvoi', [DossierPILController::class, 'deleteRequettePourvoi'])
        ->name('requettes.delete');

    // ==================== MEMOIRE AMPLIATIF COMPLEMENT ENDPOINTS ====================

    /**
     * POST /api/dossiers-pil/{id}/add-memoire-ampliatif
     * Ajouter un Mémoire Ampliatif à un DossierPIL existant
     * Body: date_depot_ampliatif, numero_depot_ampliatif, ref_notification_ampliatif
     * Protection: Admin seulement
     */
    Route::post('/{id}/add-memoire-ampliatif', [DossierPILController::class, 'addMemoireAmpliatif'])
        ->name('memoires.add');

    /**
     * GET /api/dossiers-pil/{id}/memoire-ampliatif
     * Récupérer le Mémoire Ampliatif d'un DossierPIL
     * Protection: Authentifié
     */
    Route::get('/{id}/memoire-ampliatif', [DossierPILController::class, 'getMemoireAmpliatif'])
        ->name('memoires.get');

    /**
     * PUT /api/dossiers-pil/{id}/memoire-ampliatif
     * Mettre à jour le Mémoire Ampliatif d'un DossierPIL
     * Body: date_depot_ampliatif, numero_depot_ampliatif, ref_notification_ampliatif
     * Protection: Admin seulement
     */
    Route::put('/{id}/memoire-ampliatif', [DossierPILController::class, 'updateMemoireAmpliatif'])
        ->name('memoires.update');

    /**
     * DELETE /api/dossiers-pil/{id}/memoire-ampliatif
     * Supprimer le Mémoire Ampliatif d'un DossierPIL
     * Protection: Admin seulement
     */
    Route::delete('/{id}/memoire-ampliatif', [DossierPILController::class, 'deleteMemoireAmpliatif'])
        ->name('memoires.delete');

    // ==================== MEMOIRE DEFENSE COMPLEMENT ENDPOINTS ====================

    /**
     * POST /api/dossiers-pil/{id}/add-memoire-defense
     * Ajouter un Mémoire de Défense à un DossierPIL existant
     * Body: expediteur, date_depot_defense, numero_defense
     * Protection: Admin seulement
     */
    Route::post('/{id}/add-memoire-defense', [DossierPILController::class, 'addMemoireDefense'])
        ->name('memoires-defense.add');

    /**
     * GET /api/dossiers-pil/{id}/memoire-defense
     * Récupérer le Mémoire de Défense d'un DossierPIL
     * Protection: Authentifié
     */
    Route::get('/{id}/memoire-defense', [DossierPILController::class, 'getMemoireDefense'])
        ->name('memoires-defense.get');

    /**
     * PUT /api/dossiers-pil/{id}/memoire-defense
     * Mettre à jour le Mémoire de Défense d'un DossierPIL
     * Body: expediteur, date_depot_defense, numero_defense
     * Protection: Admin seulement
     */
    Route::put('/{id}/memoire-defense', [DossierPILController::class, 'updateMemoireDefense'])
        ->name('memoires-defense.update');

    /**
     * DELETE /api/dossiers-pil/{id}/memoire-defense
     * Supprimer le Mémoire de Défense d'un DossierPIL
     * Protection: Admin seulement
     */
    Route::delete('/{id}/memoire-defense', [DossierPILController::class, 'deleteMemoireDefense'])
        ->name('memoires-defense.delete');

    // ==================== RAPPORT COMPLEMENT ENDPOINTS ====================

    /**
     * POST /api/dossiers-pil/{id}/add-rapport
     * Ajouter un Rapport à un DossierPIL existant
     * Body: date_designation_rapporteur, nom_rapporteur, date_depot_rapporteur,
     *       numero_depot_rapporteur, url_fichier_rapport (file), est_envoye_au_rapporteur
     * Protection: Admin seulement
     */
    Route::post('/{id}/add-rapport', [DossierPILController::class, 'addRapport'])
        ->name('rapports.add');

    /**
     * GET /api/dossiers-pil/{id}/rapport
     * Récupérer le Rapport d'un DossierPIL
     * Protection: Authentifié
     */
    Route::get('/{id}/rapport', [DossierPILController::class, 'getRapport'])
        ->name('rapports.get');

    /**
     * PUT /api/dossiers-pil/{id}/rapport
     * Mettre à jour le Rapport d'un DossierPIL
     * Body: date_designation_rapporteur, nom_rapporteur, date_depot_rapporteur,
     *       numero_depot_rapporteur, url_fichier_rapport (file), est_envoye_au_rapporteur
     * Protection: Admin seulement
     */
    Route::put('/{id}/rapport', [DossierPILController::class, 'updateRapport'])
        ->name('rapports.update');

    /**
     * DELETE /api/dossiers-pil/{id}/rapport
     * Supprimer le Rapport d'un DossierPIL
     * Protection: Admin seulement
     */
    Route::delete('/{id}/rapport', [DossierPILController::class, 'deleteRapport'])
        ->name('rapports.delete');

    // ==================== DOSSIER CONNEXE COMPLEMENT ENDPOINTS ====================

    /**
     * POST /api/dossiers-pil/{id}/add-dossier-connexe
     * Ajouter un Dossier Connexe à un DossierPIL existant
     * Body: est_connexe, numero_dossier_connexe, ref_connexe, dispo_arret_connexe, ref_rappel_connexe
     * Protection: Admin seulement
     */
    Route::post('/{id}/add-dossier-connexe', [DossierPILController::class, 'addDossierConnexe'])
        ->name('dossiers-connexes.add');

    /**
     * GET /api/dossiers-pil/{id}/dossier-connexe
     * Récupérer le Dossier Connexe d'un DossierPIL
     * Protection: Authentifié
     */
    Route::get('/{id}/dossier-connexe', [DossierPILController::class, 'getDossierConnexe'])
        ->name('dossiers-connexes.get');

    /**
     * PUT /api/dossiers-pil/{id}/dossier-connexe
     * Mettre à jour le Dossier Connexe d'un DossierPIL
     * Body: est_connexe, numero_dossier_connexe, ref_connexe, dispo_arret_connexe, ref_rappel_connexe
     * Protection: Admin seulement
     */
    Route::put('/{id}/dossier-connexe', [DossierPILController::class, 'updateDossierConnexe'])
        ->name('dossiers-connexes.update');

    /**
     * DELETE /api/dossiers-pil/{id}/dossier-connexe
     * Supprimer le Dossier Connexe d'un DossierPIL
     * Protection: Admin seulement
     */
    Route::delete('/{id}/dossier-connexe', [DossierPILController::class, 'deleteDossierConnexe'])
        ->name('dossiers-connexes.delete');

    // ==================== AUDIENCE COMPLEMENT ENDPOINTS ====================

    /**
     * POST /api/dossiers-pil/{id}/add-audience
     * Ajouter une Audience à un DossierPIL existant
     * Body: date_audience, ref_audience, dispo_arret_audience
     * Protection: Admin seulement
     */
    Route::post('/{id}/add-audience', [DossierPILController::class, 'addAudiance'])
        ->name('audiences.add');

    /**
     * GET /api/dossiers-pil/{id}/audience
     * Récupérer l'Audience d'un DossierPIL
     * Protection: Authentifié
     */
    Route::get('/{id}/audience', [DossierPILController::class, 'getAudiance'])
        ->name('audiences.get');

    /**
     * PUT /api/dossiers-pil/{id}/audience
     * Mettre à jour l'Audience d'un DossierPIL
     * Body: date_audience, ref_audience, dispo_arret_audience
     * Protection: Admin seulement
     */
    Route::put('/{id}/audience', [DossierPILController::class, 'updateAudiance'])
        ->name('audiences.update');

    /**
     * DELETE /api/dossiers-pil/{id}/audience
     * Supprimer l'Audience d'un DossierPIL
     * Protection: Admin seulement
     */
    Route::delete('/{id}/audience', [DossierPILController::class, 'deleteAudiance'])
        ->name('audiences.delete');
});

/**
 * ============================================================================
 * ROUTES RECLAMATIONS (CRUD + Recherche + Statistiques)
 * ✅ RÉSERVÉES AU RÔLE "GREFFIER"
 * ============================================================================
 */
Route::prefix('reclamations')->name('reclamations.')->middleware(['auth:api', 'role.greffier'])->group(function () {
    /**
     * GET /api/reclamations
     * Récupérer toutes les réclamations avec pagination
     * Query params: per_page (default: 15)
     */
    Route::get('/', [ReclamationController::class, 'index'])
        ->name('index');

    /**
     * GET /api/reclamations/stats
     * Récupérer les statistiques globales des réclamations
     */
    Route::get('/stats', [ReclamationController::class, 'getStats'])
        ->name('stats');

    /**
     * GET /api/reclamations/stats/by-dossier
     * Récupérer les statistiques des réclamations par dossier
     */
    Route::get('/stats/by-dossier', [ReclamationController::class, 'getStatsByDossier'])
        ->name('stats.by-dossier');

    /**
     * GET /api/reclamations/search
     * Rechercher des réclamations par numéro ou destinataire
     * Query params: query (requis), per_page (default: 15)
     */
    Route::get('/search', [ReclamationController::class, 'search'])
        ->name('search');

    /**
     * GET /api/reclamations/filter/destinataire
     * Filtrer les réclamations par destinataire
     * Query params: destinataire (requis), per_page (default: 15)
     */
    Route::get('/filter/destinataire', [ReclamationController::class, 'filterByDestinataire'])
        ->name('filter.destinataire');

    /**
     * POST /api/reclamations
     * Créer une nouvelle réclamation
     * Body: numero_reclamation, destinataire, url_fichier_reclamation (optionnel), dossier_pil_id
     */
    Route::post('/', [ReclamationController::class, 'store'])
        ->name('store');

    /**
     * GET /api/reclamations/{id}
     * Récupérer une réclamation spécifique
     */
    Route::get('/{id}', [ReclamationController::class, 'show'])
        ->name('show');

    /**
     * PUT /api/reclamations/{id}
     * Mettre à jour une réclamation
     * Body: numero_reclamation (optionnel), destinataire (optionnel), url_fichier_reclamation (optionnel)
     */
    Route::put('/{id}', [ReclamationController::class, 'update'])
        ->name('update');

    /**
     * DELETE /api/reclamations/{id}
     * Supprimer une réclamation
     * Protection: Admin seulement
     */
    Route::delete('/{id}', [ReclamationController::class, 'destroy'])
        ->name('destroy');
});

/**
 * ============================================================================
 * ROUTES RECLAMATIONS PAR DOSSIER
 * ✅ RÉSERVÉES AU RÔLE "GREFFIER"
 * ============================================================================
 */
Route::get('/dossiers/{dossierId}/reclamations', [ReclamationController::class, 'getByDossier'])
    ->name('reclamations.by-dossier')
    ->middleware(['auth:api', 'role.greffier']);

/**
 * ============================================================================
 * ROUTES NOTIFICATIONS (CRUD + Recherche + Statistiques)
 * ✅ RÉSERVÉES AU RÔLE "GREFFIER"
 * ============================================================================
 */
Route::prefix('notifications')->name('notifications.')->middleware(['auth:api', 'role.greffier'])->group(function () {
    /**
     * GET /api/notifications
     * Récupérer toutes les notifications avec pagination
     * Query params: per_page (default: 15)
     */
    Route::get('/', [NotificationController::class, 'index'])
        ->name('index');

    /**
     * GET /api/notifications/stats
     * Récupérer les statistiques des notifications par statut
     */
    Route::get('/stats', [NotificationController::class, 'getStats'])
        ->name('stats');

    /**
     * GET /api/notifications/search
     * Rechercher des notifications
     * Query params: query (requis), per_page (default: 15)
     */
    Route::get('/search', [NotificationController::class, 'search'])
        ->name('search');

    /**
     * GET /api/notifications/statut/{statut}
     * Filtrer les notifications par statut
     * Statuts: en_attente, envoyee, recue, rejetee
     */
    Route::get('/statut/{statut}', [NotificationController::class, 'getByStatut'])
        ->name('filter.statut');

    /**
     * POST /api/notifications
     * Créer une nouvelle notification
     */
    Route::post('/', [NotificationController::class, 'store'])
        ->name('store');

    /**
     * GET /api/notifications/{id}
     * Récupérer une notification spécifique
     */
    Route::get('/{id}', [NotificationController::class, 'show'])
        ->name('show');

    /**
     * PUT /api/notifications/{id}
     * Mettre à jour une notification
     */
    Route::put('/{id}', [NotificationController::class, 'update'])
        ->name('update');

    /**
     * PATCH /api/notifications/{id}/statut
     * Changer le statut d'une notification
     */
    Route::patch('/{id}/statut', [NotificationController::class, 'changeStatut'])
        ->name('change-status');

    /**
     * DELETE /api/notifications/{id}
     * Supprimer une notification
     */
    Route::delete('/{id}', [NotificationController::class, 'destroy'])
        ->name('destroy');

    /**
     * POST /api/notifications/{id}/bordereaux
     * Associer des bordereaux à une notification
     * Body: bordereau_ids (array)
     */
    Route::post('/{id}/bordereaux', [NotificationController::class, 'attachBordereaux'])
        ->name('attach-bordereaux');
});

/**
 * ============================================================================
 * ROUTES NOTIFICATIONS PAR DOSSIER
 * ✅ RÉSERVÉES AU RÔLE "GREFFIER"
 * ============================================================================
 */
Route::get('/dossiers/{dossierId}/notifications', [NotificationController::class, 'getByDossier'])
    ->name('notifications.by-dossier')
    ->middleware(['auth:api', 'role.greffier']);

/**
 * ============================================================================
 * ROUTES BORDEREAUX (Envoi)
 * ✅ RÉSERVÉES AUX RÔLES "GREFFIER", "GREFFIER EN CHEF", "PPCS"
 * ============================================================================
 */
Route::prefix('bordereaux')->middleware(['auth:api', 'role.greffiers.ppcs'])->group(function () {
    /**
     * GET /api/bordereaux
     * Récupérer tous les bordereaux avec pagination
     */
    Route::get('/', [BordereauEnvoiController::class, 'index'])
        ->name('bordereaux.index');

    /**
     * POST /api/bordereaux
     * Créer un nouveau bordereau
     * Body: numero_bordereau, rang, designation, nombre, observation, dossier_pil_id, rapporteur_id, notification_id
     */
    Route::post('/', [BordereauEnvoiController::class, 'store'])
        ->name('bordereaux.store');

    /**
     * GET /api/bordereaux/stats
     * Récupérer les statistiques des bordereaux (total, signed_gec, sent_ppcs, with_rapporteur)
     */
    Route::get('/stats', [BordereauEnvoiController::class, 'getStats'])
        ->name('bordereaux.stats');

    /**
     * GET /api/bordereaux/search
     * Rechercher des bordereaux par numero ou designation
     * Query params: query, per_page
     */
    Route::get('/search', [BordereauEnvoiController::class, 'search'])
        ->name('bordereaux.search');

    /**
     * GET /api/bordereaux/signer
     * Récupérer les bordereaux signés par le GEC
     */
    Route::get('/signer', [BordereauEnvoiController::class, 'getSignedByGEC'])
        ->name('bordereaux.signed');

    /**
     * GET /api/bordereaux/envoye
     * Récupérer les bordereaux envoyés via PPCS
     */
    Route::get('/envoye', [BordereauEnvoiController::class, 'getSentViaPPCS'])
        ->name('bordereaux.sent');

    /**
     * GET /api/bordereaux/{id}
     * Récupérer un bordereau spécifique
     */
    Route::get('/{id}', [BordereauEnvoiController::class, 'show'])
        ->name('bordereaux.show');

    /**
     * PUT /api/bordereaux/{id}
     * Mettre à jour un bordereau
     */
    Route::put('/{id}', [BordereauEnvoiController::class, 'update'])
        ->name('bordereaux.update');

    /**
     * PATCH /api/bordereaux/{id}/signer-gec
     * Signer un bordereau par le GEC
     */
    Route::patch('/{id}/signer-gec', [BordereauEnvoiController::class, 'signerGEC'])
        ->name('bordereaux.sign-gec');

    /**
     * PATCH /api/bordereaux/{id}/envoyer-ppcs
     * Envoyer un bordereau via PPCS
     */
    Route::patch('/{id}/envoyer-ppcs', [BordereauEnvoiController::class, 'envoyerPPCS'])
        ->name('bordereaux.send-ppcs');

    /**
     * PATCH /api/bordereaux/{id}/assigner-rapporteur
     * Assigner un rapporteur à un bordereau
     * Body: rapporteur_id
     */
    Route::patch('/{id}/assigner-rapporteur', [BordereauEnvoiController::class, 'assignerRapporteur'])
        ->name('bordereaux.assign-rapporteur');

    /**
     * DELETE /api/bordereaux/{id}
     * Supprimer un bordereau
     */
    Route::delete('/{id}', [BordereauEnvoiController::class, 'destroy'])
        ->name('bordereaux.destroy');
});

/**
 * ============================================================================
 * ROUTES BORDEREAUX PAR DOSSIER
 * ✅ RÉSERVÉES AUX RÔLES "GREFFIER", "GREFFIER EN CHEF", "PPCS"
 * ============================================================================
 */
Route::get('/dossiers/{dossierId}/bordereaux', [BordereauEnvoiController::class, 'getByDossier'])
    ->name('bordereaux.by-dossier')
    ->middleware(['auth:api', 'role.greffiers.ppcs']);

/**
 * ============================================================================
 * ROUTES RAPPORTEURS
 * ✅ RÉSERVÉES AU RÔLE "PPCS"
 * ============================================================================
 */
Route::prefix('rapporteurs')->middleware(['auth:api', 'role.ppcs'])->group(function () {
    /**
     * GET /api/rapporteurs
     * Récupérer tous les rapporteurs avec pagination
     */
    Route::get('/', [RapporteurController::class, 'index'])
        ->name('rapporteurs.index');

    /**
     * POST /api/rapporteurs
     * Créer un nouveau rapporteur
     * Body: nom_rapporteur, nom_designateur, photo_rapporteur, im_rapporteur
     */
    Route::post('/', [RapporteurController::class, 'store'])
        ->name('rapporteurs.store');

    /**
     * GET /api/rapporteurs/stats
     * Récupérer les statistiques des rapporteurs
     */
    Route::get('/stats', [RapporteurController::class, 'getStats'])
        ->name('rapporteurs.stats');

    /**
     * GET /api/rapporteurs/search
     * Rechercher des rapporteurs par nom ou im
     * Query params: query, per_page
     */
    Route::get('/search', [RapporteurController::class, 'search'])
        ->name('rapporteurs.search');

    /**
     * GET /api/rapporteurs/top
     * Récupérer les top rapporteurs
     */
    Route::get('/top', [RapporteurController::class, 'getTopRapporteurs'])
        ->name('rapporteurs.top');

    /**
     * GET /api/rapporteurs/{id}
     * Récupérer un rapporteur spécifique
     */
    Route::get('/{id}', [RapporteurController::class, 'show'])
        ->name('rapporteurs.show');

    /**
     * PUT /api/rapporteurs/{id}
     * Mettre à jour un rapporteur
     */
    Route::put('/{id}', [RapporteurController::class, 'update'])
        ->name('rapporteurs.update');

    /**
     * DELETE /api/rapporteurs/{id}
     * Supprimer un rapporteur
     */
    Route::delete('/{id}', [RapporteurController::class, 'destroy'])
        ->name('rapporteurs.destroy');

    /**
     * GET /api/rapporteurs/{id}/bordereaux
     * Récupérer les bordereaux assignés à un rapporteur
     */
    Route::get('/{id}/bordereaux', [RapporteurController::class, 'getBordereaux'])
        ->name('rapporteurs.bordereaux');
});

/**
 * ============================================================================
 * FALLBACK ROUTE
 * ============================================================================
 */
Route::fallback(function () {
    return response()->json([
        'message' => 'Route not found',
        'status' => 404,
    ], 404);
});
