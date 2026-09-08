import api from "./api";

/**
 * Télécharger un fichier PIL depuis l'API
 * Gère correctement l'authentification et force le téléchargement
 *
 * @param {number} dossierId - ID du dossier PIL
 * @param {string} fileName - Nom du fichier pour le téléchargement (optionnel)
 * @returns {Promise<void>}
 */
export async function downloadDossierFile(dossierId, fileName = null) {
  try {
    console.log(`📥 Téléchargement du fichier pour le dossier ${dossierId}...`);

    // Faire la requête avec axios pour avoir l'authentification
    const response = await api.get(`/dossiers-pil/${dossierId}/fichier`, {
      responseType: "blob", // Important: obtenir un blob au lieu de JSON
    });

    // Créer un blob URL
    const blob = response.data;
    const url = window.URL.createObjectURL(blob);

    // Créer un lien temporaire et simuler le clic
    const link = document.createElement("a");
    link.href = url;
    
    // Si fileName n'est pas fourni, utiliser le nom du fichier depuis le header Content-Disposition
    if (!fileName) {
      const contentDisposition = response.headers['content-disposition'];
      if (contentDisposition) {
        const fileNameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
        if (fileNameMatch) {
          fileName = fileNameMatch[1];
        }
      }
    }
    
    // Utiliser un nom par défaut si rien n'est disponible
    link.download = fileName || "fichier-pil";

    document.body.appendChild(link);
    link.click();

    // Nettoyer
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    console.log(`✅ Fichier téléchargé avec succès: ${link.download}`);
  } catch (error) {
    console.error("❌ Erreur lors du téléchargement du fichier:", error);
    throw error;
  }
}

export default downloadDossierFile;
