import React from "react";
import "./GreffierEnChefDashboard.css";

const GreffierEnChefDashboard = () => {
  return (
    <div className="greffier-en-chef-dashboard">
      <h1>Tableau de Bord - Greffier en Chef</h1>
      <p>Bienvenue sur le tableau de bord du Greffier en Chef.</p>

      <div className="dashboard-tabs">
        <div className="tab-content">
          <h2>Gestion des Utilisateurs</h2>
          <p>Supervisez et gérez tous les utilisateurs du système.</p>
        </div>

        <div className="tab-content">
          <h2>Supervision des Greffiers</h2>
          <p>Supervisez le travail des greffiers assignés.</p>
        </div>

        <div className="tab-content">
          <h2>Rapports Généraux</h2>
          <p>Consultez les rapports généraux et statistiques.</p>
        </div>

        <div className="tab-content">
          <h2>Configuration</h2>
          <p>Configurez les paramètres du système.</p>
        </div>
      </div>
    </div>
  );
};

export default GreffierEnChefDashboard;
