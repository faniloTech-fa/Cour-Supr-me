import React from "react";
import { NavLink } from "react-router-dom";
import "./GreffierDashboard.css";

const QuickCard = ({ to, title, desc }) => (
  <NavLink to={to} className="tab-content quick-card">
    <h2>{title}</h2>
    <p>{desc}</p>
  </NavLink>
);

const GreffierDashboard = () => {
  return (
    <div className="greffier-dashboard">
      <h1>Tableau de Bord - Greffier</h1>
      <p>Bienvenue sur le tableau de bord du Greffier.</p>

      <div className="dashboard-tabs">
        <QuickCard
          to="/dossiers-pil"
          title="Dossiers PIL"
          desc="Voir, créer et gérer les dossiers PIL"
        />

        <QuickCard
          to="/reclamations"
          title="Réclamations"
          desc="Gérer les réclamations et leur statut"
        />

        <QuickCard
          to="/notifications"
          title="Notifications"
          desc="Consulter et envoyer des notifications"
        />

        <QuickCard
          to="/bordereaux"
          title="Bordereaux"
          desc="Préparer et envoyer des bordereaux"
        />

        <QuickCard
          to="/dossiers-pil/stats"
          title="Statistiques"
          desc="Consulter les statistiques et rapports"
        />
      </div>
    </div>
  );
};

export default GreffierDashboard;
