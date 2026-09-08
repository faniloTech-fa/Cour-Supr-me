import React from "react";
import "./PPCSDashboard.css";

const PPCSDashboard = () => {
  return (
    <div className="ppcs-dashboard">
      <h1>Tableau de Bord - PPCS</h1>
      <p>
        Bienvenue sur le tableau de bord du Pôle de Pilotage de la Cour Suprême.
      </p>

      <div className="dashboard-tabs">
        <div className="tab-content">
          <h2>Gestion des Bordereaux</h2>
          <p>Gérez les bordereaux d'enregistrement des dossiers.</p>
        </div>

        <div className="tab-content">
          <h2>Suivi des Rapporteurs</h2>
          <p>Suivez les rapporteurs et leurs attributions.</p>
        </div>

        <div className="tab-content">
          <h2>Statistiques Globales</h2>
          <p>Consultez les statistiques et indicateurs clés.</p>
        </div>

        <div className="tab-content">
          <h2>Archivage</h2>
          <p>Gérez l'archivage des dossiers clos.</p>
        </div>
      </div>
    </div>
  );
};

export default PPCSDashboard;
