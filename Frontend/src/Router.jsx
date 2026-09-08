import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import MainLayout from "./components/layout/MainLayout";

// Pages Utilisateurs
import Login from "./pages/Utilisateurs/Login";
import UtilisateursList from "./pages/Utilisateurs/UtilisateursList";
import UtilisateursCreate from "./pages/Utilisateurs/UtilisateursCreate";
import UtilisateursEdit from "./pages/Utilisateurs/UtilisateursEdit";
import UtilisateursDetail from "./pages/Utilisateurs/UtilisateursDetail";
import UtilisateursSearch from "./pages/Utilisateurs/UtilisateursSearch";
import AdminManagement from "./pages/Utilisateurs/AdminManagement";
import Profile from "./pages/Utilisateurs/Profile";

// Pages Rôles
import GreffierDashboard from "./pages/Greffier/GreffierDashboard";
import GreffierEnChefDashboard from "./pages/GreffierEnChef/GreffierEnChefDashboard";
import PPCSDashboard from "./pages/PPCS/PPCSDashboard";

// Pages DossiersPIL
import DossiersPILList from "./pages/DossiersPIL/DossiersPILList";
import RequettePourvoi from "./pages/DossiersPIL/RequettePourvoi";
import MemoireAmpliatif from "./pages/DossiersPIL/MemoireAmpliatif";
import MemoireDefense from "./pages/DossiersPIL/MemoireDefense";
import Rapport from "./pages/DossiersPIL/Rapport";
import DossiersConnexes from "./pages/DossiersPIL/DossiersConnexes";
import Audiances from "./pages/DossiersPIL/Audiances";

/**
 * Composant ProtectedRoute pour les routes protégées
 * Vérifie si l'utilisateur est authentifié
 */
function ProtectedRoute() {
  const token = localStorage.getItem("auth_token");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return <MainLayout />;
}

/**
 * Configuration des routes de l'application
 */
export default function AppRouter() {
  return (
    <Router>
      <Routes>
        {/* Routes Publiques */}
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Routes Protégées avec MainLayout */}
        <Route element={<ProtectedRoute />}>
          <Route path="/utilisateurs" element={<UtilisateursList />} />
          <Route path="/utilisateurs/create" element={<UtilisateursCreate />} />
          <Route path="/utilisateurs/:id/edit" element={<UtilisateursEdit />} />
          <Route path="/utilisateurs/:id" element={<UtilisateursDetail />} />
          <Route path="/utilisateurs/search" element={<UtilisateursSearch />} />
          <Route path="/utilisateurs/admin" element={<AdminManagement />} />
          <Route path="/profile" element={<Profile />} />

          {/* Routes Dashboards */}
          <Route path="/greffier" element={<GreffierDashboard />} />
          <Route
            path="/greffier-en-chef"
            element={<GreffierEnChefDashboard />}
          />
          <Route path="/ppcs" element={<PPCSDashboard />} />

          {/* Routes DossiersPIL */}
          <Route path="/dossiers-pil" element={<DossiersPILList />} />
          <Route path="/dossiers-pil/pourvoi" element={<RequettePourvoi />} />
          <Route
            path="/dossiers-pil/ampliatif"
            element={<MemoireAmpliatif />}
          />
          <Route path="/dossiers-pil/defense" element={<MemoireDefense />} />
          <Route path="/dossiers-pil/rapport" element={<Rapport />} />
          <Route path="/dossiers-pil/connexe" element={<DossiersConnexes />} />
          <Route path="/dossiers-pil/audiances" element={<Audiances />} />
        </Route>

        {/* Route par défaut */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}
