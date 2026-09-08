/**
 * Configuration centralisée des routes API
 * À utiliser avec l'instance axios (api.js)
 */

export const API_ROUTES = {
  // Authentification
  AUTH: {
    LOGIN: "/auth/login",
    LOGOUT: "/auth/logout",
    REFRESH: "/auth/refresh",
    ME: "/auth/me",
    UPDATE: "/auth/me",
    CHANGE_PASSWORD: "/auth/change-password",
    UPLOAD_PROFILE_PHOTO: "/auth/upload-profile-photo",
  },

  // Utilisateurs
  UTILISATEURS: {
    // CRUD Utilisateurs
    LIST: "/utilisateurs",
    GET: (id) => `/utilisateurs/${id}`,
    CREATE: "/utilisateurs",
    UPDATE: (id) => `/utilisateurs/${id}`,
    DELETE: (id) => `/utilisateurs/${id}`,

    // Recherche & filtrage
    // Example search endpoint (GET): `/utilisateurs/search?query=jean&per_page=10`
    SEARCH: "/utilisateurs/search",
    // Helper to build a search URL with query and optional per_page
    SEARCH_QUERY: (query, perPage = 10) =>
      `/utilisateurs/search?query=${encodeURIComponent(query)}&per_page=${perPage}`,

    // Filtrer par rôle (query param `role`)
    // Example: `/utilisateurs/role?role=Greffier&per_page=10`
    ROLE: "/utilisateurs/role",
    // Helper to build a role filter URL
    ROLE_FILTER: (role, perPage = 10) =>
      `/utilisateurs/role?role=${encodeURIComponent(role)}&per_page=${perPage}`,

    // Administrateurs
    // Liste des administrateurs paginée: `/utilisateurs/admins?per_page=10`
    ADMINS: "/utilisateurs/admins",
    ADMINS_PAGE: (perPage = 10) => `/utilisateurs/admins?per_page=${perPage}`,

    // Actions d'administration
    // Promouvoir un utilisateur en administrateur: POST `/utilisateurs/{id}/promote`
    PROMOTE: (id) => `/utilisateurs/${id}/promote`,
    // Retirer les droits d'administrateur: POST `/utilisateurs/{id}/remove-admin`
    REMOVE_ADMIN: (id) => `/utilisateurs/${id}/remove-admin`,
  },

  // Notifications
  NOTIFICATIONS: {
    LIST: "/notifications",
    GET: (id) => `/notifications/${id}`,
    CREATE: "/notifications",
    UPDATE: (id) => `/notifications/${id}`,
    DELETE: (id) => `/notifications/${id}`,
    BY_DOSSIER: (dossierId) => `/dossiers/${dossierId}/notifications`,
  },

  // Reclamations
  RECLAMATIONS: {
    LIST: "/reclamations",
    GET: (id) => `/reclamations/${id}`,
    CREATE: "/reclamations",
    UPDATE: (id) => `/reclamations/${id}`,
    DELETE: (id) => `/reclamations/${id}`,
    BY_DOSSIER: (dossierId) => `/dossiers/${dossierId}/reclamations`,
  },

  // DossierPIL
  DOSSIERS_PIL: {
    // CRUD principal
    LIST: "/dossiers-pil",
    GET: (id) => `/dossiers-pil/${id}`,
    CREATE: "/dossiers-pil",
    UPDATE: (id) => `/dossiers-pil/${id}`,
    DELETE: (id) => `/dossiers-pil/${id}`,

    // Vérification de numéro
    CHECK_NUMERO: (numero) =>
      `/dossiers-pil/check-numero?numero=${encodeURIComponent(numero)}`,

    // Fichiers
    DOWNLOAD_FILE: (id) => `/dossiers-pil/${id}/fichier`,
    DELETE_FILE: (id) => `/dossiers-pil/${id}/fichier`,

    // Recherche et filtrage
    SEARCH: "/dossiers-pil/search",
    STATS: "/dossiers-pil/stats",
    FILTER_TYPE: "/dossiers-pil/filter/type",
    FILTER_USER: (userId) => `/dossiers-pil/filter/user/${userId}`,

    // Enrôlement
    ENROLL: (id) => `/dossiers-pil/${id}/enroll`,
    UNENROLL: (id) => `/dossiers-pil/${id}/unenroll`,
    ENROLLED: "/dossiers-pil/enrolled",

    // Requette Pourvoi
    ADD_REQUETTE_POURVOI: (id) => `/dossiers-pil/${id}/add-requette-pourvoi`,
    GET_REQUETTE_POURVOI: (id) => `/dossiers-pil/${id}/requette-pourvoi`,
    UPDATE_REQUETTE_POURVOI: (id) => `/dossiers-pil/${id}/requette-pourvoi`,
    DELETE_REQUETTE_POURVOI: (id) => `/dossiers-pil/${id}/requette-pourvoi`,

    // Mémoire Ampliatif
    ADD_MEMOIRE_AMPLIATIF: (id) => `/dossiers-pil/${id}/add-memoire-ampliatif`,
    GET_MEMOIRE_AMPLIATIF: (id) => `/dossiers-pil/${id}/memoire-ampliatif`,
    UPDATE_MEMOIRE_AMPLIATIF: (id) => `/dossiers-pil/${id}/memoire-ampliatif`,
    DELETE_MEMOIRE_AMPLIATIF: (id) => `/dossiers-pil/${id}/memoire-ampliatif`,

    // Mémoire Défense
    ADD_MEMOIRE_DEFENSE: (id) => `/dossiers-pil/${id}/add-memoire-defense`,
    GET_MEMOIRE_DEFENSE: (id) => `/dossiers-pil/${id}/memoire-defense`,
    UPDATE_MEMOIRE_DEFENSE: (id) => `/dossiers-pil/${id}/memoire-defense`,
    DELETE_MEMOIRE_DEFENSE: (id) => `/dossiers-pil/${id}/memoire-defense`,

    // Rapport
    ADD_RAPPORT: (id) => `/dossiers-pil/${id}/add-rapport`,
    GET_RAPPORT: (id) => `/dossiers-pil/${id}/rapport`,
    UPDATE_RAPPORT: (id) => `/dossiers-pil/${id}/rapport`,
    DELETE_RAPPORT: (id) => `/dossiers-pil/${id}/rapport`,

    // Dossier Connexe
    ADD_DOSSIER_CONNEXE: (id) => `/dossiers-pil/${id}/add-dossier-connexe`,
    GET_DOSSIER_CONNEXE: (id) => `/dossiers-pil/${id}/dossier-connexe`,
    UPDATE_DOSSIER_CONNEXE: (id) => `/dossiers-pil/${id}/dossier-connexe`,
    DELETE_DOSSIER_CONNEXE: (id) => `/dossiers-pil/${id}/dossier-connexe`,

    // Audience
    ADD_AUDIENCE: (id) => `/dossiers-pil/${id}/add-audience`,
    GET_AUDIENCE: (id) => `/dossiers-pil/${id}/audience`,
    UPDATE_AUDIENCE: (id) => `/dossiers-pil/${id}/audience`,
    DELETE_AUDIENCE: (id) => `/dossiers-pil/${id}/audience`,
  },

  // Rapporteurs
  RAPPORTEURS: {
    LIST: "/rapporteurs",
    GET: (id) => `/rapporteurs/${id}`,
    CREATE: "/rapporteurs",
    UPDATE: (id) => `/rapporteurs/${id}`,
    DELETE: (id) => `/rapporteurs/${id}`,
    BY_DOSSIER: (dossierId) => `/dossiers/${dossierId}/rapporteurs`,
  },

  // Bordereaux
  BORDEREAUX: {
    LIST: "/bordereaux",
    GET: (id) => `/bordereaux/${id}`,
    CREATE: "/bordereaux",
    UPDATE: (id) => `/bordereaux/${id}`,
    DELETE: (id) => `/bordereaux/${id}`,
    SEARCH: "/bordereaux/search",
    BY_DOSSIER: (dossierId) => `/dossiers/${dossierId}/bordereaux`,
    SIGN: (id) => `/bordereaux/${id}/sign`,
    SEND: (id) => `/bordereaux/${id}/send`,
    STATS: "/bordereaux/stats",
  },
};

export default API_ROUTES;
