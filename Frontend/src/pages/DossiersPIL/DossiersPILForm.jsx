import { useState, useCallback } from "react";
import api from "../../services/api";
import { useToast } from "../../components/Toast/Toast";
import { API_ROUTES } from "../../services/apiRoutes";
import {
  FiX,
  FiSave,
  FiRotateCcw,
  FiAlertCircle,
  FiCheckCircle,
} from "react-icons/fi";
import "./DossiersPILForm.css";

/**
 * Composant DossiersPILForm - Formulaire d'ajout de dossier PIL
 * @param {Object} props - Props du composant
 * @param {boolean} props.isOpen - État d'ouverture du modal
 * @param {function} props.onClose - Callback pour fermer le modal
 * @param {function} props.onSuccess - Callback après succès
 */
export default function DossiersPILForm({ isOpen, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    demandeur: "",
    nom_defendeurs: "",
    domicile_defendeurs: "",
    decision_attaquee: "",
    juridiction_provenance: "",
    observation: "",
    url_fichiers_pil: null,
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [filePreview, setFilePreview] = useState(null);
  const [forceReplace, setForceReplace] = useState(false);
  const { success, error: showError, confirm } = useToast();

  // Champs obligatoires (numero_dossier_pil généré au backend)
  const requiredFields = [
    "demandeur",
    "nom_defendeurs",
    "domicile_defendeurs",
    "decision_attaquee",
    "juridiction_provenance",
  ];

  const fieldLabels = {
    demandeur: "Demandeur",
    nom_defendeurs: "Nom Défendeurs",
    domicile_defendeurs: "Domicile Défendeurs",
    decision_attaquee: "Décision Attaquée",
    juridiction_provenance: "Juridiction Provenance",
    observation: "Observation",
    url_fichiers_pil: "Fichiers PIL",
  };

  const handleChange = useCallback(
    (e) => {
      const { name, value } = e.target;
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
      // Effacer l'erreur du champ si l'utilisateur commence à taper
      if (errors[name]) {
        setErrors((prev) => ({
          ...prev,
          [name]: "",
        }));
      }
    },
    [errors],
  );

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData((prev) => ({
        ...prev,
        url_fichiers_pil: file,
      }));
      setFilePreview(file.name);
      // Effacer l'erreur du champ
      if (errors.url_fichiers_pil) {
        setErrors((prev) => ({
          ...prev,
          url_fichiers_pil: "",
        }));
      }
    }
  };

  const validateForm = () => {
    const newErrors = {};

    requiredFields.forEach((field) => {
      if (!formData[field] || formData[field].trim() === "") {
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
      // Préparer les données pour l'envoi avec FormData
      const payload = new FormData();

      // Ajouter les champs texte
      payload.append("demandeur", formData.demandeur.trim());
      payload.append("nom_defendeurs", formData.nom_defendeurs.trim());
      payload.append(
        "domicile_defendeurs",
        formData.domicile_defendeurs.trim(),
      );
      payload.append("decision_attaquee", formData.decision_attaquee.trim());
      payload.append(
        "juridiction_provenance",
        formData.juridiction_provenance.trim(),
      );

      // Ajouter observation si elle existe
      if (formData.observation && formData.observation.trim()) {
        payload.append("observation", formData.observation.trim());
      }

      // Ajouter est_enroller en tant que nombre (0 = false, 1 = true)
      payload.append("est_enroller", 0);

      // Ajouter le flag force_replace si nécessaire (en tant que nombre)
      if (forceReplace) {
        payload.append("force_replace", 1);
      }

      // Ajouter le fichier s'il existe
      if (formData.url_fichiers_pil) {
        payload.append("url_fichiers_pil", formData.url_fichiers_pil);
      }

      await submitFormData(payload);
    } catch (err) {
      console.error("Erreur lors de la création du dossier PIL:", err);
    } finally {
      setLoading(false);
    }
  };

  const submitFormData = async (payload) => {
    try {
      console.log("📤 Envoi du dossier PIL...");
      const startTime = performance.now();

      const response = await api.post(API_ROUTES.DOSSIERS_PIL.CREATE, payload, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      const endTime = performance.now();
      const duration = (endTime - startTime).toFixed(2);
      const numeroDossier = response.data?.data?.numero_dossier_pil;

      console.log(`✅ Dossier créé avec succès (${duration}ms):`, {
        numero: numeroDossier,
        data: response.data?.data,
      });

      success(`Dossier PIL créé avec succès - Numéro: ${numeroDossier}`);
      handleReset();
      setForceReplace(false);

      if (onSuccess) {
        onSuccess(response.data?.data);
      }

      // Attendre 1 seconde avant de fermer pour que l'utilisateur voie le message
      setTimeout(() => onClose(), 1500);
    } catch (err) {
      const errorInfo = {
        status: err.response?.status,
        statusText: err.response?.statusText,
        message: err.message,
        code: err.code,
        timeout: err.code === "ECONNABORTED" ? true : false,
        validationErrors: err.response?.data?.errors,
        responseData: err.response?.data,
      };

      console.error("❌ Erreur lors de la création du dossier:", errorInfo);

      // Vérifier si l'erreur est due à un numéro existant (409)
      if (
        err.response?.status === 409 &&
        err.response?.data?.code === "NUMERO_EXISTS"
      ) {
        const numeroExistant = err.response?.data?.numero_dossier_pil;
        console.warn(`⚠️ Numéro en doublon détecté: ${numeroExistant}`);

        confirm(
          `Le numéro de dossier PIL "${numeroExistant}" existe déjà. Voulez-vous le remplacer?`,
          () => {
            console.log("✅ Utilisateur a confirmé le remplacement");
            // L'utilisateur a confirmé
            setForceReplace(true);

            // Recréer et renvoyer le payload avec forceReplace
            const newPayload = new FormData();
            newPayload.append("demandeur", formData.demandeur.trim());
            newPayload.append("nom_defendeurs", formData.nom_defendeurs.trim());
            newPayload.append(
              "domicile_defendeurs",
              formData.domicile_defendeurs.trim(),
            );
            newPayload.append(
              "decision_attaquee",
              formData.decision_attaquee.trim(),
            );
            newPayload.append(
              "juridiction_provenance",
              formData.juridiction_provenance.trim(),
            );
            if (formData.observation && formData.observation.trim()) {
              newPayload.append("observation", formData.observation.trim());
            }
            newPayload.append("est_enroller", 0);
            newPayload.append("force_replace", 1);
            if (formData.url_fichiers_pil) {
              newPayload.append("url_fichiers_pil", formData.url_fichiers_pil);
            }

            setLoading(false); // Réinitialiser avant de renvoyer
            submitFormData(newPayload);
          },
          () => {
            console.log("❌ Utilisateur a annulé le remplacement");
            // L'utilisateur a annulé
            setLoading(false);
            showError("Création du dossier annulée");
          },
          {
            position: "top-right",
          },
        );
      } else if (err.response?.status === 422) {
        // Erreur de validation (422 Unprocessable Content)
        const validationErrors = err.response?.data?.errors;
        if (validationErrors && typeof validationErrors === "object") {
          // Extraire le premier message d'erreur pour l'afficher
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
        // Timeout
        showError(
          "Délai d'attente dépassé. Le serveur met trop de temps à répondre. Veuillez réessayer.",
        );
      } else if (err.response?.status === 403) {
        // Accès refusé (permissions insuffisantes)
        showError(
          err.response?.data?.error ||
            "Accès refusé. Vous n'avez pas les permissions requises.",
        );
      } else if (!err.response) {
        // Erreur réseau
        showError("Erreur de connexion. Vérifiez votre connexion réseau.");
      } else {
        showError(
          err.response?.data?.message ||
            "Erreur lors de la création du dossier PIL",
        );
      }
    }
  };

  const handleReset = () => {
    setFormData({
      demandeur: "",
      nom_defendeurs: "",
      domicile_defendeurs: "",
      decision_attaquee: "",
      juridiction_provenance: "",
      observation: "",
      url_fichiers_pil: null,
    });
    setFilePreview(null);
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
            <h2>Nouveau Dossier PIL</h2>
            <p className="form-subtitle">
              Créer un nouveau dossier PIL avec les informations principales
            </p>
          </div>
          <button
            className="form-close-btn"
            onClick={onClose}
            disabled={loading}
            title="Fermer"
          >
            <FiX />
          </button>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="dossiers-pil-form">
          <div className="form-content">
            {/* Section Informations Principales */}
            <div className="form-section">
              <div className="section-header">
                <FiAlertCircle className="section-icon required" />
                <h3>Informations Principales</h3>
                <span className="required-text">* Champs obligatoires</span>
              </div>

              <div className="form-grid">
                {/* Demandeur */}
                <div className="form-group">
                  <label htmlFor="demandeur">
                    Demandeur <span className="required">*</span>
                  </label>
                  <input
                    id="demandeur"
                    type="text"
                    name="demandeur"
                    value={formData.demandeur}
                    onChange={handleChange}
                    placeholder="Nom complet du demandeur"
                    className={`form-input ${errors.demandeur ? "error" : ""}`}
                  />
                  {errors.demandeur && (
                    <span className="error-message">{errors.demandeur}</span>
                  )}
                </div>

                {/* Nom Défendeurs */}
                <div className="form-group">
                  <label htmlFor="nom_defendeurs">
                    Nom Défendeurs <span className="required">*</span>
                  </label>
                  <input
                    id="nom_defendeurs"
                    type="text"
                    name="nom_defendeurs"
                    value={formData.nom_defendeurs}
                    onChange={handleChange}
                    placeholder="Noms des défendeurs"
                    className={`form-input ${
                      errors.nom_defendeurs ? "error" : ""
                    }`}
                  />
                  {errors.nom_defendeurs && (
                    <span className="error-message">
                      {errors.nom_defendeurs}
                    </span>
                  )}
                </div>

                {/* Domicile Défendeurs */}
                <div className="form-group">
                  <label htmlFor="domicile_defendeurs">
                    Domicile Défendeurs <span className="required">*</span>
                  </label>
                  <input
                    id="domicile_defendeurs"
                    type="text"
                    name="domicile_defendeurs"
                    value={formData.domicile_defendeurs}
                    onChange={handleChange}
                    placeholder="Adresse complète du domicile"
                    className={`form-input ${
                      errors.domicile_defendeurs ? "error" : ""
                    }`}
                  />
                  {errors.domicile_defendeurs && (
                    <span className="error-message">
                      {errors.domicile_defendeurs}
                    </span>
                  )}
                </div>

                {/* Décision Attaquée */}
                <div className="form-group">
                  <label htmlFor="decision_attaquee">
                    Décision Attaquée <span className="required">*</span>
                  </label>
                  <textarea
                    id="decision_attaquee"
                    name="decision_attaquee"
                    value={formData.decision_attaquee}
                    onChange={handleChange}
                    placeholder="Détails de la décision attaquée ou de l'ordre en révision..."
                    className={`form-textarea ${
                      errors.decision_attaquee ? "error" : ""
                    }`}
                    rows="3"
                  />
                  {errors.decision_attaquee && (
                    <span className="error-message">
                      {errors.decision_attaquee}
                    </span>
                  )}
                </div>

                {/* Juridiction Provenance */}
                <div className="form-group">
                  <label htmlFor="juridiction_provenance">
                    Juridiction Provenance <span className="required">*</span>
                  </label>
                  <input
                    id="juridiction_provenance"
                    type="text"
                    name="juridiction_provenance"
                    value={formData.juridiction_provenance}
                    onChange={handleChange}
                    placeholder="Ex: Cour d'Appel de Tananarive"
                    className={`form-input ${
                      errors.juridiction_provenance ? "error" : ""
                    }`}
                  />
                  {errors.juridiction_provenance && (
                    <span className="error-message">
                      {errors.juridiction_provenance}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Section Informations Complémentaires (Optionnelles) */}
            <div className="form-section">
              <div className="section-header">
                <FiCheckCircle className="section-icon" />
                <h3>Informations Complémentaires</h3>
                <span className="required-text">(Optionnelles)</span>
              </div>

              <div className="form-grid">
                {/* Observation */}
                <div className="form-group">
                  <label htmlFor="observation">Observation</label>
                  <textarea
                    id="observation"
                    name="observation"
                    value={formData.observation}
                    onChange={handleChange}
                    placeholder="Observations générales sur le dossier (optionnel)..."
                    className={`form-textarea ${
                      errors.observation ? "error" : ""
                    }`}
                    rows="3"
                  />
                  {errors.observation && (
                    <span className="error-message">{errors.observation}</span>
                  )}
                </div>

                {/* Fichiers PIL */}
                <div className="form-group">
                  <label htmlFor="url_fichiers_pil">Fichiers PIL</label>
                  <div className="file-input-wrapper">
                    <input
                      id="url_fichiers_pil"
                      type="file"
                      name="url_fichiers_pil"
                      onChange={handleFileChange}
                      className={`form-input file-input ${
                        errors.url_fichiers_pil ? "error" : ""
                      }`}
                      accept=".pdf,.doc,.docx,.xls,.xlsx"
                    />
                    {filePreview && (
                      <div className="file-preview">📄 {filePreview}</div>
                    )}
                  </div>
                  {errors.url_fichiers_pil && (
                    <span className="error-message">
                      {errors.url_fichiers_pil}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Info auxiliaire */}
            <div className="form-info">
              <FiCheckCircle className="info-icon" />
              <div className="info-content">
                <strong>Notes importantes :</strong>
                <ul>
                  <li>
                    Le numéro du dossier est généré automatiquement au format
                    "XX/YY-PIL"
                  </li>
                  <li>
                    Le dossier sera créé comme <strong>Non Enrôlé</strong> par
                    défaut
                  </li>
                  <li>
                    Les champs "Observation" et "Fichiers PIL" sont optionnels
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
              <FiSave /> {loading ? "Création en cours..." : "Créer Dossier"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
