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
const requiredFields = ["date_depot_ampliatif", "numero_depot_ampliatif"];
const fieldLabels = {
  date_depot_ampliatif: "Date Dépôt Mémoire Ampliatif",
  numero_depot_ampliatif: "Numéro Dépôt Ampliatif",
};

/**
 * Composant MemoireAmpliatifEditForm - Formulaire de modification de mémoire ampliatif
 * @param {Object} props - Props du composant
 * @param {boolean} props.isOpen - État d'ouverture du modal
 * @param {Object} props.memoire - Le mémoire ampliatif à modifier
 * @param {number} props.dossierId - ID du dossier propriétaire
 * @param {function} props.onClose - Callback pour fermer le modal
 * @param {function} props.onSuccess - Callback après succès
 * @param {Object} props.toast - Objet avec fonctions success et error (du parent)
 */
export default function MemoireAmpliatifEditForm({
  isOpen,
  memoire,
  dossierId,
  onClose,
  onSuccess,
  toast = null,
}) {
  const [formData, setFormData] = useState({
    date_depot_ampliatif: "",
    numero_depot_ampliatif: "", // Format complet: XX/YYYY-AMPLIATIF
    ref_notification_ampliatif: "", // Format complet: REF-AMP-XX
    generer_ref_notification: false,

    // Champs d'entrée simplifiés (juste les nombres)
    numero_input: "", // Juste le nombre: 02, 152, etc.
    ref_notification_input: "", // Juste le nombre: 02, 152, etc.
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [originalData, setOriginalData] = useState({});

  // Utiliser le hook global du provider si disponible, sinon utiliser le prop du parent
  const globalToast = useGlobalToast();
  const { success, error: showError } = toast || globalToast;

  useEffect(() => {
    if (isOpen && memoire) {
      const dateValue = memoire.date_depot_ampliatif
        ? new Date(memoire.date_depot_ampliatif).toISOString().split("T")[0]
        : "";

      // Extraire la séquence du numéro complet
      // Par exemple: "02/2026-AMPLIATIF" → "02"
      let numeroInput = "";
      if (memoire.numero_depot_ampliatif) {
        const match = memoire.numero_depot_ampliatif.match(/^(\d+)\//);
        numeroInput = match ? match[1] : "";
      }

      // Extraire la séquence de la référence notification
      // Par exemple: "REF-AMP-02" → "02"
      let refNotificationInput = "";
      if (memoire.ref_notification_ampliatif) {
        const match = memoire.ref_notification_ampliatif.match(/-(\d+)$/);
        refNotificationInput = match ? match[1] : "";
      }

      const data = {
        date_depot_ampliatif: dateValue,
        numero_depot_ampliatif: memoire.numero_depot_ampliatif || "",
        ref_notification_ampliatif: memoire.ref_notification_ampliatif || "",
        generer_ref_notification: !!memoire.ref_notification_ampliatif,
        numero_input: numeroInput,
        ref_notification_input: refNotificationInput,
      };

      setFormData(data);
      setOriginalData(data);
      setErrors({});
    }
  }, [memoire, isOpen]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const currentYear = new Date().getFullYear();

    if (name === "generer_ref_notification") {
      setFormData((prev) => ({
        ...prev,
        generer_ref_notification: checked,
      }));
    } else if (name === "numero_input") {
      // Auto-compléter le numéro complet au format XX/YYYY-AMPLIATIF
      const formattedNumero = value
        ? `${String(value).padStart(2, "0")}/${currentYear}-AMPLIATIF`
        : "";
      setFormData((prev) => ({
        ...prev,
        numero_input: value,
        numero_depot_ampliatif: formattedNumero,
      }));
    } else if (name === "ref_notification_input") {
      // Auto-compléter la référence notification au format REF-AMP-XX
      const formattedRef = value
        ? `REF-AMP-${String(value).padStart(2, "0")}`
        : "";
      setFormData((prev) => ({
        ...prev,
        ref_notification_input: value,
        ref_notification_ampliatif: formattedRef,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }

    // Clear error for this field
    if (errors[name] || errors[`${name}_input`]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        delete newErrors[`${name}_input`];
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

    // Use dossierId from props or fallback to memoire.dossier_pil_id
    const actualDossierId = dossierId || memoire?.dossier_pil_id;
    if (!actualDossierId) {
      console.error("❌ ERROR: No dossierId found");
      showError("Erreur: ID du dossier introuvable");
      return;
    }

    setLoading(true);

    try {
      console.log("Submitting form data:", formData, { actualDossierId });

      const updateData = {
        date_depot_ampliatif: formData.date_depot_ampliatif,
        numero_depot_ampliatif: formData.numero_depot_ampliatif.trim(),
      };

      // Vérifier si le numéro a changé
      // Si c'est le même, envoyer un flag pour ignorer la validation unique
      const numeroChanged =
        formData.numero_depot_ampliatif !== originalData.numero_depot_ampliatif;
      if (!numeroChanged) {
        // Le numéro n'a pas changé, envoyer un flag pour ignorer la validation unique
        updateData.skip_unique_validation_numero = true;
        console.log("✅ Numéro inchangé - Skip unique validation");
      }

      // Ajouter la référence notification si l'utilisateur a coché la checkbox
      if (
        formData.generer_ref_notification &&
        formData.ref_notification_ampliatif
      ) {
        updateData.ref_notification_ampliatif =
          formData.ref_notification_ampliatif;
      }

      const response = await api.put(
        API_ROUTES.DOSSIERS_PIL.UPDATE_MEMOIRE_AMPLIATIF(actualDossierId),
        updateData,
      );

      console.log("Update successful:", response.data);

      // Récupérer le dossier complet avec le mémoire mis à jour
      const dossierResponse = await api.get(`/dossiers-pil/${actualDossierId}`);
      const completeDossier = dossierResponse.data?.data;

      success("Mémoire ampliatif mis à jour avec succès");

      if (onSuccess) {
        // Passer le dossier complet avec le mémoire au callback
        onSuccess(completeDossier);
      }

      setTimeout(() => onClose(), 1500);
    } catch (err) {
      console.error("Error updating memoire:", err);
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
            "Erreur lors de la mise à jour du mémoire ampliatif",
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

  if (!isOpen || !memoire) return null;

  return (
    <div className="dossiers-pil-edit-form-overlay" onClick={onClose}>
      <div
        className="dossiers-pil-edit-form-container"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dossiers-pil-edit-form-header">
          <div className="edit-form-header-content">
            <h2>Modifier Mémoire Ampliatif</h2>
            <p className="edit-form-subtitle">
              Modifiez les informations du mémoire ampliatif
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
            {/* Détails Mémoire Ampliatif */}
            <div className="form-section">
              <div className="section-header">
                <FiAlertCircle className="section-icon required" />
                <h3>Détails Mémoire Ampliatif</h3>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="date_depot_ampliatif">
                    Date Dépôt Mémoire Ampliatif{" "}
                    <span className="required">*</span>
                  </label>
                  <input
                    id="date_depot_ampliatif"
                    type="date"
                    name="date_depot_ampliatif"
                    value={formData.date_depot_ampliatif}
                    onChange={handleChange}
                    className={
                      errors.date_depot_ampliatif
                        ? "form-input error"
                        : "form-input"
                    }
                  />
                  {errors.date_depot_ampliatif && (
                    <span className="error-message">
                      {errors.date_depot_ampliatif}
                    </span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="numero_input">
                    Numéro Dépôt Ampliatif <span className="required">*</span>
                  </label>
                  <div
                    style={{
                      display: "flex",
                      gap: "8px",
                      alignItems: "flex-start",
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <input
                        id="numero_input"
                        type="number"
                        name="numero_input"
                        value={formData.numero_input}
                        onChange={handleChange}
                        placeholder="Ex: 02"
                        min="1"
                        className={
                          errors.numero_depot_ampliatif
                            ? "form-input error"
                            : "form-input"
                        }
                      />
                      {errors.numero_depot_ampliatif && (
                        <span className="error-message">
                          {errors.numero_depot_ampliatif}
                        </span>
                      )}
                    </div>
                    <div style={{ flex: 1, paddingTop: "8px" }}>
                      <div
                        className="form-input"
                        style={{
                          backgroundColor: "#f3f4f6",
                          color: "#6b7280",
                          textAlign: "center",
                          fontWeight: "bold",
                          userSelect: "none",
                        }}
                      >
                        {formData.numero_depot_ampliatif || "XX/YYYY-AMPLIATIF"}
                      </div>
                    </div>
                  </div>
                  <p
                    style={{
                      fontSize: "0.8rem",
                      color: "#6b7280",
                      marginTop: "4px",
                      fontStyle: "italic",
                    }}
                  >
                    Format final: <strong>XX/YYYY-AMPLIATIF</strong> (ex:
                    02/2026-AMPLIATIF)
                    <br />
                    Entrez juste le numéro, le format sera complété
                    automatiquement
                  </p>
                </div>
              </div>

              {/* Section Référence Notification (Optionnelle) */}
              <div className="form-grid" style={{ marginTop: "20px" }}>
                <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      name="generer_ref_notification"
                      checked={formData.generer_ref_notification}
                      onChange={handleChange}
                      disabled={loading}
                      style={{
                        cursor: "pointer",
                        width: "18px",
                        height: "18px",
                      }}
                    />
                    <span>
                      ☑️ Inclure une Référence Notification Ampliatif
                      (Optionnel)
                    </span>
                  </label>
                </div>

                {/* Référence Notification - Visible si checkbox cochée */}
                {formData.generer_ref_notification && (
                  <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                    <label htmlFor="ref_notification_input">
                      Référence Notification Ampliatif
                    </label>
                    <div
                      style={{
                        display: "flex",
                        gap: "8px",
                        alignItems: "flex-start",
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <input
                          type="number"
                          id="ref_notification_input"
                          name="ref_notification_input"
                          value={formData.ref_notification_input}
                          onChange={handleChange}
                          placeholder="Ex: 02"
                          min="1"
                          className="form-input"
                          disabled={loading}
                        />
                      </div>
                      <div style={{ flex: 1, paddingTop: "8px" }}>
                        <div
                          className="form-input"
                          style={{
                            backgroundColor: "#f3f4f6",
                            color: "#6b7280",
                            textAlign: "center",
                            fontWeight: "bold",
                            userSelect: "none",
                          }}
                        >
                          {formData.ref_notification_ampliatif || "REF-AMP-XX"}
                        </div>
                      </div>
                    </div>
                    <p
                      style={{
                        fontSize: "0.8rem",
                        color: "#6b7280",
                        marginTop: "4px",
                        fontStyle: "italic",
                      }}
                    >
                      Format final: <strong>REF-AMP-XX</strong> (ex: REF-AMP-02)
                      <br />
                      Entrez juste le numéro, le format sera complété
                      automatiquement
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Info sur la modification */}
            <div className="form-info">
              <FiCheckCircle className="info-icon" />
              <div className="info-content">
                <strong>À propos de la modification :</strong>
                <ul>
                  <li>
                    Le Numéro Dépôt Ampliatif est <strong>unique</strong> dans
                    la base de données
                  </li>
                  <li>
                    Entrez juste le <strong>numéro</strong> (ex: 02, 152), le
                    format <strong>XX/YYYY-AMPLIATIF</strong> est auto-complété
                  </li>
                  <li>
                    Pour la Référence Notification, entrez juste le{" "}
                    <strong>numéro</strong> (ex: 02, 152), le format{" "}
                    <strong>REF-AMP-XX</strong> est auto-complété
                  </li>
                  <li>
                    Si vous modifiez le numéro, le système vérifiera qu'il
                    n'existe pas déjà
                  </li>
                  <li>
                    La Référence Notification est à titre informatif seulement
                    (optionnelle)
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
