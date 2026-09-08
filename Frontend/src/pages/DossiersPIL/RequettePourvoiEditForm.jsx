import { useState, useEffect } from "react";
import api from "../../services/api";
import { useGlobalToast } from "../../components/Toast/Toast";
import { API_ROUTES } from "../../services/apiRoutes";
import {
  FiX,
  FiSave,
  FiRotateCcw,
  FiAlertCircle,
  FiCheckCircle,
} from "react-icons/fi";
import "./DossiersPILList.css";

// Constantes de validation
const requiredFields = ["date_depot_pourvoi", "numero_notification_pourvoi"];
const fieldLabels = {
  date_depot_pourvoi: "Date Dépôt Pourvoi",
  numero_notification_pourvoi: "Numéro Notification Pourvoi",
};

/**
 * Composant RequettePourvoiEditForm - Formulaire de modification de requête de pourvoi
 * @param {Object} props - Props du composant
 * @param {boolean} props.isOpen - État d'ouverture du modal
 * @param {Object} props.requette - La requête de pourvoi à modifier
 * @param {number} props.dossierId - ID du dossier propriétaire
 * @param {function} props.onClose - Callback pour fermer le modal
 * @param {function} props.onSuccess - Callback après succès
 * @param {Object} props.toast - Objet avec fonctions success et error (du parent)
 */
export default function RequettePourvoiEditForm({
  isOpen,
  requette,
  dossierId,
  onClose,
  onSuccess,
  toast = null,
}) {
  const [formData, setFormData] = useState({
    date_depot_pourvoi: "",
    numero_notification_pourvoi: "",
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [originalData, setOriginalData] = useState({});

  // Utiliser le hook global du provider si disponible, sinon utiliser le prop du parent
  const globalToast = useGlobalToast();
  const { success, error: showError } = toast || globalToast;

  useEffect(() => {
    if (isOpen && requette) {
      // Extraire le numéro de la référence complète (REF-POURVOI-YYYY-XX)
      // Exemple: REF-POURVOI-2026-05 -> 05
      const numeroOnly = requette.ref_notification_pourvoi
        ? requette.ref_notification_pourvoi.split("-").pop()
        : "";

      const dateValue = requette.date_depot_pourvoi
        ? new Date(requette.date_depot_pourvoi).toISOString().split("T")[0]
        : "";

      const data = {
        date_depot_pourvoi: dateValue,
        numero_notification_pourvoi: numeroOnly,
      };

      setFormData(data);
      setOriginalData(data);
      setErrors({});
    }
  }, [requette, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    // Pour le numéro, accepter seulement les chiffres
    if (name === "numero_notification_pourvoi") {
      const numericValue = value.replace(/[^0-9]/g, "");
      console.log("Changed field:", name, "=", numericValue);

      setFormData((prev) => ({
        ...prev,
        [name]: numericValue,
      }));
    } else {
      console.log("Changed field:", name, "=", value);

      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }

    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const validateForm = () => {
    const newErrors = {};

    requiredFields.forEach((field) => {
      const value = formData[field];
      if (!value || (typeof value === "string" && value.trim() === "")) {
        newErrors[field] = `${fieldLabels[field]} est obligatoire`;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log("handleSubmit called", { formData, loading });

    if (!validateForm()) {
      console.warn("Validation failed");
      showError("Veuillez remplir tous les champs obligatoires");
      return;
    }

    // Use dossierId from props or fallback to requette.dossier_pil_id
    const actualDossierId = dossierId || requette?.dossier_pil_id;
    if (!actualDossierId) {
      console.error("❌ ERROR: No dossierId found");
      showError("Erreur: ID du dossier introuvable");
      return;
    }

    setLoading(true);

    try {
      console.log("Submitting form data:", formData, { actualDossierId });

      const updateData = {
        date_depot_pourvoi: formData.date_depot_pourvoi,
        numero_notification_pourvoi:
          formData.numero_notification_pourvoi.trim(),
      };

      const response = await api.put(
        API_ROUTES.DOSSIERS_PIL.UPDATE_REQUETTE_POURVOI(actualDossierId),
        updateData,
      );

      console.log("Update successful:", response.data);
      success("Requête de pourvoi mise à jour avec succès");

      if (onSuccess) {
        onSuccess(response.data?.data);
      }

      setTimeout(() => onClose(), 1500);
    } catch (err) {
      console.error("Error updating requette:", err);
      const errorInfo = {
        status: err.response?.status,
        statusText: err.response?.statusText,
        message: err.message,
        code: err.code,
        timeout: err.code === "ECONNABORTED" ? true : false,
        responseData: err.response?.data,
      };

      console.error("❌ Erreur détaillée:", errorInfo);

      if (err.response?.status === 422) {
        // Erreur de validation
        const responseMessage = err.response?.data?.message || "";
        const validationErrors = err.response?.data?.errors;

        // Check if it's a "already exists" error
        if (
          responseMessage.includes("existe déjà") ||
          (validationErrors &&
            Object.values(validationErrors)[0]?.[0]?.includes("existe déjà"))
        ) {
          showError(`⚠️ Numéro déjà utilisé\n${responseMessage}`, {
            duration: 6000,
          });
        } else if (validationErrors && typeof validationErrors === "object") {
          const firstError = Object.values(validationErrors)[0];
          const errorMessage = Array.isArray(firstError)
            ? firstError[0]
            : firstError;
          showError(`Erreur de validation: ${errorMessage}`);
        } else {
          showError(responseMessage || "Erreur de validation des données");
        }
      } else if (err.code === "ECONNABORTED") {
        showError(
          "Délai d'attente dépassé. Le serveur met trop de temps à répondre. Veuillez réessayer.",
        );
      } else if (!err.response) {
        showError("Erreur de connexion. Vérifiez votre connexion réseau.");
      } else {
        showError(
          err.response?.data?.message ||
            "Erreur lors de la mise à jour de la requête de pourvoi",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFormData(originalData);
    setErrors({});
  };

  if (!isOpen || !requette) return null;

  return (
    <div className="dossiers-pil-edit-form-overlay" onClick={onClose}>
      <div
        className="dossiers-pil-edit-form-container"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dossiers-pil-edit-form-header">
          <div className="edit-form-header-content">
            <h2>Modifier Requête de Pourvoi</h2>
            <p className="edit-form-subtitle">
              Modifiez les informations de la requête de pourvoi
            </p>
          </div>
          <button
            className="edit-form-close-btn"
            onClick={onClose}
            disabled={loading}
            title="Fermer"
          >
            <FiX />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="dossiers-pil-edit-form">
          <div className="edit-form-content">
            {/* Détails Requête Pourvoi */}
            <div className="form-section">
              <div className="section-header">
                <FiAlertCircle className="section-icon required" />
                <h3>Détails Requête Pourvoi</h3>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="date_depot_pourvoi">
                    Date Dépôt Pourvoi <span className="required">*</span>
                  </label>
                  <input
                    id="date_depot_pourvoi"
                    type="date"
                    name="date_depot_pourvoi"
                    value={formData.date_depot_pourvoi}
                    onChange={handleChange}
                    className={
                      errors.date_depot_pourvoi
                        ? "form-input error"
                        : "form-input"
                    }
                  />
                  {errors.date_depot_pourvoi && (
                    <span className="error-message">
                      {errors.date_depot_pourvoi}
                    </span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="numero_notification_pourvoi">
                    Numéro Notification Pourvoi{" "}
                    <span className="required">*</span>
                  </label>
                  <input
                    id="numero_notification_pourvoi"
                    type="text"
                    name="numero_notification_pourvoi"
                    value={formData.numero_notification_pourvoi}
                    onChange={handleChange}
                    placeholder="Ex: 01"
                    inputMode="numeric"
                    className={
                      errors.numero_notification_pourvoi
                        ? "form-input error"
                        : "form-input"
                    }
                  />
                  {errors.numero_notification_pourvoi && (
                    <span className="error-message">
                      {errors.numero_notification_pourvoi}
                    </span>
                  )}
                  <p
                    style={{
                      fontSize: "0.8rem",
                      color: "#6b7280",
                      marginTop: "4px",
                      fontStyle: "italic",
                    }}
                  >
                    Tapez seulement le numéro (ex: 01, 02, 122, etc.)
                    <br />
                    La référence complète REF-POURVOI-YYYY-XX sera générée
                    automatiquement par le système
                  </p>
                </div>
              </div>
            </div>

            {/* Info sur la modification de référence */}
            <div className="form-info">
              <FiCheckCircle className="info-icon" />
              <div className="info-content">
                <strong>À propos du numéro :</strong>
                <ul>
                  <li>
                    Entrez uniquement le numéro par exemple 01, 02, 122, etc.
                  </li>
                  <li>
                    Le système vérifiera automatiquement s'il n'existe pas déjà
                  </li>
                  <li>
                    Le format complet REF-POURVOI-YYYY-XX sera généré
                    automatiquement
                  </li>
                  <li>
                    Si le numéro existe déjà, le système vous le signalera
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleReset}
              disabled={loading}
            >
              <FiRotateCcw /> Réinitialiser
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={onClose}
              disabled={loading}
            >
              <FiX /> Annuler
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              <FiSave /> {loading ? "Mise à jour en cours..." : "Enregistrer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
