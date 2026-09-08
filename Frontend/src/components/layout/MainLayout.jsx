import { useState, createContext, useEffect } from "react";
import { Outlet } from "react-router-dom";
import Header from "./Header";
import Sidebar from "./Sidebar";
import Footer from "./Footer";
import "./MainLayout.css";

/**
 * Context pour partager l'état du layout entre les composants
 */
export const LayoutContext = createContext();

/**
 * Composant MainLayout - Structure principale moderne
 */
export default function MainLayout() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem("theme");
    if (saved) return saved === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  // Gérer le responsive
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (!mobile) setIsMobileMenuOpen(false);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Appliquer le thème
  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      isDarkMode ? "dark" : "light",
    );
    localStorage.setItem("theme", isDarkMode ? "dark" : "light");
  }, [isDarkMode]);

  const toggleSidebar = () => {
    if (isMobile) {
      setIsMobileMenuOpen(!isMobileMenuOpen);
    } else {
      setIsCollapsed(!isCollapsed);
    }
  };

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  return (
    <LayoutContext.Provider
      value={{
        isCollapsed,
        setIsCollapsed,
        isMobile,
        isMobileMenuOpen,
        setIsMobileMenuOpen,
        isDarkMode,
        toggleTheme,
        toggleSidebar,
        closeMobileMenu,
      }}
    >
      <div
        className={`layout ${isCollapsed ? "sidebar-collapsed" : ""} ${
          isMobileMenuOpen ? "mobile-menu-open" : ""
        }`}
      >
        {/* Overlay mobile */}
        {isMobile && isMobileMenuOpen && (
          <div className="mobile-overlay" onClick={closeMobileMenu} />
        )}

        {/* Sidebar */}
        <Sidebar />

        {/* Main Wrapper */}
        <div className="layout-main">
          {/* Header */}
          <Header />

          {/* Contenu principal - Prend tout l'espace disponible */}
          <main className="layout-content">
            <div className="content-container">
              <Outlet />
            </div>
          </main>

          {/* Footer */}
          <Footer />
        </div>
      </div>
    </LayoutContext.Provider>
  );
}
