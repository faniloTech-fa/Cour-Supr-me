import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useApi } from "../../hooks/useApi";
import { API_ROUTES } from "../../services/apiRoutes";
import { useToast, ToastContainer } from "../../components/Toast/Toast";
import "./Login.css";
import logo from "../../assets/logoCourSuprême.png";
import bgImage from "../../assets/fondCourSupreme.jpg";

/**
 * Composant de connexion moderne avec animations fluides
 */
export default function Login() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ nom: "", password: "" });
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { loading, execute } = useApi(API_ROUTES.AUTH.LOGIN, "post");
  const isMountedRef = useRef(true);
  const passwordInputRef = useRef(null);
  const formRef = useRef(null);
  const formSectionRef = useRef(null);

  const {
    toasts,
    removeToast,
    success: showSuccess,
    error: showError,
  } = useToast();

  // Animation d'entrée
  useEffect(() => {
    console.log("[Login] component mounted");
    const timer = setTimeout(() => setIsLoaded(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Gestion du changement de champs
  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }, []);

  // Gestion du focus
  const handleFocus = useCallback((fieldName) => {
    setFocusedField(fieldName);
  }, []);

  const handleBlur = useCallback(() => {
    setFocusedField(null);
  }, []);

  // Soumission du formulaire
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    // Validation avec animation de shake
    if (!formData.nom.trim() || !formData.password.trim()) {
      showError("Veuillez remplir tous les champs");
      formRef.current?.classList.add("shake");
      setTimeout(() => formRef.current?.classList.remove("shake"), 600);
      return;
    }

    if (formData.password.length < 4) {
      showError("Le mot de passe doit contenir au moins 4 caractères");
      formRef.current?.classList.add("shake");
      setTimeout(() => formRef.current?.classList.remove("shake"), 600);
      return;
    }

    setIsSubmitting(true);

    try {
      console.log("[Login] submitting formData:", formData);
      const response = await execute(formData);
      console.log("[Login] raw execute() response:", response);
      const token =
        response?.access_token ||
        response?.token ||
        response?.data?.access_token ||
        response?.data?.token;
      console.debug("[Login] extracted token:", token);

      if (!token) {
        throw new Error("Aucun token reçu");
      }

      localStorage.setItem("auth_token", token);
      console.log("[Login] token saved to localStorage (auth_token)");

      if (rememberMe) {
        localStorage.setItem("savedUsername", formData.nom);
        localStorage.setItem("rememberMe", "true");
      } else {
        localStorage.removeItem("savedUsername");
        localStorage.setItem("rememberMe", "false");
      }

      // Extract token/user data that might be nested under `data` (axios) or at root
      const respData = response?.data || response;

      // Helper: extract role from various possible shapes
      const extractRole = (r) => {
        if (!r) return null;
        const maybeRole = r.user?.role ?? r.user?.roles ?? r.role ?? r.roles;
        if (Array.isArray(maybeRole)) return maybeRole[0];
        if (typeof maybeRole === "object") return maybeRole?.name ?? null;
        return maybeRole ?? null;
      };

      const normalize = (s) => {
        if (!s && s !== 0) return "";
        try {
          return s
            .toString()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();
        } catch (e) {
          return s.toString().toLowerCase().trim();
        }
      };

      const roleRoutes = new Map([
        ["greffier", "/greffier"],
        ["greffier en chef", "/greffier-en-chef"],
        ["ppcs", "/ppcs"],
      ]);

      const userRoleRaw = extractRole(respData);
      const userRole = normalize(userRoleRaw);

      // Persist role and admin flag for other UI parts (header, sidebar)
      try {
        if (userRole) localStorage.setItem("userRole", userRole);
        if (userRoleRaw) localStorage.setItem("userRoleRaw", userRoleRaw);
        const estAdmin =
          respData?.user?.est_admin ?? respData?.est_admin ?? false;
        localStorage.setItem("userIsAdmin", estAdmin ? "true" : "false");
        console.debug("[Login] persisted userIsAdmin:", estAdmin);
      } catch (e) {
        console.warn(
          "[Login] could not persist userRole/est_admin to localStorage",
          e,
        );
      }

      if (userRole === "rapporteur") {
        showSuccess("Fonctionnalités Rapporteur bientôt disponibles !");
        console.debug(
          "[Login] role is Rapporteur — delaying redirect to /utilisateurs",
        );
        setTimeout(() => navigate("/utilisateurs", { replace: true }), 3000);
        return;
      }

      const redirectPath = roleRoutes.get(userRole) || "/utilisateurs";

      showSuccess(
        `Bienvenue ${respData.user?.nom || respData.user?.name || ""} !`,
      );

      console.log(
        "[Login] respData:",
        respData,
        "userRoleRaw:",
        userRoleRaw,
        "normalizedRole:",
        userRole,
        "redirectPath:",
        redirectPath,
      );

      // Build absolute URL for reliable comparison and fallback
      const targetUrl = new URL(redirectPath, window.location.origin).href;
      console.log("[Login] targetUrl:", targetUrl);

      // Force full-page redirect immediately to guarantee navigation away from /login
      try {
        console.log("[Login] Forcing full redirect to:", targetUrl);
        window.location.assign(targetUrl);
        return;
      } catch (e) {
        console.error(
          "[Login] window.location.assign failed, falling back to SPA navigate:",
          e,
        );
        try {
          navigate(redirectPath, { replace: true });
        } catch (ne) {
          console.error("[Login] SPA navigate also failed:", ne);
        }
      }

      // Fallback timed navigation (shouldn't reach when mounted)
      setTimeout(() => {
        if (isMountedRef.current) {
          console.log("[Login] Timed navigate to:", redirectPath);
          try {
            navigate(redirectPath, { replace: true });
          } catch (e) {
            window.location.href = redirectPath;
          }
        }
      }, 1200);
    } catch (err) {
      console.error("[Login] login error:", err);
      try {
        console.error("[Login] err.response:", err.response);
        console.error("[Login] err.response.status:", err.response?.status);
        console.error("[Login] err.response.data:", err.response?.data);
      } catch (e) {
        console.error("[Login] error while logging error response:", e);
      }

      const errorMessage =
        err.response?.data?.message ||
        (err.response?.status === 401
          ? "Identifiants incorrects"
          : err.response?.status === 422
            ? "Données invalides"
            : err.message || "Erreur de connexion");

      showError(errorMessage);
      formRef.current?.classList.add("shake");
      setTimeout(() => formRef.current?.classList.remove("shake"), 600);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle visibilité mot de passe
  const togglePasswordVisibility = useCallback(() => {
    setShowPassword((prev) => !prev);
    passwordInputRef.current?.focus();
  }, []);

  // Effet ripple
  const createRipple = useCallback((e) => {
    const button = e.currentTarget;
    const rect = button.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;

    const ripple = document.createElement("span");
    ripple.className = "ripple";
    ripple.style.cssText = `width:${size}px;height:${size}px;left:${x}px;top:${y}px`;

    button.querySelectorAll(".ripple").forEach((r) => r.remove());
    button.appendChild(ripple);

    setTimeout(() => ripple.remove(), 800);
  }, []);

  // Restaurer username sauvegardé
  useEffect(() => {
    const savedUsername = localStorage.getItem("savedUsername");
    const shouldRemember = localStorage.getItem("rememberMe") === "true";

    if (shouldRemember && savedUsername) {
      setFormData((prev) => ({ ...prev, nom: savedUsername }));
      setRememberMe(true);
    }
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Effet parallax
  useEffect(() => {
    let rafId;
    const handleMove = (e) => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const x = e.clientX || e.touches?.[0]?.clientX || 0;
        const y = e.clientY || e.touches?.[0]?.clientY || 0;
        const xPercent = (x / window.innerWidth - 0.5) * 2;
        const yPercent = (y / window.innerHeight - 0.5) * 2;

        document.documentElement.style.setProperty(
          "--mouse-x",
          `${xPercent * 15}px`,
        );
        document.documentElement.style.setProperty(
          "--mouse-y",
          `${yPercent * 15}px`,
        );
      });
    };

    window.addEventListener("mousemove", handleMove, { passive: true });
    window.addEventListener("touchmove", handleMove, { passive: true });

    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("touchmove", handleMove);
      cancelAnimationFrame(rafId);
    };
  }, []);

  // Appliquer le background uniquement à la section formulaire
  useEffect(() => {
    const el = formSectionRef.current;
    if (el) {
      el.classList.add("has-bg-image");
      // keep a minimum height so background covers the viewport
      el.style.minHeight = "100vh";
    }

    // Ensure page body can scroll/behave normally
    const prevBodyStyle = document.body.style.cssText;
    const prevDocStyle = document.documentElement.style.cssText;

    document.body.style.overflow = "auto";
    document.documentElement.style.overflow = "auto";

    return () => {
      if (el) {
        el.classList.remove("has-bg-image");
        el.style.minHeight = "";
      }
      document.body.style.cssText = prevBodyStyle || "";
      document.documentElement.style.cssText = prevDocStyle || "";
    };
  }, [formSectionRef]);

  return (
    <div className={`login-container ${isLoaded ? "loaded" : ""}`}>
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* Particules animées */}
      <div className="particles">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="particle"
            style={{
              "--delay": `${Math.random() * 5}s`,
              "--duration": `${15 + Math.random() * 10}s`,
              "--x": `${Math.random() * 100}%`,
              "--size": `${2 + Math.random() * 4}px`,
            }}
          />
        ))}
      </div>

      {/* Background avec formes animées */}
      <div className="login-background">
        <div className="bg-gradient" />
        <div className="bg-shape bg-shape-1" />
        <div className="bg-shape bg-shape-2" />
        <div className="bg-shape bg-shape-3" />
        <div className="bg-glow" />
      </div>

      <div className="login-content">
        {/* Section Branding */}
        <aside className="login-branding">
          <div className="branding-inner">
            <div className="logo-container">
              <div className="logo-wrapper">
                <div className="logo-glow" />
                <div className="logo-avatar">
                  <img
                    src={logo}
                    alt="Cour Suprême"
                    className="login-brand-logo"
                  />
                </div>
              </div>
              <div className="logo-text-wrapper">
                <h1 className="logo-text">Cour Suprême</h1>
                <div className="logo-underline" />
              </div>
            </div>

            <p className="branding-subtitle">
              <span className="subtitle-icon">⚖️</span>
              Plateforme de Gestion des PIL
            </p>

            <div className="branding-features">
              {[
                {
                  icon: (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                  ),
                  title: "Sécurisé",
                  desc: "Cryptage de bout en bout",
                },
                {
                  icon: (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12,6 12,12 16,14" />
                    </svg>
                  ),
                  title: "Temps Réel",
                  desc: "Synchronisation instantanée",
                },
                {
                  icon: (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                  ),
                  title: "Support Expert",
                  desc: "Assistance professionnelle",
                },
              ].map((feature, index) => (
                <div
                  key={index}
                  className="feature-item"
                  style={{ "--delay": `${0.3 + index * 0.1}s` }}
                >
                  <div className="feature-icon">{feature.icon}</div>
                  <div className="feature-text">
                    <span className="feature-title">{feature.title}</span>
                    <span className="feature-desc">{feature.desc}</span>
                  </div>
                  <div className="feature-arrow">→</div>
                </div>
              ))}
            </div>
          </div>

          <div className="branding-decoration">
            <div className="decoration-circle decoration-circle-1" />
            <div className="decoration-circle decoration-circle-2" />
            <div className="decoration-circle decoration-circle-3" />
          </div>
        </aside>

        {/* Section Formulaire */}
        <main ref={formSectionRef} className="login-form-section">
          <div className="form-card">
            <header className="form-header">
              <div className="header-icon-wrapper">
                <div className="header-icon-bg" />
                <div className="header-icon">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </div>
              </div>
              <h2 className="form-title">Connexion</h2>
              <p className="form-subtitle">Accédez à votre espace sécurisé</p>
            </header>

            <form ref={formRef} onSubmit={handleSubmit} className="login-form">
              {/* Champ Nom d'utilisateur ou Email */}
              <div
                className={`form-group ${focusedField === "nom" ? "focused" : ""} ${formData.nom ? "filled" : ""}`}
              >
                <div className="input-wrapper">
                  <div className="input-icon">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  </div>
                  <input
                    type="text"
                    id="nom"
                    name="nom"
                    value={formData.nom}
                    onChange={handleChange}
                    onFocus={() => handleFocus("nom")}
                    onBlur={handleBlur}
                    disabled={loading || isSubmitting}
                    required
                    autoComplete="username"
                    className="form-input"
                    placeholder=" "
                  />
                  <label htmlFor="nom" className="form-label">
                    Nom d'utilisateur ou Email
                  </label>
                  <div className="input-border" />
                  <div className="input-highlight" />
                </div>
              </div>

              {/* Champ Mot de passe */}
              <div
                className={`form-group ${focusedField === "password" ? "focused" : ""} ${formData.password ? "filled" : ""}`}
              >
                <div className="input-wrapper">
                  <div className="input-icon">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                  </div>
                  <input
                    ref={passwordInputRef}
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    onFocus={() => handleFocus("password")}
                    onBlur={handleBlur}
                    disabled={loading || isSubmitting}
                    required
                    autoComplete="current-password"
                    className="form-input"
                    placeholder=" "
                  />
                  <label htmlFor="password" className="form-label">
                    Mot de passe
                  </label>
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={togglePasswordVisibility}
                    tabIndex="-1"
                    aria-label={showPassword ? "Masquer" : "Afficher"}
                  >
                    <div className="toggle-icon-wrapper">
                      <svg
                        className={`toggle-icon ${showPassword ? "hidden" : "visible"}`}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                      <svg
                        className={`toggle-icon ${showPassword ? "visible" : "hidden"}`}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    </div>
                  </button>
                  <div className="input-border" />
                  <div className="input-highlight" />
                </div>
              </div>

              {/* Options */}
              <div className="form-options">
                <label className="checkbox-container">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    disabled={loading || isSubmitting}
                  />
                  <span className="checkmark">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    >
                      <polyline points="20,6 9,17 4,12" />
                    </svg>
                  </span>
                  <span className="checkbox-text">Se souvenir de moi</span>
                </label>

                <button
                  type="button"
                  className="forgot-password"
                  onClick={() => showError("Contactez l'administrateur")}
                >
                  Mot de passe oublié ?
                </button>
              </div>

              {/* Bouton Submit */}
              <button
                type="submit"
                className={`btn-submit ${loading || isSubmitting ? "loading" : ""}`}
                disabled={loading || isSubmitting}
                onMouseDown={createRipple}
              >
                <span className="btn-bg" />
                <span className="btn-content">
                  {loading || isSubmitting ? (
                    <>
                      <div className="spinner">
                        <div className="spinner-ring" />
                        <div className="spinner-ring" />
                        <div className="spinner-ring" />
                      </div>
                      <span>Connexion...</span>
                    </>
                  ) : (
                    <>
                      <span>Se connecter</span>
                      <svg
                        className="btn-arrow"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12,5 19,12 12,19" />
                      </svg>
                    </>
                  )}
                </span>
                <span className="btn-shine" />
              </button>
            </form>

            <footer className="form-footer">
              <div className="footer-divider">
                <span>Besoin d'aide ?</span>
              </div>
              <a href="mailto:admin@courssupreme.fr" className="footer-link">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
                Contacter l'administrateur
              </a>
            </footer>
          </div>

          <p className="copyright">
            © {new Date().getFullYear()} Cour Suprême. Tous droits réservés.
          </p>
        </main>
      </div>
    </div>
  );
}
