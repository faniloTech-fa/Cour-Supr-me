import { useState, useEffect, useRef, useCallback, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { LayoutContext } from "./MainLayout";
import {
  FiMenu,
  FiChevronDown,
  FiUser,
  FiSettings,
  FiHelpCircle,
  FiLogOut,
} from "react-icons/fi";
import "./Header.css";
import api, { buildBackendUrl } from "../../services/api";
import API_ROUTES from "../../services/apiRoutes";

/**
 * Composant Header - Navigation principale moderne
 */
export default function Header() {
  const navigate = useNavigate();
  const { toggleSidebar, isCollapsed } = useContext(LayoutContext);

  const [user, setUser] = useState(null);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const [isScrolled, setIsScrolled] = useState(false);

  const headerRightRef = useRef(null);

  const userMenuRef = useRef(null);
  const refreshTimerRef = useRef(null);

  // Charger les données utilisateur avec timeout et fallback
  useEffect(() => {
    let cancelled = false;
    let timeoutId = null;

    const loadProfile = async () => {
      try {
        // Timeout de 5 secondes pour l'appel API
        const controller = new AbortController();
        timeoutId = setTimeout(() => controller.abort(), 5000);

        const resp = await api.get(API_ROUTES.AUTH.ME, {
          signal: controller.signal,
        });

        clearTimeout(timeoutId);
        const payload = resp.data?.data || resp.data || null;

        if (!cancelled && payload) {
          const u = {
            id: payload.id,
            nom:
              payload.nom ||
              payload.name ||
              localStorage.getItem("savedUsername") ||
              "Utilisateur",
            email: payload.email || "utilisateur@courssupreme.mg",
            role:
              payload.role || localStorage.getItem("userRoleRaw") || "Greffier",
            initials: (
              payload.nom ||
              payload.name ||
              localStorage.getItem("savedUsername") ||
              "U"
            )
              .charAt(0)
              .toUpperCase(),
            url_photo_profile: payload.url_photo_profile || null,
            est_admin: payload.est_admin || false,
          };
          setUser(u);
        }
      } catch (e) {
        console.warn("[Header] could not fetch profile, using fallback", e);
        // Utiliser les données du localStorage comme fallback
        const fallback = {
          nom: localStorage.getItem("savedUsername") || "Utilisateur",
          email: "utilisateur@courssupreme.mg",
          role: localStorage.getItem("userRoleRaw") || "Greffier",
          initials: (localStorage.getItem("savedUsername") || "U")
            .charAt(0)
            .toUpperCase(),
          url_photo_profile: null,
          est_admin: localStorage.getItem("userIsAdmin") === "true",
        };
        if (!cancelled) setUser(fallback);
      }
    };

    // Charger les données en parallèle
    loadProfile();

    // Proactive token refresh: attempt refresh periodically while user is active
    const startProactiveRefresh = () => {
      const interval = 4 * 60 * 1000;
      if (refreshTimerRef.current) clearInterval(refreshTimerRef.current);
      refreshTimerRef.current = setInterval(async () => {
        try {
          const resp = await api.post(API_ROUTES.AUTH.REFRESH);
          const newToken = resp.data?.access_token || resp.data?.token;
          if (newToken) {
            localStorage.setItem("auth_token", newToken);
            api.defaults.headers.common["Authorization"] = `Bearer ${newToken}`;
            console.debug("[Header] token refreshed proactively");
          }
        } catch (e) {
          console.warn("[Header] proactive refresh failed:", e);
        }
      }, interval);
    };

    if (localStorage.getItem("auth_token")) startProactiveRefresh();

    return () => {
      cancelled = true;
      if (timeoutId) clearTimeout(timeoutId);
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
    };
  }, []);

  // Compute formal header title based on stored role
  const getFormalTitle = (roleRaw) => {
    if (!roleRaw) return "Tableau de bord";
    const r = roleRaw.toString().toLowerCase();
    if (
      r.includes("greffier en chef") ||
      r.includes("greffier_en_chef") ||
      r.includes("greffier-en-chef")
    ) {
      return "Espace de travail dédié à la gestion du PIL pour Greffier en Chef";
    }
    if (r.includes("greffier")) {
      return "Espace de travail dédié à la gestion du PIL pour Greffier";
    }
    if (r.includes("ppcs") || r.includes("ppcs")) {
      return "Espace de travail dédié à la gestion du PIL pour PPCS";
    }
    // default polite phrase
    return "Interface de travail pour la gestion des PIL";
  };

  // Scroll detection
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Click outside handler
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Keep CSS variable `--header-right-width` in sync with actual header right width
  useEffect(() => {
    const updateHeaderRightWidth = () => {
      try {
        const el = headerRightRef.current;
        const width = el ? el.getBoundingClientRect().width : 0;
        // add small buffer for spacing
        document.documentElement.style.setProperty(
          "--header-right-width",
          `${Math.ceil(width + 24)}px`,
        );
      } catch (e) {
        // ignore
      }
    };

    updateHeaderRightWidth();
    window.addEventListener("resize", updateHeaderRightWidth);
    return () => window.removeEventListener("resize", updateHeaderRightWidth);
  }, [showUserMenu]);

  // Keyboard shortcut pour la recherche
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Close menus on Escape
      if (e.key === "Escape") {
        setShowUserMenu(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await api.post(API_ROUTES.AUTH.LOGOUT);
    } catch (e) {
      console.warn(
        "[Header] logout request failed, proceeding to clear local data",
        e,
      );
    }

    // Clear client-side auth state regardless of server response
    localStorage.removeItem("auth_token");
    localStorage.removeItem("savedUsername");
    localStorage.removeItem("userRole");
    localStorage.removeItem("userRoleRaw");
    localStorage.removeItem("userIsAdmin");
    setUser(null);
    navigate("/login");
  }, [navigate]);

  const getPhotoUrl = (url) => {
    try {
      return buildBackendUrl(url);
    } catch (err) {
      console.warn("getPhotoUrl error:", err);
    }
    return url;
  };

  if (!user) {
    // Rendre un skeleton/placeholder au lieu de bloquer complètement
    return (
      <header className="header">
        <div className="header-content">
          <div className="header-left">
            <div className="menu-toggle" style={{ visibility: "hidden" }} />
            <div className="header-title" style={{ visibility: "hidden" }}>
              <h1>Chargement...</h1>
            </div>
          </div>
          <div
            className="header-right"
            ref={headerRightRef}
            style={{ visibility: "hidden" }}
          >
            <div className="header-icon-btn" />
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className={`header ${isScrolled ? "scrolled" : ""}`}>
      <div className="header-content">
        {/* Left Section */}
        <div className="header-left">
          <button
            className="menu-toggle"
            onClick={toggleSidebar}
            aria-label="Toggle menu"
          >
            <FiMenu title="Menu" aria-hidden={false} className="icon-menu" />
            {/* Profile modal moved to dedicated Profile page/component */}
          </button>

          {/* Breadcrumb / Page title (optional) */}
          <div className="header-title">
            <h1>
              {getFormalTitle(localStorage.getItem("userRoleRaw") || user.role)}
            </h1>
          </div>
        </div>

        {/* Center intentionally removed (search) */}

        {/* Right Section */}
        <div className="header-right" ref={headerRightRef}>
          {/* Theme toggle removed */}

          <div className="header-divider" />

          {/* User Menu */}
          <div className="dropdown-container" ref={userMenuRef}>
            <button
              className={`user-menu-trigger ${showUserMenu ? "active" : ""}`}
              onClick={() => {
                setShowUserMenu(!showUserMenu);
              }}
            >
              <div className="user-avatar">
                {getPhotoUrl(user.url_photo_profile) ? (
                  <img
                    src={getPhotoUrl(user.url_photo_profile)}
                    alt={user.nom}
                    className="avatar-image"
                  />
                ) : (
                  <span>{user.initials}</span>
                )}
              </div>
              <div className="user-info">
                <span className="user-name">{user.nom}</span>
                <span className="user-role">{user.role}</span>
              </div>
              <svg
                className="chevron"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                {/* replaced by react-icon below for consistency */}
              </svg>
              <FiChevronDown
                className="chevron"
                title="Ouvrir le menu utilisateur"
                aria-hidden={false}
              />
            </button>

            {showUserMenu && (
              <div className="dropdown-menu user-dropdown">
                <div className="user-dropdown-header">
                  <div className="user-avatar large">
                    {getPhotoUrl(user.url_photo_profile) ? (
                      <img
                        src={getPhotoUrl(user.url_photo_profile)}
                        alt={user.nom}
                        className="avatar-image"
                      />
                    ) : (
                      <span>{user.initials}</span>
                    )}
                  </div>
                  <div className="user-details">
                    <span className="user-name">{user.nom}</span>
                    <span className="user-email">{user.email}</span>
                  </div>
                </div>

                <div className="dropdown-divider" />

                <div className="dropdown-items">
                  <button
                    className="dropdown-item"
                    onClick={() => {
                      setShowUserMenu(false);
                      navigate("/profile");
                    }}
                  >
                    <FiUser title="Mon profil" aria-hidden={false} />
                    <span>Mon profil</span>
                  </button>
                  <button
                    className="dropdown-item"
                    onClick={() => navigate("/parametres")}
                  >
                    <FiSettings title="Paramètres" aria-hidden={false} />
                    <span>Paramètres</span>
                  </button>
                  <button
                    className="dropdown-item"
                    onClick={() => navigate("/aide")}
                  >
                    <FiHelpCircle title="Aide & Support" aria-hidden={false} />
                    <span>Aide & Support</span>
                  </button>
                </div>

                <div className="dropdown-divider" />

                <button className="dropdown-item logout" onClick={handleLogout}>
                  <FiLogOut title="Déconnexion" aria-hidden={false} />
                  <span>Déconnexion</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
