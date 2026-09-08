import { useState, useEffect, useCallback } from "react";
import api from "../../services/api";
import { useGlobalToast } from "../../components/Toast/Toast";
import { API_ROUTES } from "../../services/apiRoutes";
import {
  FiX,
  FiSave,
  FiRotateCcw,
  FiAlertCircle,
  FiCheckCircle,
  FiLoader,
} from "react-icons/fi";
import "./DossiersPILList.css";

/**
 * Composant MemoireAmpliatifForm - Formulaire d'ajout de mémoire ampliatif
 * @param {Object} props - Props du composant
 * @param {boolean} props.isOpen - État d'ouverture du modal
 * @param {function} props.onClose - Callback pour fermer le modal
 * @param {function} props.onSuccess - Callback après succès
 * @param {Object} props.toast - Objet avec fonctions success et error (du parent)
 */
export default function MemoireAmpliatifForm({
  isOpen,
  onClose,
  onSuccess,
  toast = null,
}) {
  const [dossiersDisponibles, setDossiersDisponibles] = useState([]);
  const [selectedDossierId, setSelectedDossierId] = useState("");
  const [formData, setFormData] = useState({
    date_depot_ampliatif: "",
    numero_depot_ampliatif: "", // Format: xx/yyyy-AMPLIATIF (auto-généré)
    ref_notification_ampliatif: "",
    generer_ref_notification: false, // Checkbox pour générer la référence
  });

  const [loading, setLoading] = useState(false);
  const [loadingDossiers, setLoadingDossiers] = useState(false);
  const [loadingNextNumero, setLoadingNextNumero] = useState(false);
  const [errors, setErrors] = useState({});

  // Utiliser le hook global du provider si disponible, sinon utiliser le prop du parent
  const globalToast = useGlobalToast();
  const { success, error: showError } = toast || globalToast;

  const requiredFields = ["date_depot_ampliatif", "numero_depot_ampliatif"];

  const fieldLabels = {
    date_depot_ampliatif: "Date Dépôt Mémoire Ampliatif",
    numero_depot_ampliatif: "Numéro Dépôt Ampliatif",
  };

  // Générer le numéro_depot_ampliatif au format xx/yyyy-AMPLIATIF
  // La séquence (xx) est basée sur le dernier numéro dans la base de données
  const generateNextNumero = async () => {
    try {
      setLoadingNextNumero(true);

      // Récupérer TOUS les mémoires ampliatifs en itérant sur toutes les pages
      let maxNumber = 0;
      let currentPage = 1;
      let hasMorePages = true;

      while (hasMorePages) {
        const response = await api.get(
          `/dossiers-pil?page=${currentPage}&per_page=100&type=ampliatif`,
        );
        const dossiers = response.data.data || [];

        // Si moins de items que per_page, c'est la dernière page
        if (dossiers.length < 100) {
          hasMorePages = false;
        }

        // Extraire les numéros de la forme "XX/YYYY-AMPLIATIF" et trouver le plus grand
        dossiers.forEach((dossier) => {
          if (dossier.memoireAmpliatif?.numero_depot_ampliatif) {
            const match = dossier.memoireAmpliatif.numero_depot_ampliatif.match(
              /^(\d+)\/\d+-AMPLIATIF$/,
            );
            if (match) {
              const num = parseInt(match[1], 10);
              if (num > maxNumber) {
                maxNumber = num;
              }
            }
          }
        });

        currentPage++;
      }

      const nextNumber = maxNumber + 1;
      const currentYear = new Date().getFullYear();
      const formattedNumero = `${String(nextNumber).padStart(2, "0")}/${currentYear}-AMPLIATIF`;

      console.log(
        `✅ Next numero: ${formattedNumero} (max found: ${maxNumber})`,
      );
      return formattedNumero;
    } catch (err) {
      console.error("❌ Erreur lors de la génération du numéro:", err);
      return "";
    } finally {
      setLoadingNextNumero(false);
    }
  };

  // Charger les dossiers sans mémoire ampliatif
  const loadAvailableDossiers = useCallback(async () => {
    setLoadingDossiers(true);
    try {
      console.log("📋 Chargement des dossiers disponibles...");
      const response = await api.get(
        `/dossiers-pil?page=1&per_page=100&type=without-ampliatif`,
      );
      setDossiersDisponibles(response.data.data || []);
      console.log(
        `✅ ${response.data.data?.length || 0} dossier(s) disponible(s)`,
      );
    } catch (err) {
      console.error("Erreur lors du chargement des dossiers:", err);
      showError("Erreur lors du chargement des dossiers disponibles");
    } finally {
      setLoadingDossiers(false);
    }
  }, [showError]);

  useEffect(() => {
    if (isOpen) {
      loadAvailableDossiers();
    }
  }, [isOpen, loadAvailableDossiers]);

  const handleDossierChange = async (e) => {
    const dossierId = e.target.value;
    setSelectedDossierId(dossierId);

    // Réinitialiser les données du formulaire quand on change de dossier
    setFormData({
      date_depot_ampliatif: "",
      numero_depot_ampliatif: "",
      ref_notification_ampliatif: "",
      generer_ref_notification: false,
    });
    setErrors({});

    // Générer le prochain numéro quand un dossier est sélectionné
    if (dossierId) {
      const nextNumero = await generateNextNumero();
      setFormData((prev) => ({
        ...prev,
        numero_depot_ampliatif: nextNumero,
      }));
    }
  };

  const handleChange = useCallback(
    (e) => {
      const { name, value, type, checked } = e.target;

      if (name === "generer_ref_notification") {
        setFormData((prev) => ({
          ...prev,
          generer_ref_notification: checked,
        }));
      } else {
        setFormData((prev) => ({
          ...prev,
          [name]: value,
        }));
      }

      // Effacer l'erreur du champ si l'utilisateur commence à taper
      if (errors[name]) {
        setErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors[name];
          return newErrors;
        });
      }
    },
    [errors],
  );

  const validateForm = () => {
    const newErrors = {};

    if (!selectedDossierId) {
      newErrors.dossierId = "Veuillez sélectionner un dossier PIL";
    }

    requiredFields.forEach((field) => {
      if (!formData[field] || formData[field].trim?.() === "") {
        newErrors[field] = `${fieldLabels[field]} est obligatoire`;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      showError("Veuillez remplir tous les champs obligatoires");
      return;
    }

    setLoading(true);
    try {
      console.log("📤 Envoi du mémoire ampliatif...");
      const startTime = performance.now();

      const payload = {
        date_depot_ampliatif: formData.date_depot_ampliatif,
        numero_depot_ampliatif: formData.numero_depot_ampliatif,
      };

      // Ajouter la référence notification si l'utilisateur a coché la checkbox
      if (
        formData.generer_ref_notification &&
        formData.ref_notification_ampliatif
      ) {
        payload.ref_notification_ampliatif =
          formData.ref_notification_ampliatif;
      }

      const response = await api.post(
        API_ROUTES.DOSSIERS_PIL.ADD_MEMOIRE_AMPLIATIF(selectedDossierId),
        payload,
      );

      const endTime = performance.now();
      const duration = (endTime - startTime).toFixed(2);

      console.log(
        `✅ Mémoire créé avec succès (${duration}ms):`,
        response.data?.data,
      );

      // Récupérer le dossier complet avec le nouveau mémoire
      const dossierResponse = await api.get(
        `/dossiers-pil/${selectedDossierId}`,
      );
      const completeDossier = dossierResponse.data?.data;

      const memoireData = response.data?.data;
      success(
        `Mémoire ampliatif créé avec succès - N°: ${memoireData?.numero_depot_ampliatif}`,
      );
      handleReset();

      if (onSuccess) {
        // Passer le dossier complet avec le mémoire au callback
        onSuccess(completeDossier);
      }

      // Attendre 1.5 seconde avant de fermer pour que l'utilisateur voie le message
      setTimeout(() => onClose(), 1500);
    } catch (err) {
      const errorInfo = {
        status: err.response?.status,
        statusText: err.response?.statusText,
        message: err.message,
        code: err.code,
        timeout: err.code === "ECONNABORTED" ? true : false,
        responseData: err.response?.data,
      };

      console.error("❌ Erreur lors de la création du mémoire:", errorInfo);

      if (err.response?.status === 422) {
        // Erreur de validation
        const responseMessage = err.response?.data?.message || "";
        const validationErrors = err.response?.data?.errors;

        // Vérifier si le numéro existe déjà
        if (
          responseMessage.includes("existe déjà") ||
          (validationErrors &&
            Object.values(validationErrors)[0]?.[0]?.includes("existe déjà"))
        ) {
          showError(
            "❌ Ce numéro de dépôt existe déjà. Veuillez utiliser un numéro différent.",
          );
        } else if (validationErrors && typeof validationErrors === "object") {
          const firstError = Object.values(validationErrors)[0];
          const errorMessage = Array.isArray(firstError)
            ? firstError[0]
            : firstError;
          showError(`Erreur de validation: ${errorMessage}`);
          console.error(
            "❌ Erreurs de validation détaillées:",
            validationErrors,
          );
        } else {
          showError(
            err.response?.data?.message || "Erreur de validation des données",
          );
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
            "Erreur lors de la création du mémoire ampliatif",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFormData({
      date_depot_ampliatif: "",
      numero_depot_ampliatif: "",
      ref_notification_ampliatif: "",
      generer_ref_notification: false,
    });
    setErrors({});
  };

  if (!isOpen) return null;

  return (
    <div className="dossiers-pil-form-overlay" onClick={onClose}>
      <div
        className="dossiers-pil-form-container"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="dossiers-pil-form-header">
          <div className="form-header-content">
            <h2>Nouveau Mémoire Ampliatif</h2>
            <p className="form-subtitle">
              Ajouter un nouveau mémoire ampliatif au dossier
            </p>
          </div>
          <button
            className="form-close-btn"
            onClick={onClose}
            disabled={loading || loadingDossiers}
            title="Fermer"
          >
            <FiX />
          </button>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="dossiers-pil-form">
          <div className="form-content">
            {/* Section Sélection Dossier PIL */}
            <div className="form-section">
              <div className="section-header">
                <FiAlertCircle className="section-icon required" />
                <h3>Sélection du Dossier PIL</h3>
                <span className="required-text">* Obligatoire</span>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="dossier_pil">
                    Dossier PIL <span className="required">*</span>
                  </label>
                  {loadingDossiers ? (
                    <div
                      className="form-input"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        color: "#6b7280",
                      }}
                    >
                      <FiLoader className="spinning" /> Chargement des
                      dossiers...
                    </div>
                  ) : (
                    <>
                      <select
                        id="dossier_pil"
                        value={selectedDossierId}
                        onChange={handleDossierChange}
                        className={`form-input ${
                          errors.dossierId ? "error" : ""
                        }`}
                        style={{
                          padding: "0.875rem 2.5rem 0.875rem 0.875rem",
                          fontSize: "1rem",
                          lineHeight: "1.6",
                          minHeight: "50px",
                        }}
                      >
                        <option value="">-- Sélectionner un dossier --</option>
                        {dossiersDisponibles.map((dossier) => (
                          <option key={dossier.id} value={dossier.id}>
                            {dossier.numero_dossier_pil} - {dossier.demandeur}
                          </option>
                        ))}
                      </select>
                      {dossiersDisponibles.length === 0 && !loadingDossiers && (
                        <p
                          style={{
                            color: "#ef4444",
                            fontSize: "0.875rem",
                            marginTop: "4px",
                          }}
                        >
                          ⚠️ Aucun dossier disponible
                        </p>
                      )}
                    </>
                  )}
                  {errors.dossierId && (
                    <span className="error-message">{errors.dossierId}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Section Mémoire Ampliatif */}
            {selectedDossierId && (
              <div className="form-section">
                <div className="section-header">
                  <FiCheckCircle className="section-icon required" />
                  <h3>Détails Mémoire Ampliatif</h3>
                  <span className="required-text">* Obligatoire</span>
                </div>

                <div className="form-grid">
                  {/* Date Dépôt Mémoire Ampliatif */}
                  <div className="form-group">
                    <label htmlFor="date_depot_ampliatif">
                      Date de Dépôt Mémoire Ampliatif{" "}
                      <span className="required">*</span>
                    </label>
                    <input
                      type="date"
                      id="date_depot_ampliatif"
                      name="date_depot_ampliatif"
                      value={formData.date_depot_ampliatif}
                      onChange={handleChange}
                      className={`form-input ${
                        errors.date_depot_ampliatif ? "error" : ""
                      }`}
                      disabled={loading || !selectedDossierId}
                    />
                    {errors.date_depot_ampliatif && (
                      <span className="error-message">
                        {errors.date_depot_ampliatif}
                      </span>
                    )}
                  </div>

                  {/* Numéro Dépôt Ampliatif (Auto-Généré) */}
                  <div className="form-group">
                    <label htmlFor="numero_depot_ampliatif">
                      Numéro Dépôt Ampliatif (Auto-Généré){" "}
                      <span className="required">*</span>
                    </label>
                    <div
                      className="form-input"
                      style={{
                        backgroundColor: "#f3f4f6",
                        color: "#6b7280",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        fontWeight: "bold",
                      }}
                    >
                      <FiCheckCircle style={{ color: "#10b981" }} />
                      <span>
                        {formData.numero_depot_ampliatif ||
                          "Format: MM/YYYY-AMPLIATIF"}
                      </span>
                    </div>
                    {errors.numero_depot_ampliatif && (
                      <span className="error-message">
                        {errors.numero_depot_ampliatif}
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
                      Généré automatiquement au format:{" "}
                      <strong>XX/YYYY-AMPLIATIF</strong>
                      <br />
                      La séquence (XX) est basée sur le dernier numéro
                      enregistré dans la base (incrémentée automatiquement)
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
                        disabled={loading || !selectedDossierId}
                        style={{
                          cursor: "pointer",
                          width: "18px",
                          height: "18px",
                        }}
                      />
                      <span>
                        ☑️ Générer aussi une Référence Notification Ampliatif
                        (Optionnel)
                      </span>
                    </label>
                  </div>

                  {/* Référence Notification - Visible si checkbox cochée */}
                  {formData.generer_ref_notification && (
                    <div className="form-group">
                      <label htmlFor="ref_notification_ampliatif">
                        Référence Notification Ampliatif
                      </label>
                      <input
                        type="text"
                        id="ref_notification_ampliatif"
                        name="ref_notification_ampliatif"
                        value={formData.ref_notification_ampliatif}
                        onChange={handleChange}
                        placeholder="Ex: REF-AMPLIATIF-2026-05"
                        className="form-input"
                        disabled={loading || !selectedDossierId}
                      />
                      <p
                        style={{
                          fontSize: "0.8rem",
                          color: "#6b7280",
                          marginTop: "4px",
                          fontStyle: "italic",
                        }}
                      >
                        À titre informatif. Format: REF-AMPLIATIF-YYYY-XX
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Messages de validation globale */}
            {Object.keys(errors).length > 0 && selectedDossierId && (
              <div className="error-section">
                <p>
                  <FiAlertCircle /> Veuillez corriger les erreurs avant de
                  continuer
                </p>
              </div>
            )}

            {/* Info auxiliaire */}
            <div className="form-info">
              <FiCheckCircle className="info-icon" />
              <div className="info-content">
                <strong>Notes importantes :</strong>
                <ul>
                  <li>
                    Sélectionnez d'abord un dossier PIL disponible (sans mémoire
                    ampliatif)
                  </li>
                  <li>
                    Le Numéro Dépôt Ampliatif est généré{" "}
                    <strong>automatiquement</strong> au format{" "}
                    <strong>XX/YYYY-AMPLIATIF</strong> (séquence
                    auto-incrémentée)
                  </li>
                  <li>
                    La date de dépôt est requise pour enregistrer le mémoire
                  </li>
                  <li>
                    Ce numéro est <strong>unique</strong> et ne peut pas être
                    dupliqué dans la base de données
                  </li>
                  <li>
                    Vous pouvez optionnellement générer une Référence
                    Notification Ampliatif en cochant la case correspondante
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleReset}
              disabled={loading || loadingDossiers || !selectedDossierId}
            >
              <FiRotateCcw /> Réinitialiser
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={onClose}
              disabled={loading || loadingDossiers}
            >
              <FiX /> Annuler
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || loadingDossiers || !selectedDossierId}
            >
              <FiSave /> {loading ? "Création en cours..." : "Créer Mémoire"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
