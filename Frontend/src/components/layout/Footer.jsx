import { useContext } from "react";
import { Link } from "react-router-dom";
import { LayoutContext } from "./MainLayout";
import { FiHelpCircle, FiMail, FiShield } from "react-icons/fi";
import "./Footer.css";

/**
 * Composant Footer - Pied de page moderne
 */
export default function Footer() {
  const { isCollapsed } = useContext(LayoutContext);
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-left">
          <span className="footer-copyright">
            © {currentYear} <strong>CoursSuprême</strong>. Tous droits réservés.
          </span>
        </div>

        <div className="footer-center">
          <span className="footer-tagline">
            Plateforme de Gestion des Poursuites Judiciaires
          </span>
        </div>

        <div className="footer-right">
          <nav className="footer-nav-fanilo">
            <Link to="/aide" className="footer-link" aria-label="Aide">
              <FiHelpCircle
                className="footer-icon-fanilo"
                title="Aide"
                aria-hidden={false}
              />
              <span>Aide</span>
            </Link>
            <Link to="/contact" className="footer-link" aria-label="Contact">
              <FiMail
                className="footer-icon-fanilo"
                title="Contact"
                aria-hidden={false}
              />
              <span>Contact</span>
            </Link>
            <Link
              to="/confidentialite"
              className="footer-link"
              aria-label="Confidentialité"
            >
              <FiShield
                className="footer-icon-fanilo"
                title="Confidentialité"
                aria-hidden={false}
              />
              <span>Confidentialité</span>
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
