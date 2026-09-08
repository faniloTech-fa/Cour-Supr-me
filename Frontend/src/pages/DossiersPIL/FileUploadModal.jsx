import { useState } from "react";
import { FiX, FiUpload, FiFile } from "react-icons/fi";
import api from "../../services/api";
import { useToast } from "../../components/Toast/Toast";
import { API_ROUTES } from "../../services/apiRoutes";
import "./FileUploadModal.css";

/**
 * Modal pour télécharger/remplacer un fichier PIL
 * @param {Object} props - Props du composant
 * @param {boolean} props.isOpen - État d'ouverture du modal
 * @param {number} props.dossierId - ID du dossier PIL
 * @param {function} props.onClose - Callback pour fermer le modal
 * @param {function} props.onSuccess - Callback après le succès du téléchargement
 */
export default function FileUploadModal({
  isOpen,
  dossierId,
  onClose,
  onSuccess,
}) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const { success, error: showError } = useToast();

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      // Vérifier la taille
      if (file.size > 10 * 1024 * 1024) {
        showError("Le fichier est trop volumineux. Limite: 10 MB");
        return;
      }

      // Vérifier le type - Accepter uniquement PDF, Word et Excel
      const allowedMimes = [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      ];

      if (!allowedMimes.includes(file.type)) {
        showError(
          "Type de fichier non autorisé. Acceptés: PDF, Word (.doc, .docx), Excel (.xls, .xlsx)",
        );
        return;
      }

      setSelectedFile(file);
      setFilePreview(file.name);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      showError("Veuillez sélectionner un fichier");
      return;
    }

    setLoading(true);
    try {
      console.log("📤 Upload du fichier...");
      const startTime = performance.now();

      // Créer un FormData avec le fichier
      const formData = new FormData();
      formData.append("url_fichiers_pil", selectedFile);
      // Important: Ajouter _method=PUT pour que Laravel convertisse POST en UPDATE
      formData.append("_method", "PUT");
      
      // Debug: Vérifier le contenu du FormData AVANT d'envoyer
      console.log("📋 Contenu du FormData:", {
        fileName: selectedFile.name,
        fileSize: selectedFile.size,
        fileType: selectedFile.type,
        fieldName: "url_fichiers_pil",
        dossierId: dossierId,
        formDataEntries: Array.from(formData.entries()).map(([key, value]) => ({
          key,
          valueType: value instanceof File ? `File(${value.name})` : typeof value,
          size: value instanceof File ? value.size : "N/A"
        }))
      });

      // Faire une requête POST avec _method=PUT pour que PHP accepte le multipart upload
      // Laravel va reconnaître _method=PUT et router vers le bon contrôleur
      const response = await api.post(
        API_ROUTES.DOSSIERS_PIL.UPDATE(dossierId),
        formData,
      );

      const endTime = performance.now();
      const duration = (endTime - startTime).toFixed(2);

      console.log(`✅ Fichier uploadé avec succès (${duration}ms):`, {
        fileName: selectedFile.name,
        data: response.data?.data,
      });

      success(`Fichier uploadé avec succès - ${selectedFile.name}`);

      // Call onSuccess callback to update the list
      if (onSuccess) {
        onSuccess(response.data?.data);
      }

      // Close modal immediately after upload success
      setSelectedFile(null);
      setFilePreview(null);
      onClose();
    } catch (err) {
      const errorInfo = {
        status: err.response?.status,
        message: err.message,
        responseData: err.response?.data,
      };

      console.error("❌ Erreur lors de l'upload du fichier:", errorInfo);

      if (err.response?.status === 422) {
        const validationErrors = err.response?.data?.errors;
        if (validationErrors && typeof validationErrors === "object") {
          const firstError = Object.values(validationErrors)[0];
          const errorMessage = Array.isArray(firstError)
            ? firstError[0]
            : firstError;
          showError(`Erreur: ${errorMessage}`);
        } else {
          showError("Erreur de validation du fichier");
        }
      } else {
        showError(
          err.response?.data?.message || "Erreur lors de l'upload du fichier",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setSelectedFile(null);
    setFilePreview(null);
  };

  if (!isOpen) return null;

  return (
    <div className="file-upload-modal-overlay" onClick={onClose}>
      <div
        className="file-upload-modal-container"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="file-upload-modal-header">
          <h2>
            <FiUpload /> Ajouter/Remplacer Fichier PIL
          </h2>
          <button
            className="modal-close-btn"
            onClick={onClose}
            disabled={loading}
            title="Fermer"
          >
            <FiX />
          </button>
        </div>

        {/* Body */}
        <div className="file-upload-modal-body">
          <div className="file-input-container">
            <div className="file-input-box">
              <input
                type="file"
                id="file-input"
                onChange={handleFileChange}
                disabled={loading}
                accept=".pdf,.doc,.docx,.xls,.xlsx"
                style={{ display: "none" }}
              />
              <label htmlFor="file-input" className="file-input-label">
                <FiFile size={32} />
                <p>Cliquez pour sélectionner un fichier</p>
                <span className="file-input-hint">
                  PDF, Word (.doc, .docx), Excel (.xls, .xlsx) - Max 10 MB
                </span>
              </label>
            </div>

            {/* File Preview */}
            {filePreview && (
              <div className="file-preview-box">
                <div className="file-preview-item">
                  <FiFile size={20} />
                  <div className="file-preview-info">
                    <span className="file-name">{filePreview}</span>
                  </div>
                  <button
                    type="button"
                    className="file-preview-remove"
                    onClick={handleClear}
                    disabled={loading}
                  >
                    <FiX />
                  </button>
                </div>
              </div>
            )}

            <div className="file-upload-info">
              <p>
                ℹ️ <strong>Important:</strong> Le nouveau fichier remplacera
                l'ancien s'il existe
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="file-upload-modal-actions">
          <button
            className="btn btn-outline"
            onClick={onClose}
            disabled={loading}
          >
            <FiX /> Annuler
          </button>
          <button
            className="btn btn-primary"
            onClick={handleUpload}
            disabled={loading || !selectedFile}
          >
            <FiUpload />{" "}
            {loading ? "Téléchargement en cours..." : "Télécharger"}
          </button>
        </div>
      </div>
    </div>
  );
}
