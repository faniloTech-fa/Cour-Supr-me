import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useApi } from "../../hooks/useApi";
import api, { buildBackendUrl } from "../../services/api";
import API_ROUTES from "../../services/apiRoutes";
import { useToast, ToastContainer } from "../../components/Toast/Toast";
import "./Profile.css";
import {
  FiUser,
  FiLock,
  FiSave,
  FiX,
  FiEye,
  FiEyeOff,
  FiUpload,
  FiCheck,
  FiShield,
  FiStar,
  FiCalendar,
  FiMail,
  FiEdit2,
  FiKey,
  FiCamera,
  FiBell,
  FiGlobe,
  FiChevronRight,
} from "react-icons/fi";

/**
 * Profil de l'utilisateur connecté - Interface moderne et ergonomique
 */
export default function Profile() {
  const {
    data: profile,
    loading,
    error,
    execute,
  } = useApi(API_ROUTES.AUTH.ME, "get");

  const navigate = useNavigate();
  const [form, setForm] = useState({
    nom: "",
    email: "",
    url_photo_profile: "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const [pwdForm, setPwdForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [pwdSaving, setPwdSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Toast notifications
  const {
    toasts,
    removeToast,
    success: showSuccess,
    error: showError,
  } = useToast();
  const fileInputRef = useRef(null);
  const [showPwdFields, setShowPwdFields] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [activeTab, setActiveTab] = useState("profile");

  useEffect(() => {
    execute();
  }, [execute]);

  useEffect(() => {
    const payload = profile?.data || profile || null;
    if (payload) {
      setForm({
        nom: payload.nom || "",
        email: payload.email || "",
        url_photo_profile: payload.url_photo_profile || "",
      });
    }
  }, [profile]);

  const handleChange = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handlePwdChange = (e) =>
    setPwdForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const togglePwdVisibility = (field) => {
    setShowPwdFields((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handleSave = async () => {
    const payload = profile?.data || profile || null;
    if (!payload?.id) return;

    console.log("👤 [handleSave] Début de la mise à jour du profil");
    console.log("📝 [handleSave] Données à envoyer:", form);
    console.log(
      "⚠️ [handleSave] Email inclu dans formulaire?",
      "email" in form,
    );

    setIsSaving(true);
    try {
      console.log("🚀 [handleSave] Envoi requête PUT /auth/me");
      const resp = await api.put(API_ROUTES.AUTH.UPDATE, form);

      console.log("✅ [handleSave] Réponse succès:", resp.data);

      const updated = resp.data?.data || resp.data || null;
      if (updated) {
        console.log(
          "✅ [handleSave] Email retourné par serveur:",
          updated.email,
        );
        localStorage.setItem("savedUsername", updated.nom || form.nom);
      }
      // Rafraîchir les données
      execute();
      // Message de succès
      showSuccess("Profil mis à jour avec succès!");
    } catch (e) {
      console.error("❌ [handleSave] ERREUR détaillée:", {
        status: e?.response?.status,
        message: e?.response?.data?.message,
        error: e?.response?.data?.error,
        details: e?.response?.data?.details,
        fullError: e?.response?.data,
      });

      let msg = "Erreur lors de la mise à jour du profil";

      // Si erreur 403, c'est probablement la tentative de modification d'email
      if (e?.response?.status === 403) {
        console.error(
          "🔒 [handleSave] Erreur 403: Tentative de modification non autorisée (email?)",
        );
        msg = e?.response?.data?.message || "Modification non autorisée";
      }

      showError(msg);
    } finally {
      setIsSaving(false);
      console.log("🏁 [handleSave] Fin du traitement");
    }
  };

  const getPhotoUrl = (url) => {
    try {
      return buildBackendUrl(url);
    } catch (err) {
      console.warn("getPhotoUrl error:", err);
    }
    return url;
  };

  const handlePasswordSave = async () => {
    console.log(
      "🔐 [handlePasswordSave] Début de la sauvegarde du mot de passe",
    );
    console.log("📝 [handlePasswordSave] Formulaire:", {
      current_password: pwdForm.current_password ? "***" : "VIDE",
      new_password: pwdForm.new_password ? "***" : "VIDE",
      confirm_password: pwdForm.confirm_password ? "***" : "VIDE",
    });

    // Validations côté client d'abord
    if (!pwdForm.current_password) {
      console.warn("⚠️ [handlePasswordSave] Mot de passe actuel manquant");
      showError("Le mot de passe actuel est requis");
      return;
    }
    if (!pwdForm.new_password) {
      console.warn("⚠️ [handlePasswordSave] Nouveau mot de passe manquant");
      showError("Le nouveau mot de passe est requis");
      return;
    }
    if (pwdForm.new_password.length < 8) {
      console.warn(
        "⚠️ [handlePasswordSave] Nouveau mot de passe < 8 caractères",
      );
      showError("Le nouveau mot de passe doit contenir au moins 8 caractères");
      return;
    }
    if (pwdForm.new_password !== pwdForm.confirm_password) {
      console.warn(
        "⚠️ [handlePasswordSave] Les mots de passe ne correspondent pas",
      );
      showError("Les mots de passe ne correspondent pas");
      return;
    }

    console.log("✅ [handlePasswordSave] Validations client OK");
    setPwdSaving(true);

    try {
      const payload = {
        current_password: pwdForm.current_password,
        new_password: pwdForm.new_password,
        new_password_confirmation: pwdForm.confirm_password, // ← CORRIGÉ: new_password_confirmation au lieu de password_confirmation
      };

      console.log("🚀 [handlePasswordSave] Envoi requête API...");
      console.log(
        "📤 [handlePasswordSave] Payload clés:",
        Object.keys(payload),
      );

      const response = await api.post(API_ROUTES.AUTH.CHANGE_PASSWORD, payload);

      console.log("✅ [handlePasswordSave] Réponse succès:", response.data);
      showSuccess("Mot de passe modifié avec succès!");
      setPwdForm({
        current_password: "",
        new_password: "",
        confirm_password: "",
      });
    } catch (e) {
      const errorDetails = {
        status: e?.response?.status,
        message: e?.response?.data?.message,
        error: e?.response?.data?.error,
        details: e?.response?.data?.details,
        fullError: e?.response?.data,
      };

      console.error("❌ [handlePasswordSave] ERREUR DÉTAILLÉE:", errorDetails);
      console.error("❌ [handlePasswordSave] Réponse complète:", e?.response);
      console.error(
        "❌ [handlePasswordSave] Message erreur original:",
        e.message,
      );

      let msg = "Erreur lors du changement de mot de passe";

      if (e?.response?.status === 403) {
        console.log(
          "🔒 [handlePasswordSave] Erreur 403: Mot de passe actuel incorrect",
        );
        msg = "Le mot de passe actuel est incorrect";
      } else if (e?.response?.status === 422) {
        console.log("⚠️ [handlePasswordSave] Erreur 422: Validation échouée");
        // Afficher les détails de validation du serveur
        if (e?.response?.data?.details) {
          const details = e?.response?.data?.details;
          console.log("📋 [handlePasswordSave] Détails validation:", details);
          msg = Object.values(details).flat().join(" | ");
        } else {
          msg =
            e?.response?.data?.message ||
            "Données invalides. Vérifiez votre mot de passe actuel et confirmez le nouveau mot de passe";
        }
      } else {
        msg = e?.response?.data?.message || e?.response?.data?.error || msg;
      }

      console.log("🎯 [handlePasswordSave] Message final à afficher:", msg);
      showError(msg);
    } finally {
      setPwdSaving(false);
      console.log("🏁 [handlePasswordSave] Fin du traitement");
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    console.log("📸 [handlePhotoUpload] Début de l'upload");
    console.log("📝 [handlePhotoUpload] Fichier:", {
      name: file.name,
      type: file.type,
      size: (file.size / 1024 / 1024).toFixed(2) + "MB",
    });

    if (!file.type.startsWith("image/")) {
      console.warn("❌ [handlePhotoUpload] Type invalide:", file.type);
      showError("Veuillez sélectionner une image valide");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      console.warn("❌ [handlePhotoUpload] Fichier trop volumineux");
      showError("L'image ne doit pas dépasser 5MB");
      return;
    }

    setUploadingPhoto(true);
    const formData = new FormData();
    formData.append("photo", file);

    try {
      console.log(
        "🚀 [handlePhotoUpload] Envoi du fichier à /auth/upload-profile-photo",
      );
      const response = await api.post(
        API_ROUTES.AUTH.UPLOAD_PROFILE_PHOTO,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );

      console.log("✅ [handlePhotoUpload] Réponse serveur:", response.data);

      // Récupérer l'URL depuis response.data.url ou response.data.data.url_photo_profile
      const photoUrl =
        response.data?.url || response.data?.data?.url_photo_profile;

      console.log("🔗 [handlePhotoUpload] URL reçue:", photoUrl);

      if (photoUrl) {
        setForm((f) => {
          const updated = { ...f, url_photo_profile: photoUrl };
          console.log(
            "📤 [handlePhotoUpload] Mise à jour du formulaire:",
            updated,
          );
          return updated;
        });
        console.log(
          "🔄 [handlePhotoUpload] Rafraîchissement du profil depuis serveur...",
        );
        // Rafraîchir les données pour recharger depuis le serveur
        execute()
          .then(() => {
            console.log("✅ [handlePhotoUpload] Profil rafraîchi avec succès");
          })
          .catch((err) => {
            console.error(
              "❌ [handlePhotoUpload] Erreur lors du rafraîchissement:",
              err,
            );
          });
        showSuccess("Photo de profil mise à jour!");
      } else {
        console.error("❌ [handlePhotoUpload] Pas d'URL retournée");
        showError("Erreur: pas d'URL reçue du serveur");
      }
    } catch (error) {
      console.error("❌ [handlePhotoUpload] ERREUR détaillée:", {
        status: error?.response?.status,
        message: error?.response?.data?.message,
        error: error?.response?.data?.error,
        fullError: error?.response?.data,
      });
      showError("Erreur lors du téléchargement de la photo");
    } finally {
      setUploadingPhoto(false);
      console.log("🏁 [handlePhotoUpload] Fin du traitement");
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  if (loading) {
    return (
      <div className="profile-page loading-state">
        <div className="loading-container">
          <div className="spinner-large"></div>
          <p className="loading-text">Chargement de votre profil...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="profile-page error-state">
        <div className="error-container">
          <div className="error-icon-wrapper">
            <FiUser size={48} className="error-icon" />
          </div>
          <h3 className="error-title">Profil non disponible</h3>
          <p className="error-message">
            Impossible de charger votre profil. Vérifiez votre connexion.
          </p>
          <button className="btn btn-primary" onClick={() => execute()}>
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  const userData = profile?.data || profile;
  const photoUrl = getPhotoUrl(form.url_photo_profile);
  const userRole = userData?.role || "-";
  const isAdmin = userData?.est_admin || false;

  return (
    <div className="profile-page">
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      {/* Header de la page */}
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Paramètres du compte</h1>
          <p className="page-subtitle">
            Gérez vos informations personnelles et vos préférences
          </p>
        </div>
      </div>

      <div className="profile-container">
        {/* Sidebar des sections */}
        <div className="profile-sidebar">
          <div className="sidebar-header">
            <div className="user-avatar-preview">
              {photoUrl ? (
                <img src={photoUrl} alt={form.nom} className="avatar-image" />
              ) : (
                <div className="avatar-placeholder">
                  <FiUser size={24} />
                </div>
              )}
              <div className="avatar-status"></div>
            </div>
            <div className="user-info-preview">
              <h3 className="user-name">{form.nom || userData.nom}</h3>
              <p className="user-email">{userData.email}</p>
            </div>
          </div>

          <div>
            <nav className="sidebar-nav">
              <button
                className={`nav-item ${activeTab === "profile" ? "active" : ""}`}
                onClick={() => setActiveTab("profile")}
              >
                <FiUser className="nav-icon" />
                <span>Profil public</span>
                <FiChevronRight className="nav-arrow" />
              </button>

              <button
                className={`nav-item ${activeTab === "security" ? "active" : ""}`}
                onClick={() => setActiveTab("security")}
              >
                <FiShield className="nav-icon" />
                <span>Sécurité</span>
                <FiChevronRight className="nav-arrow" />
              </button>
            </nav>
          </div>
          <div className="sidebar-footer">
            <div className="account-info">
              <p className="account-id">Numéro: {userData.id}</p>
              <p className="account-joined">
                Membre depuis le{" "}
                {new Date(userData.created_at).toLocaleDateString("fr-FR")}
              </p>
            </div>
          </div>
        </div>

        {/* Contenu principal */}
        <div className="profile-content">
          {/* Onglet Profil */}
          {activeTab === "profile" && (
            <div className="profile-tab">
              <div className="tab-header">
                <h2 className="tab-title">
                  <FiUser />
                  <span>Profil public</span>
                </h2>
                <p className="tab-description">
                  Ces informations seront visibles par les autres utilisateurs
                </p>
              </div>

              <div className="tab-content">
                {/* Photo de profil */}
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">Photo de profil</h3>
                    <p className="card-subtitle">
                      Recommandé: 256x256px, JPG ou PNG
                    </p>
                  </div>
                  <div className="card-body">
                    <div className="photo-upload-section">
                      <div className="photo-preview-wrapper">
                        {photoUrl ? (
                          <div className="photo-preview">
                            <img
                              src={photoUrl}
                              alt="Profil"
                              className="photo-image"
                            />
                            <div className="photo-overlay">
                              <FiCamera size={24} />
                            </div>
                          </div>
                        ) : (
                          <div className="photo-placeholder-large">
                            <FiUser size={48} />
                            <p>Ajouter une photo</p>
                          </div>
                        )}
                        <button
                          className="photo-upload-trigger"
                          onClick={triggerFileInput}
                          disabled={uploadingPhoto}
                        >
                          {uploadingPhoto
                            ? "Téléchargement..."
                            : "Changer la photo"}
                        </button>
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={handlePhotoUpload}
                          accept="image/*"
                          style={{ display: "none" }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Informations personnelles */}
                <div className="card card-profile-info">
                  <div className="card-header card-header-profile-info">
                    <h3 className="card-title card-title-profile-info">
                      Informations personnelles
                    </h3>
                  </div>
                  <div className="card-body card-body-profile-info">
                    <div className="form-grid-profile">
                      <div className="form-group-profile">
                        <label className="form-label-profile">
                          <span className="label-text-profile">
                            Nom complet
                          </span>
                          <div className="input-group-profile">
                            <FiUser className="input-icon-profile" />
                            <input
                              type="text"
                              name="nom"
                              value={form.nom}
                              onChange={handleChange}
                              placeholder="Votre nom complet"
                              className="form-input-profile"
                            />
                          </div>
                        </label>
                      </div>

                      <div className="form-group-profile">
                        <label className="form-label-profile">
                          <span className="label-text-profile">
                            Adresse email
                          </span>
                          <div className="input-group-profile">
                            <FiMail className="input-icon-profile" />
                            <input
                              type="email"
                              name="email"
                              value={form.email}
                              onChange={handleChange}
                              placeholder="votre.email@example.com"
                              className="form-input-profile"
                            />
                          </div>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Rôle et statut */}
                <div className="card card-profile-role">
                  <div className="card-header card-header-profile-role">
                    <h3 className="card-title card-title-profile-role">
                      Rôle et permissions
                    </h3>
                  </div>
                  <div className="card-body card-body-profile-role">
                    <div className="status-grid-profile">
                      <div className="status-item-profile">
                        <div className="status-label-profile">Rôle</div>
                        <div
                          className={`status-badge-profile status-badge-profile-role-${userRole.toLowerCase().replace(/\s+/g, "-")}`}
                        >
                          {userRole}
                        </div>
                      </div>
                      <div className="status-item-profile">
                        <div className="status-label-profile">
                          Statut administrateur
                        </div>
                        <div
                          className={`status-badge-profile ${isAdmin ? "status-badge-profile-admin-yes" : "status-badge-profile-admin-no"}`}
                        >
                          {isAdmin ? "Administrateur" : "Utilisateur"}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="tab-footer">
                <button
                  className="btn btn-secondary"
                  onClick={() => navigate(-1)}
                >
                  Annuler
                </button>
                <button
                  className={`btn btn-primary ${isSaving ? "loading" : ""}`}
                  onClick={handleSave}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <>
                      <div className="btn-spinner"></div>
                      <span>Enregistrement...</span>
                    </>
                  ) : (
                    <>
                      <FiSave size={18} />
                      <span>Enregistrer les modifications</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Onglet Sécurité */}
          {activeTab === "security" && (
            <div className="profile-tab">
              <div className="tab-header">
                <h2 className="tab-title">
                  <FiShield />
                  <span>Sécurité du compte</span>
                </h2>
                <p className="tab-description">
                  Gérez votre mot de passe et les paramètres de sécurité
                </p>
              </div>

              <div className="tab-content">
                <div className="card card-profile-password">
                  <div className="card-header card-header-profile-password">
                    <h3 className="card-title card-title-profile-password">
                      Changer le mot de passe
                    </h3>
                    <p className="card-subtitle-profile-password">
                      Utilisez un mot de passe fort pour protéger votre compte
                    </p>
                  </div>
                  <div className="card-body card-body-profile-password">
                    <div className="form-grid-profile">
                      <div className="form-group-profile">
                        <label className="form-label-profile">
                          <span className="label-text-profile">
                            Mot de passe actuel
                          </span>
                          <div className="input-group-profile">
                            <FiLock className="input-icon-profile" />
                            <input
                              type={showPwdFields.current ? "text" : "password"}
                              name="current_password"
                              value={pwdForm.current_password}
                              onChange={handlePwdChange}
                              placeholder="Entrez votre mot de passe actuel"
                              className="form-input-profile"
                            />
                            <button
                              type="button"
                              className="password-toggle-profile"
                              onClick={() => togglePwdVisibility("current")}
                            >
                              {showPwdFields.current ? <FiEyeOff /> : <FiEye />}
                            </button>
                          </div>
                        </label>
                      </div>

                      <div className="form-group-profile">
                        <label className="form-label-profile">
                          <span className="label-text-profile">
                            Nouveau mot de passe
                          </span>
                          <div className="input-group-profile">
                            <FiLock className="input-icon-profile" />
                            <input
                              type={showPwdFields.new ? "text" : "password"}
                              name="new_password"
                              value={pwdForm.new_password}
                              onChange={handlePwdChange}
                              placeholder="Entrez votre nouveau mot de passe"
                              className="form-input-profile"
                            />
                            <button
                              type="button"
                              className="password-toggle-profile"
                              onClick={() => togglePwdVisibility("new")}
                            >
                              {showPwdFields.new ? <FiEyeOff /> : <FiEye />}
                            </button>
                          </div>
                        </label>
                      </div>

                      <div className="form-group-profile">
                        <label className="form-label-profile">
                          <span className="label-text-profile">
                            Confirmer le mot de passe
                          </span>
                          <div className="input-group-profile">
                            <FiLock className="input-icon-profile" />
                            <input
                              type={showPwdFields.confirm ? "text" : "password"}
                              name="confirm_password"
                              value={pwdForm.confirm_password}
                              onChange={handlePwdChange}
                              placeholder="Confirmez votre nouveau mot de passe"
                              className="form-input-profile"
                            />
                            <button
                              type="button"
                              className="password-toggle-profile"
                              onClick={() => togglePwdVisibility("confirm")}
                            >
                              {showPwdFields.confirm ? <FiEyeOff /> : <FiEye />}
                            </button>
                          </div>
                        </label>
                      </div>
                    </div>

                    {/* Indicateur de force du mot de passe */}
                    <div className="password-strength-profile">
                      <div className="strength-header-profile">
                        <span>Force du mot de passe</span>
                        <span className="strength-value-profile">Moyen</span>
                      </div>
                      <div className="strength-bar-profile">
                        <div
                          className="strength-progress-profile"
                          style={{ width: "60%" }}
                        ></div>
                      </div>
                    </div>

                    {/* Exigences du mot de passe */}
                    <div className="password-requirements-profile">
                      <p className="requirements-title-profile">
                        Le mot de passe doit contenir :
                      </p>
                      <ul className="requirements-list-profile">
                        <li
                          className={`requirements-item-profile ${
                            pwdForm.new_password.length >= 8
                              ? "requirements-item-profile-valid"
                              : ""
                          }`}
                        >
                          <FiCheck size={14} />
                          Au moins 8 caractères
                        </li>
                        <li
                          className={`requirements-item-profile ${
                            /[A-Z]/.test(pwdForm.new_password)
                              ? "requirements-item-profile-valid"
                              : ""
                          }`}
                        >
                          <FiCheck size={14} />
                          Une majuscule
                        </li>
                        <li
                          className={`requirements-item-profile ${
                            /[0-9]/.test(pwdForm.new_password)
                              ? "requirements-item-profile-valid"
                              : ""
                          }`}
                        >
                          <FiCheck size={14} />
                          Un chiffre
                        </li>
                        <li
                          className={`requirements-item-profile ${
                            /[^A-Za-z0-9]/.test(pwdForm.new_password)
                              ? "requirements-item-profile-valid"
                              : ""
                          }`}
                        >
                          <FiCheck size={14} />
                          Un caractère spécial
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Session active */}
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">Session active</h3>
                  </div>
                  <div className="card-body">
                    <div className="session-info">
                      <div className="session-details">
                        <p className="session-device">
                          Navigateur:{" "}
                          {navigator.userAgent.split(") ")[0].split("(")[1]}
                        </p>
                        <p className="session-time">
                          Connecté depuis: {new Date().toLocaleString("fr-FR")}
                        </p>
                      </div>
                      <button className="btn btn-outline">
                        Déconnecter tous les appareils
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="tab-footer">
                <button
                  className="btn btn-secondary"
                  onClick={() => navigate(-1)}
                >
                  Annuler
                </button>
                <button
                  className={`btn btn-primary ${pwdSaving ? "loading" : ""}`}
                  onClick={handlePasswordSave}
                  disabled={pwdSaving}
                >
                  {pwdSaving ? (
                    <>
                      <div className="btn-spinner"></div>
                      <span>Mise à jour...</span>
                    </>
                  ) : (
                    <>
                      <FiKey size={18} />
                      <span>Mettre à jour le mot de passe</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
