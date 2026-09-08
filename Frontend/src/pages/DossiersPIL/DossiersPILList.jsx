import { useState, useEffect, useCallback } from "react";
import jsPDF from "jspdf";
import api from "../../services/api";
import { useToast } from "../../components/Toast/Toast";
import { API_ROUTES } from "../../services/apiRoutes";
import DossiersPILForm from "./DossiersPILForm";
import DossiersPILEditForm from "./DossiersPILEditForm"; // ✅ Import du formulaire d'édition
import FileUploadModal from "./FileUploadModal";
import downloadDossierFile from "../../services/fileDownloadService";
import "./DossiersPILList.css";
import {
  FiSearch,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiEye,
  FiFilter,
  FiChevronLeft,
  FiChevronRight,
  FiChevronsLeft,
  FiChevronsRight,
  FiDownload,
  FiRefreshCw,
  FiFileText,
  FiCalendar,
  FiUser,
  FiHash,
  FiMoreVertical,
  FiCheckCircle,
  FiAlertCircle,
  FiClock,
  FiArchive,
  FiX,
  FiFile,
  FiPlusCircle,
} from "react-icons/fi";

const STATUS = {
  ENROLLE: "enrolle",
  NOT_ENROLLE: "not_enrolle",
};

const STATUS_CONFIG = {
  [STATUS.ENROLLE]: {
    label: "Enrôlé",
    color: "#10b981",
    bg: "#d1fae5",
    icon: <FiCheckCircle />,
  },
  [STATUS.NOT_ENROLLE]: {
    label: "Non Enrôlé",
    color: "#f59e0b",
    bg: "#fef3c7",
    icon: <FiAlertCircle />,
  },
};

export default function DossiersPILList() {
  const [dossiers, setDossiers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedDossier, setSelectedDossier] = useState(null);
  const [showActionsMenu, setShowActionsMenu] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false); // ✅ État pour le formulaire d'édition
  const [editingDossier, setEditingDossier] = useState(null); // ✅ Dossier en cours d'édition
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadTargetDossier, setUploadTargetDossier] = useState(null);
  const [dossierDetailsCache, setDossierDetailsCache] = useState({}); // ✅ Cache local
  const [filters, setFilters] = useState({
    status: "",
    created_at: "",
    date_depot_pourvoi: "",
    date_depot_ampliatif: "",
    date_depot_defense: "",
    date_depot_rapporteur: "",
    date_audience: "",
  });
  const [showFilters, setShowFilters] = useState(false);

  const { success, error } = useToast();

  const fetchDossiers = useCallback(
    async (page, search, filterValues) => {
      setLoading(true);
      try {
        // ✅ Si un filtre est appliqué OU si c'est le montage initial, charger 100 dossiers
        // Ignorer le flag _initialLoad (il sert uniquement à signaler le chargement initial)
        const isFiltering =
          filterValues._initialLoad ||
          Object.values(filterValues).some(Boolean) ||
          search;
        const perPage = isFiltering ? "100" : "4";

        const params = new URLSearchParams({
          page: page.toString(),
          per_page: perPage,
        });

        if (search) {
          params.append("search", search);
        }

        // Ne pas ajouter les clés qui commencent par _ (comme _initialLoad)
        Object.entries(filterValues).forEach(([key, value]) => {
          if (value && !key.startsWith("_")) params.append(key, value);
        });

        console.log(
          "📡 Appel API:",
          `${API_ROUTES.DOSSIERS_PIL.LIST}?${params.toString()}`,
        );
        const startTime = performance.now();

        const response = await api.get(
          `${API_ROUTES.DOSSIERS_PIL.LIST}?${params.toString()}`,
        );

        const endTime = performance.now();
        const duration = (endTime - startTime).toFixed(2);

        const data = response.data;

        console.log("✅ Réponse API (téléchargée en " + duration + "ms):", {
          totalDossiers: data.data?.length,
          paginationTotal: data.pagination?.total,
          currentPage: data.pagination?.current_page,
          perPage: perPage,
          isFiltering: isFiltering,
        });

        setDossiers(data.data || []);
        setTotalPages(data.pagination?.last_page || 1);
        setTotalItems(data.pagination?.total || 0);
      } catch (err) {
        const errorInfo = {
          status: err.response?.status,
          statusText: err.response?.statusText,
          message: err.message,
          code: err.code,
          timeout: err.code === "ECONNABORTED" ? true : false,
          url: err.config?.url,
        };

        console.error("❌ Erreur API détaillée:", errorInfo);

        // Message d'erreur personnalisé selon le type
        let errorMessage = "Erreur lors du chargement des dossiers";
        if (err.code === "ECONNABORTED") {
          errorMessage =
            "Délai d'attente dépassé. Le serveur met trop de temps à répondre. Veuillez réessayer.";
        } else if (err.response?.status === 404) {
          errorMessage = "Endpoint non trouvé";
        } else if (err.response?.status >= 500) {
          errorMessage = "Erreur serveur. Veuillez contacter l'administrateur.";
        } else if (!err.response) {
          errorMessage =
            "Erreur de connexion. Vérifiez votre connexion réseau.";
        }

        error(errorMessage);
      } finally {
        setLoading(false);
      }
    },
    [error],
  );

  // ✅ EFFET 1: Charger ALL les dossiers UNE SEULE FOIS au montage (pas de rechargement à chaque page)
  // Charge avec per_page=100 pour avoir toutes les données disponibles
  useEffect(() => {
    // Vérifier s'il y a des filtres ou search actifs
    const hasActiveFilters = searchTerm || Object.values(filters).some(Boolean);

    // Si filtres actifs, ne pas charger les dossiers de base
    if (hasActiveFilters) {
      return;
    }

    // Charger TOUTES les données une seule fois (per_page=100)
    // Ne pas dépendre de currentPage pour éviter les rechargements
    // Utiliser _initialLoad pour signaler que c'est le montage initial et on veut charger tout
    setLoading(true);
    const timeoutId = setTimeout(() => {
      fetchDossiers(1, "", { _initialLoad: true });
    }, 300);

    return () => clearTimeout(timeoutId);
  }, []);

  // ✅ EFFET 2: Réinitialiser à la page 1 quand la recherche/filtres changent
  // (Pas d'appel API - le filtrage se fait localement dans getFilteredDossiers())
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filters]);

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce dossier ?"))
      return;

    try {
      await api.delete(API_ROUTES.DOSSIERS_PIL.DELETE(id));
      setDossiers(dossiers.filter((d) => d.id !== id));
      // ✅ Nettoyer le cache du dossier supprimé
      setDossierDetailsCache((prev) => {
        const newCache = { ...prev };
        delete newCache[id];
        return newCache;
      });
      success("Dossier supprimé avec succès");
    } catch (err) {
      console.error("Erreur lors de la suppression:", err);
      error("Erreur lors de la suppression du dossier");
    }
  };

  const handleDeleteFile = async (dossierId) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce fichier ?"))
      return;

    try {
      await api.delete(API_ROUTES.DOSSIERS_PIL.DELETE_FILE(dossierId));

      // Mettre à jour le dossier dans la liste
      setDossiers((prevDossiers) =>
        prevDossiers.map((d) =>
          d.id === dossierId ? { ...d, url_fichiers_pil: null } : d,
        ),
      );

      // Mettre à jour le dossier sélectionné s'il est ouvert
      if (selectedDossier?.id === dossierId) {
        setSelectedDossier((prev) => ({ ...prev, url_fichiers_pil: null }));
      }

      // ✅ Mettre à jour le cache local
      setDossierDetailsCache((prev) => ({
        ...prev,
        [dossierId]: { ...prev[dossierId], url_fichiers_pil: null },
      }));

      success("Fichier supprimé avec succès");
    } catch (err) {
      console.error("Erreur lors de la suppression du fichier:", err);
      error("Erreur lors de la suppression du fichier");
    }
  };

  // ✅ Fonction pour nettoyer les données mal encodées
  const cleanData = (text) => {
    if (!text) return "";
    return text
      .replace(/[^\w\s\-().,'\/àâäéèêëïîôöùûüœæÀÂÄÉÈÊËÏÎÔÖÙÛÜŒÆ]/g, " ")
      .trim()
      .replace(/\s+/g, " ");
  };

  const handleExport = () => {
    try {
      const doc = new jsPDF("l", "mm", "a4"); // Paysage
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const marginLeft = 10;
      const marginRight = 10;
      const tableWidth = pageWidth - marginLeft - marginRight;
      let yPosition = 12;

      // 🎨 Toutes les couleurs en NOIR
      const black = [0, 0, 0];
      const white = [255, 255, 255];

      // 📋 HEADER - Titre principal
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(black[0], black[1], black[2]);
      doc.text(
        "RAPPORT D'EXPORTATION - DOSSIERS PIL",
        pageWidth / 2,
        yPosition,
        {
          align: "center",
        },
      );
      yPosition += 7;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(black[0], black[1], black[2]);
      doc.text(
        `Généré le ${new Date().toLocaleDateString("fr-FR")} à ${new Date().toLocaleTimeString("fr-FR")}`,
        pageWidth / 2,
        yPosition,
        { align: "center" },
      );
      yPosition += 6;

      // ✅ APPLIQUER LES FILTRES ET LA RECHERCHE - TOUS LES DOSSIERS FILTRÉS (PAS PAGÉS)
      let filteredForExport = dossiers;

      // Filtre 1: Recherche
      if (searchTerm.trim()) {
        const searchLower = searchTerm.toLowerCase().trim();
        filteredForExport = filteredForExport.filter(
          (dossier) =>
            (dossier.numero_dossier_pil || "")
              .toLowerCase()
              .includes(searchLower) ||
            (dossier.demandeur || "").toLowerCase().includes(searchLower) ||
            (dossier.nom_defendeurs || "").toLowerCase().includes(searchLower),
        );
      }

      // Filtre 2: Statut
      if (filters.status) {
        filteredForExport = filteredForExport.filter((dossier) => {
          const isEnrolled =
            dossier.est_enroller === 1 || dossier.est_enroller === true;
          const dossierStatus = isEnrolled
            ? STATUS.ENROLLE
            : STATUS.NOT_ENROLLE;
          return dossierStatus === filters.status;
        });
      }

      // Filtre 3: Date création
      if (filters.created_at) {
        filteredForExport = filteredForExport.filter(
          (dossier) =>
            dossier.created_at &&
            new Date(dossier.created_at).toLocaleDateString("fr-CA") ===
              filters.created_at,
        );
      }

      // Filtre 4: Date dépôt Pourvoi
      if (filters.date_depot_pourvoi) {
        filteredForExport = filteredForExport.filter(
          (dossier) =>
            dossier.requettePourvoi?.date_depot_pourvoi &&
            new Date(
              dossier.requettePourvoi.date_depot_pourvoi,
            ).toLocaleDateString("fr-CA") === filters.date_depot_pourvoi,
        );
      }

      // Filtre 5: Date dépôt Ampliatif
      if (filters.date_depot_ampliatif) {
        filteredForExport = filteredForExport.filter(
          (dossier) =>
            dossier.memoireAmpliatif?.date_depot_ampliatif &&
            new Date(
              dossier.memoireAmpliatif.date_depot_ampliatif,
            ).toLocaleDateString("fr-CA") === filters.date_depot_ampliatif,
        );
      }

      // Filtre 6: Date dépôt Défense
      if (filters.date_depot_defense) {
        filteredForExport = filteredForExport.filter(
          (dossier) =>
            dossier.memoireDefense?.date_depot_defense &&
            new Date(
              dossier.memoireDefense.date_depot_defense,
            ).toLocaleDateString("fr-CA") === filters.date_depot_defense,
        );
      }

      // Filtre 7: Date dépôt Rapport
      if (filters.date_depot_rapporteur) {
        filteredForExport = filteredForExport.filter(
          (dossier) =>
            dossier.rapport?.date_depot_rapporteur &&
            new Date(dossier.rapport.date_depot_rapporteur).toLocaleDateString(
              "fr-CA",
            ) === filters.date_depot_rapporteur,
        );
      }

      // Filtre 8: Date audience
      if (filters.date_audience) {
        filteredForExport = filteredForExport.filter(
          (dossier) =>
            dossier.audiance?.date_audience &&
            new Date(dossier.audiance.date_audience).toLocaleDateString(
              "fr-CA",
            ) === filters.date_audience,
        );
      }

      // 📊 STATISTIQUES DES DOSSIERS FILTRÉS
      const enrolledCountFiltered = filteredForExport.filter(
        (d) => d.est_enroller === 1 || d.est_enroller === true,
      ).length;
      const notEnrolledCountFiltered = filteredForExport.filter(
        (d) => d.est_enroller === 0 || d.est_enroller === false,
      ).length;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(black[0], black[1], black[2]);
      const statsLine = `STATISTIQUES: Total ${filteredForExport.length} dossiers | Enrôlés: ${enrolledCountFiltered} | Non-Enrôlés: ${notEnrolledCountFiltered}`;
      doc.text(statsLine, marginLeft, yPosition);
      yPosition += 5;

      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.3);
      doc.line(marginLeft, yPosition, pageWidth - marginRight, yPosition);
      yPosition += 4;

      // 📑 TABLEAU DES DOSSIERS avec colonnes
      // Distribuer la largeur disponible entre les colonnes
      const colWidth = {
        num: tableWidth * 0.08, // 8%
        demandeur: tableWidth * 0.18, // 18%
        defendeurs: tableWidth * 0.18, // 18%
        domicile: tableWidth * 0.16, // 16%
        decision: tableWidth * 0.16, // 16%
        juridiction: tableWidth * 0.12, // 12%
        statut: tableWidth * 0.12, // 12%
      };

      const headerY = yPosition;
      const headers = [
        "N°",
        "Demandeur",
        "Défendeurs",
        "Domicile Défendeurs",
        "Décision",
        "Juridiction",
        "Statut",
      ];

      // En-tête du tableau - BLANC avec texte NOIR BOLD
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(black[0], black[1], black[2]);
      doc.setFillColor(white[0], white[1], white[2]);

      let xPos = marginLeft;
      const colWidths = [
        colWidth.num,
        colWidth.demandeur,
        colWidth.defendeurs,
        colWidth.domicile,
        colWidth.decision,
        colWidth.juridiction,
        colWidth.statut,
      ];

      colWidths.forEach((colW, idx) => {
        doc.setFillColor(white[0], white[1], white[2]);
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.3);
        doc.rect(xPos, headerY, colW, 6, "FD"); // F pour fill, D pour draw
        doc.setTextColor(black[0], black[1], black[2]);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.text(headers[idx], xPos + 1, headerY + 4.5, { maxWidth: colW - 2 });
        xPos += colW;
      });

      yPosition = headerY + 6;

      // Lignes de données - EXPORTER TOUS LES DOSSIERS FILTRÉS
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      doc.setTextColor(black[0], black[1], black[2]);

      filteredForExport.forEach((dossier, index) => {
        const rowHeight = 5;

        // Vérifier si on doit ajouter une nouvelle page
        if (yPosition + rowHeight > pageHeight - 10) {
          // Nouvelle page
          yPosition = 15;
          doc.addPage();

          // Redessiner l'en-tête sur nouvelle page
          doc.setFont("helvetica", "bold");
          doc.setFontSize(7);
          let xPos2 = marginLeft;
          colWidths.forEach((colW, idx) => {
            doc.setFillColor(white[0], white[1], white[2]);
            doc.setDrawColor(0, 0, 0);
            doc.setLineWidth(0.3);
            doc.rect(xPos2, yPosition, colW, 6, "FD");
            doc.setTextColor(black[0], black[1], black[2]);
            doc.text(headers[idx], xPos2 + 1, yPosition + 4.5, {
              maxWidth: colW - 2,
            });
            xPos2 += colW;
          });
          yPosition += 8;
          doc.setFont("helvetica", "normal");
          doc.setFontSize(6.5);
          doc.setTextColor(black[0], black[1], black[2]);
        }

        // Données du dossier - Utiliser le VRAI numéro de dossier PIL
        const rowData = [
          cleanData(dossier.numero_dossier_pil || ""),
          cleanData(dossier.demandeur || ""),
          cleanData(dossier.nom_defendeurs || ""),
          cleanData(dossier.domicile_defendeurs || ""),
          cleanData(dossier.decision_attaquee || ""),
          cleanData(dossier.juridiction_provenance || ""),
          dossier.est_enroller === 1 || dossier.est_enroller === true
            ? "Enrôlé"
            : "Non enrôlé",
        ];

        let xPos3 = marginLeft;
        colWidths.forEach((colW, idx) => {
          doc.setDrawColor(0, 0, 0);
          doc.setLineWidth(0.2);
          doc.rect(xPos3, yPosition, colW, rowHeight);
          doc.setTextColor(black[0], black[1], black[2]);
          doc.setFont("helvetica", "normal");
          doc.setFontSize(6.5);
          doc.text(rowData[idx], xPos3 + 1, yPosition + 3.8, {
            maxWidth: colW - 2,
          });
          xPos3 += colW;
        });

        yPosition += rowHeight;
      });

      // 📜 PIED DE PAGE
      doc.setFont("helvetica", "italic");
      doc.setFontSize(7);
      doc.setTextColor(black[0], black[1], black[2]);
      doc.text(
        `Fin du rapport - ${filteredForExport.length} dossier(s) exporté(s)`,
        pageWidth / 2,
        pageHeight - 7,
        { align: "center" },
      );

      // Télécharger le PDF
      doc.save(
        `Export_Dossiers_PIL_${new Date().toISOString().split("T")[0]}.pdf`,
      );
      success("✅ Exportation PDF réussie !");
    } catch (err) {
      console.error("Erreur lors de l'exportation:", err);
      error("Erreur lors de l'exportation en PDF");
    }
  };

  const handleFormSuccess = (newDossier) => {
    console.log("✅ Nouveau dossier créé avec succès:", newDossier);

    // Fermer le formulaire
    setShowAddForm(false);

    // Toujours recharger les dossiers après création avec un petit délai
    // pour s'assurer que le serveur a traité la requête
    setTimeout(() => {
      console.log("🔄 Rechargement de la liste des dossiers...");
      setDossierDetailsCache({}); // ✅ Vider le cache pour forcer un refresh
      fetchDossiers(1, "", {}); // ✅ Filtrage côté client
    }, 500);
  };

  const handleEditFormSuccess = (updatedDossier) => {
    console.log("✅ Dossier modifié avec succès:", updatedDossier);

    // Fermer le formulaire
    setShowEditForm(false);
    setEditingDossier(null);

    // Mettre à jour le cache local
    setDossierDetailsCache((prev) => ({
      ...prev,
      [updatedDossier.id]: updatedDossier,
    }));

    // Mettre à jour la liste si le dossier est visible
    setDossiers((prevDossiers) =>
      prevDossiers.map((d) =>
        d.id === updatedDossier.id ? updatedDossier : d,
      ),
    );

    // Mettre à jour le dossier sélectionné s'il est ouvert
    if (selectedDossier?.id === updatedDossier.id) {
      setSelectedDossier(updatedDossier);
    }

    // Recharger la liste au cas où le numéro change
    setTimeout(() => {
      console.log("🔄 Rechargement de la liste après édition...");
      fetchDossiers(currentPage, "", {}); // ✅ Filtrage côté client
    }, 500);
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      status: "",
      created_at: "",
      date_depot_pourvoi: "",
      date_depot_ampliatif: "",
      date_depot_defense: "",
      date_depot_rapporteur: "",
      date_audience: "",
    });
    setSearchTerm("");
    setCurrentPage(1);
  };

  // ✅ Fonction de filtrage client rapide (Recherche + Filtres)
  const getFilteredDossiers = () => {
    let filtered = dossiers;

    // 📊 Log de résumé au début du filtrage - DÉTAILLÉ
    if (searchTerm || Object.values(filters).some(Boolean)) {
      console.log(`\n${"=".repeat(60)}`);
      console.log(`🔍 DÉBUT DU FILTRAGE CLIENT`);
      console.log(`${"=".repeat(60)}`);

      const enrolledCount = dossiers.filter(
        (d) => d.est_enroller === true || d.est_enroller === 1,
      ).length;
      const notEnrolledCount = dossiers.filter(
        (d) => d.est_enroller === false || d.est_enroller === 0,
      ).length;
      const otherCount = dossiers.length - enrolledCount - notEnrolledCount;

      console.log(`📋 DOSSIERS CHARGÉS (${dossiers.length} total):`);
      dossiers.forEach((d, idx) => {
        const isEn = d.est_enroller === 1 || d.est_enroller === true;
        console.log(
          `   [${idx + 1}] ${d.numero_dossier_pil}: est_enroller=${d.est_enroller} (${typeof d.est_enroller}) → ${isEn ? "✅ ENRÔLÉ" : "❌ NON-ENRÔLÉ"}`,
        );
      });

      console.log(
        `📊 RÉSUMÉ: ${enrolledCount} enrôlé(s) | ${notEnrolledCount} non-enrôlé(s) | ${otherCount} autre(s)`,
      );
      console.log(`🔎 FILTRES APPLIQUÉS:`, { searchTerm, filters });
      console.log(`${"=".repeat(60)}\n`);
    }

    // ✅ FILTRE 1: Recherche rapide (numéro, demandeur, défendeur)
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase().trim();
      filtered = filtered.filter((dossier) => {
        const numero = (dossier.numero_dossier_pil || "").toLowerCase();
        const demandeur = (dossier.demandeur || "").toLowerCase();
        const defendeurs = (dossier.nom_defendeurs || "").toLowerCase();

        return (
          numero.includes(searchLower) ||
          demandeur.includes(searchLower) ||
          defendeurs.includes(searchLower)
        );
      });
    }

    // ✅ FILTRE 2: Statut enrôlement
    // Note: est_enroller est 0 ou 1 en base de données, pas true/false
    if (filters.status) {
      const beforeCount = filtered.length;
      filtered = filtered.filter((dossier) => {
        // Traiter est_enroller comme un nombre: 1 = enrôlé, 0 = non enrôlé
        const isEnrolled =
          dossier.est_enroller === 1 ||
          dossier.est_enroller === true ||
          dossier.est_enroller === "1";
        const dossierStatus = isEnrolled ? STATUS.ENROLLE : STATUS.NOT_ENROLLE;
        const matches = dossierStatus === filters.status;

        // 🔍 DEBUG détaillé pour chaque dossier testé
        console.log(
          `   [FILTRE STATUT] ${dossier.numero_dossier_pil}: est_enroller=${dossier.est_enroller} (${typeof dossier.est_enroller}) → isEnrolled=${isEnrolled} → statut=${dossierStatus} vs filtre=${filters.status} → ${matches ? "✅ INCLUS" : "❌ EXCLU"}`,
        );

        return matches;
      });
      const afterCount = filtered.length;
      console.log(
        `📊 Filtre statut ALL: ${filters.status} → ${beforeCount} avant → ${afterCount} après`,
      );
    }

    // ✅ FILTRE 3: Date création dossier PIL
    if (filters.created_at) {
      filtered = filtered.filter((dossier) => {
        const dossierDate = new Date(dossier.created_at)
          .toISOString()
          .split("T")[0];
        return dossierDate === filters.created_at;
      });
    }

    // ✅ FILTRE 4: Date dépôt Pourvoi
    if (filters.date_depot_pourvoi) {
      filtered = filtered.filter((dossier) => {
        if (!dossier.requettePourvoi?.date_depot_pourvoi) return false;
        const dossierDate = new Date(dossier.requettePourvoi.date_depot_pourvoi)
          .toISOString()
          .split("T")[0];
        return dossierDate === filters.date_depot_pourvoi;
      });
    }

    // ✅ FILTRE 5: Date dépôt Mémoire Ampliatif
    if (filters.date_depot_ampliatif) {
      filtered = filtered.filter((dossier) => {
        if (!dossier.memoireAmpliatif?.date_depot_ampliatif) return false;
        const dossierDate = new Date(
          dossier.memoireAmpliatif.date_depot_ampliatif,
        )
          .toISOString()
          .split("T")[0];
        return dossierDate === filters.date_depot_ampliatif;
      });
    }

    // ✅ FILTRE 6: Date dépôt Mémoire Défense
    if (filters.date_depot_defense) {
      filtered = filtered.filter((dossier) => {
        if (!dossier.memoireDefense?.date_depot_defense) return false;
        const dossierDate = new Date(dossier.memoireDefense.date_depot_defense)
          .toISOString()
          .split("T")[0];
        return dossierDate === filters.date_depot_defense;
      });
    }

    // ✅ FILTRE 7: Date dépôt Rapport
    if (filters.date_depot_rapporteur) {
      filtered = filtered.filter((dossier) => {
        if (!dossier.rapport?.date_depot_rapporteur) return false;
        const dossierDate = new Date(dossier.rapport.date_depot_rapporteur)
          .toISOString()
          .split("T")[0];
        return dossierDate === filters.date_depot_rapporteur;
      });
    }

    // ✅ FILTRE 8: Date audience
    if (filters.date_audience) {
      filtered = filtered.filter((dossier) => {
        if (!dossier.audiance?.date_audience) return false;
        const dossierDate = new Date(dossier.audiance.date_audience)
          .toISOString()
          .split("T")[0];
        return dossierDate === filters.date_audience;
      });
    }

    // 📋 LOG FINAL: Résumé complet du filtrage
    if (searchTerm || Object.values(filters).some(Boolean)) {
      const dossiersList = filtered.map((d) => d.numero_dossier_pil).join(", ");
      console.log(
        `\n✅ RÉSULTAT FINAL DU FILTRAGE:\n   - Dossiers affichés: ${filtered.length}\n   - Numéros: ${dossiersList || "AUCUN"}\n`,
      );
    }

    // ✅ PAGINATION LOCALE: Découper les données en pages de 4 dossiers
    const dossiersByPage = 4;
    const startIndex = (currentPage - 1) * dossiersByPage;
    const endIndex = startIndex + dossiersByPage;
    const paginatedFiltered = filtered.slice(startIndex, endIndex);

    // Mettre à jour totalPages et totalItems basé sur les dossiers filtrés
    const newTotalPages = Math.ceil(filtered.length / dossiersByPage) || 1;
    const newTotalItems = filtered.length;

    if (newTotalPages !== totalPages) {
      setTotalPages(newTotalPages);
    }
    if (newTotalItems !== totalItems) {
      setTotalItems(newTotalItems);
    }

    return paginatedFiltered;
  };

  const loadDossierDetails = async (dossierId) => {
    // ✅ Vérifier le cache local en premier
    if (dossierDetailsCache[dossierId]) {
      console.log(
        `⚡ Cache hit! Dossier ${dossierId} chargé depuis le cache local`,
      );
      setSelectedDossier(dossierDetailsCache[dossierId]);
      return;
    }

    try {
      console.log(`🔄 Chargement du dossier ${dossierId} depuis l'API...`);
      const startTime = performance.now();

      const response = await api.get(API_ROUTES.DOSSIERS_PIL.GET(dossierId));

      const endTime = performance.now();
      const duration = (endTime - startTime).toFixed(2);

      if (response.data && response.data.data) {
        const dossierData = response.data.data;

        // ✅ Stocker dans le cache local
        setDossierDetailsCache((prev) => ({
          ...prev,
          [dossierId]: dossierData,
        }));

        console.log(
          `✅ Dossier ${dossierId} chargé en ${duration}ms et mis en cache`,
        );
        setSelectedDossier(dossierData);
      }
    } catch (err) {
      console.error("Erreur lors du chargement des détails du dossier:", err);
      error("Erreur lors du chargement des détails du dossier");
    }
  };

  const getStatusBadge = (dossier) => {
    // ✅ Traiter est_enroller comme un nombre: 1 = enrôlé, 0 = non enrôlé
    // (La base de données retourne 0 ou 1, pas true/false)
    const isEnrolled =
      dossier.est_enroller === 1 ||
      dossier.est_enroller === true ||
      dossier.est_enroller === "1";
    const status = isEnrolled ? STATUS.ENROLLE : STATUS.NOT_ENROLLE;

    const config = STATUS_CONFIG[status] || {
      label: status,
      color: "#6b7280",
      bg: "#f3f4f6",
    };

    return (
      <span
        className="status-badge"
        style={{
          backgroundColor: config.bg,
          color: config.color,
          borderColor: config.color,
        }}
      >
        {config.icon}
        <span>{config.label}</span>
      </span>
    );
  };

  const renderPagination = () => {
    const pages = [];
    const maxVisiblePages = 5;

    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          className={`pagination-btn ${currentPage === i ? "active" : ""}`}
          onClick={() => setCurrentPage(i)}
          disabled={loading}
        >
          {i}
        </button>,
      );
    }

    return (
      <div className="pagination-container">
        <div className="pagination-info">
          📋 Affichage de{" "}
          <strong>{Math.min((currentPage - 1) * 4 + 1, totalItems)}</strong> à{" "}
          <strong>{Math.min(currentPage * 4, totalItems)}</strong> sur{" "}
          <strong>{totalItems}</strong> dossier{totalItems > 1 ? "s" : ""}
          {(searchTerm || Object.values(filters).some(Boolean)) &&
            getFilteredDossiers().length < dossiers.length && (
              <>
                {" "}
                (
                <strong className="filtered-count">
                  {getFilteredDossiers().length}
                </strong>{" "}
                filtrés sur {dossiers.length})
              </>
            )}
        </div>

        <div className="pagination-buttons">
          <button
            className="pagination-btn icon"
            onClick={() => setCurrentPage(1)}
            disabled={currentPage === 1 || loading}
            title="Première page"
          >
            <FiChevronsLeft />
          </button>

          <button
            className="pagination-btn icon"
            onClick={() => setCurrentPage(currentPage - 1)}
            disabled={currentPage === 1 || loading}
            title="Page précédente"
          >
            <FiChevronLeft />
          </button>

          {startPage > 1 && <span className="pagination-ellipsis">...</span>}

          {pages}

          {endPage < totalPages && (
            <span className="pagination-ellipsis">...</span>
          )}

          <button
            className="pagination-btn icon"
            onClick={() => setCurrentPage(currentPage + 1)}
            disabled={currentPage === totalPages || loading}
            title="Page suivante"
          >
            <FiChevronRight />
          </button>

          <button
            className="pagination-btn icon"
            onClick={() => setCurrentPage(totalPages)}
            disabled={currentPage === totalPages || loading}
            title="Dernière page"
          >
            <FiChevronsRight />
          </button>
        </div>
      </div>
    );
  };

  const renderFilters = () => (
    <div className={`filters-panel ${showFilters ? "open" : ""}`}>
      <div className="filters-header">
        <h3>Filtres</h3>
        <button className="close-filters" onClick={() => setShowFilters(false)}>
          <FiChevronRight />
        </button>
      </div>

      <div className="filters-content">
        <div className="filter-group">
          <label>Statut Enrôlement</label>
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange("status", e.target.value)}
            className="filter-select"
          >
            <option value="">Tous les statuts</option>
            {Object.entries(STATUS_CONFIG).map(([value, config]) => (
              <option key={value} value={value}>
                {config.label}
              </option>
            ))}
          </select>
        </div>

        {/* Date de création du Dossier PIL */}
        <div className="filter-group">
          <label>📋 Date Création Dossier</label>
          <input
            type="date"
            value={filters.created_at}
            onChange={(e) => handleFilterChange("created_at", e.target.value)}
            className="filter-input"
          />
        </div>

        {/* Date de dépôt Pourvoi */}
        <div className="filter-group">
          <label>📝 Date Dépôt Pourvoi</label>
          <input
            type="date"
            value={filters.date_depot_pourvoi}
            onChange={(e) =>
              handleFilterChange("date_depot_pourvoi", e.target.value)
            }
            className="filter-input"
          />
        </div>

        {/* Date de dépôt Mémoire Ampliatif */}
        <div className="filter-group">
          <label>📄 Date Dépôt Mémoire Ampliatif</label>
          <input
            type="date"
            value={filters.date_depot_ampliatif}
            onChange={(e) =>
              handleFilterChange("date_depot_ampliatif", e.target.value)
            }
            className="filter-input"
          />
        </div>

        {/* Date de dépôt Mémoire de Défense */}
        <div className="filter-group">
          <label>⚖️ Date Dépôt Mémoire Défense</label>
          <input
            type="date"
            value={filters.date_depot_defense}
            onChange={(e) =>
              handleFilterChange("date_depot_defense", e.target.value)
            }
            className="filter-input"
          />
        </div>

        {/* Date de dépôt Rapport */}
        <div className="filter-group">
          <label>📊 Date Dépôt Rapport</label>
          <input
            type="date"
            value={filters.date_depot_rapporteur}
            onChange={(e) =>
              handleFilterChange("date_depot_rapporteur", e.target.value)
            }
            className="filter-input"
          />
        </div>

        {/* Date d'Audience */}
        <div className="filter-group">
          <label>🎤 Date Audience</label>
          <input
            type="date"
            value={filters.date_audience}
            onChange={(e) =>
              handleFilterChange("date_audience", e.target.value)
            }
            className="filter-input"
          />
        </div>

        <div className="filter-actions">
          <button className="btn btn-secondary" onClick={clearFilters}>
            Réinitialiser
          </button>
          <button
            className="btn btn-primary"
            onClick={() => {
              setShowFilters(false);
            }}
          >
            Appliquer
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="dossiers-pil-container">
      {/* En-tête */}
      <header className="dossiers-pil-header">
        <div className="dossiers-pil-header-content">
          <div className="dossiers-pil-header-title">
            <FiFileText className="dossiers-pil-header-icon" />
            <div>
              <h1>Dossiers PIL</h1>
              <p className="dossiers-pil-header-subtitle">
                Gérez vos dossiers PIL de manière efficace
              </p>
            </div>
          </div>

          <div className="dossiers-pil-header-stats">
            <div className="dossiers-pil-stat-card">
              <div
                className="dossiers-pil-stat-icon"
                style={{ background: "#dbeafe", color: "#3b82f6" }}
              >
                <FiFileText />
              </div>
              <div className="dossiers-pil-stat-content">
                <span className="dossiers-pil-stat-value">{totalItems}</span>
                <span className="dossiers-pil-stat-label">Total dossiers</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Barre d'outils */}
      <div className="dossiers-pil-toolbar">
        <div className="dossiers-pil-search-container">
          <form onSubmit={handleSearch} className="dossiers-pil-search-form">
            <div className="dossiers-pil-search-input-wrapper">
              <FiSearch className="dossiers-pil-search-icon" />
              <input
                type="text"
                placeholder="Recherche rapide: numéro, demandeur ou défendeur..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="dossiers-pil-search-input"
              />
              {searchTerm && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setSearchTerm("")}
                  title="Effacer la recherche"
                >
                  <FiX />
                </button>
              )}
            </div>
          </form>

          <button
            className="btn btn-secondary icon-btn"
            onClick={() => setShowFilters(!showFilters)}
          >
            <FiFilter />
            <span>Filtrer</span>
          </button>
        </div>

        <div className="dossiers-pil-toolbar-actions">
          <button
            className="btn btn-secondary icon-btn"
            onClick={() => fetchDossiers(currentPage, "", {})}
            disabled={loading}
          >
            <FiRefreshCw className={loading ? "spinning" : ""} />
            <span>Actualiser</span>
          </button>

          <button className="btn btn-secondary icon-btn" onClick={handleExport}>
            <FiDownload />
            <span>Exporter</span>
          </button>

          <button
            className="btn btn-primary icon-btn"
            onClick={() => setShowAddForm(true)}
          >
            <FiPlus />
            <span>Nouveau dossier</span>
          </button>
        </div>
      </div>

      {/* Panneau de filtres */}
      {renderFilters()}

      {/* Contenu principal */}
      <div
        className={`dossiers-pil-main-content ${showFilters ? "with-filters" : ""}`}
      >
        {loading ? (
          <div className="dossiers-pil-loading-container">
            <div className="dossiers-pil-spinner"></div>
            <p>Chargement des dossiers...</p>
          </div>
        ) : dossiers.length === 0 || getFilteredDossiers().length === 0 ? (
          <div className="dossiers-pil-empty-state">
            <div className="dossiers-pil-empty-icon">
              <FiFileText />
            </div>
            <h3>Aucun dossier trouvé</h3>
            <p>
              {searchTerm || Object.values(filters).some(Boolean)
                ? "Aucun résultat correspond à vos critères de recherche"
                : "Commencez par créer votre premier dossier"}
            </p>
            {!searchTerm && !Object.values(filters).some(Boolean) && (
              <button className="btn btn-primary">
                <FiPlus />
                <span>Créer un dossier</span>
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Liste des dossiers filtrés */}
            <div className="dossiers-pil-grid">
              {getFilteredDossiers().map((dossier) => {
                // 🔍 DEBUG: Log détaillé pour chaque dossier affiché
                const isEnrolled =
                  dossier.est_enroller === 1 ||
                  dossier.est_enroller === true ||
                  dossier.est_enroller === "1";
                const statusCalculated = isEnrolled
                  ? STATUS.ENROLLE
                  : STATUS.NOT_ENROLLE;
                console.log(
                  `📌 DOSSIER en grille: ${dossier.numero_dossier_pil} | est_enroller=${dossier.est_enroller} (type: ${typeof dossier.est_enroller}) | calculé: ${statusCalculated} | filtre appliqué: ${filters.status || "aucun"}`,
                );

                return (
                  <div
                    key={dossier.id}
                    className="dossiers-pil-dossier-card"
                    onMouseLeave={() => setShowActionsMenu(null)}
                  >
                    <div className="dossiers-pil-card-header">
                      <div className="dossiers-pil-dossier-number">
                        <FiHash />
                        <span>{dossier.numero_dossier_pil}</span>
                      </div>

                      <div className="dossiers-pil-card-actions">
                        <button
                          className="dossiers-pil-more-actions-btn"
                          onClick={() =>
                            setShowActionsMenu(
                              showActionsMenu === dossier.id
                                ? null
                                : dossier.id,
                            )
                          }
                        >
                          <FiMoreVertical />
                        </button>

                        {showActionsMenu === dossier.id && (
                          <div className="dossiers-pil-actions-menu">
                            <button
                              className="dossiers-pil-action-item"
                              onClick={() => loadDossierDetails(dossier.id)}
                            >
                              <FiEye />
                              <span>Voir détails</span>
                            </button>
                            <button
                              className="dossiers-pil-action-item"
                              onClick={() => {
                                setEditingDossier(dossier);
                                setShowEditForm(true);
                                setShowActionsMenu(null);
                              }}
                            >
                              <FiEdit2 />
                              <span>Modifier</span>
                            </button>
                            <button
                              className="dossiers-pil-action-item dossiers-pil-action-item-delete"
                              onClick={() => handleDelete(dossier.id)}
                            >
                              <FiTrash2 />
                              <span>Supprimer</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="dossiers-pil-card-body">
                      <div className="dossiers-pil-dossier-info">
                        <div className="dossiers-pil-info-item">
                          <FiUser />
                          <div>
                            <label>Demandeur</label>
                            <span className="value">{dossier.demandeur}</span>
                          </div>
                        </div>

                        <div className="dossiers-pil-info-item">
                          <FiUser />
                          <div>
                            <label>Défendeurs</label>
                            <span className="value">
                              {dossier.nom_defendeurs}
                            </span>
                          </div>
                        </div>

                        <div className="dossiers-pil-info-item">
                          <FiCalendar />
                          <div>
                            <label>Date création</label>
                            <span className="value">
                              {new Date(dossier.created_at).toLocaleDateString(
                                "fr-FR",
                              )}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="dossiers-pil-card-footer">
                      {/* Ligne 1: Statut + Détails */}
                      <div className="card-footer-top">
                        {getStatusBadge(dossier)}
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => loadDossierDetails(dossier.id)}
                          title="Voir les détails du dossier"
                        >
                          <FiEye />
                          <span>Détails</span>
                        </button>
                      </div>

                      {/* Ligne 2: Fichiers Section */}
                      <div className="card-footer-bottom">
                        <div className="dossiers-pil-files-section">
                          {dossier.url_fichiers_pil ? (
                            <div className="files-actions-group">
                              <button
                                className="btn btn-sm btn-outline files-btn files-btn-view"
                                onClick={async () => {
                                  try {
                                    await downloadDossierFile(dossier.id);
                                  } catch {
                                    error(
                                      "Erreur lors du téléchargement du fichier",
                                    );
                                  }
                                }}
                                title="Télécharger le fichier"
                              >
                                <FiDownload />
                              </button>
                              <button
                                className="btn btn-sm btn-outline files-btn files-btn-replace"
                                onClick={() => {
                                  setUploadTargetDossier(dossier);
                                  setShowUploadModal(true);
                                }}
                                title="Remplacer le fichier"
                              >
                                <FiRefreshCw />
                                <span>Remplacer</span>
                              </button>
                              <button
                                className="btn btn-sm btn-outline files-btn files-btn-delete"
                                onClick={() => handleDeleteFile(dossier.id)}
                                title="Supprimer le fichier"
                              >
                                <FiTrash2 />
                                <span>Fichier</span>
                              </button>
                            </div>
                          ) : (
                            <button
                              className="btn btn-sm btn-outline files-btn files-btn-add"
                              onClick={() => {
                                setUploadTargetDossier(dossier);
                                setShowUploadModal(true);
                              }}
                              title="Ajouter un fichier"
                            >
                              <FiPlusCircle />
                              <span>Ajouter</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {renderPagination()}
          </>
        )}
      </div>

      {/* Modal de détails complets - NEW VERSION */}
      {selectedDossier && (
        <div
          className="modal-detail-overlay"
          onClick={() => setSelectedDossier(null)}
        >
          <div
            className="modal-detail-container"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Sticky */}
            <div className="modal-detail-header">
              <div className="modal-detail-header-content">
                <div>
                  <h2>{selectedDossier.numero_dossier_pil}</h2>
                  <p className="modal-detail-subtitle">
                    {selectedDossier.demandeur}
                  </p>
                </div>
              </div>
              <button
                className="modal-detail-close"
                onClick={() => setSelectedDossier(null)}
                title="Fermer"
              >
                <FiX size={24} />
              </button>
            </div>

            {/* Body Scrollable */}
            <div className="modal-detail-body">
              {/* === INFORMATIONS PRINCIPALES === */}
              <section className="detail-section">
                <h3 className="section-title">📋 Informations Principales</h3>
                <div className="detail-grid">
                  <div className="detail-card">
                    <span className="detail-label">Numéro Dossier PIL</span>
                    <span className="detail-value">
                      {selectedDossier.numero_dossier_pil}
                    </span>
                  </div>
                  <div className="detail-card">
                    <span className="detail-label">Demandeur</span>
                    <span className="detail-value">
                      {selectedDossier.demandeur || "—"}
                    </span>
                  </div>
                  <div className="detail-card">
                    <span className="detail-label">Nom Défendeurs</span>
                    <span className="detail-value">
                      {selectedDossier.nom_defendeurs || "—"}
                    </span>
                  </div>
                  <div className="detail-card">
                    <span className="detail-label">Domicile Défendeurs</span>
                    <span className="detail-value">
                      {selectedDossier.domicile_defendeurs || "—"}
                    </span>
                  </div>
                  <div className="detail-card">
                    <span className="detail-label">Décision Attaquée</span>
                    <span className="detail-value">
                      {selectedDossier.decision_attaquee || "—"}
                    </span>
                  </div>
                  <div className="detail-card">
                    <span className="detail-label">Juridiction Provenance</span>
                    <span className="detail-value">
                      {selectedDossier.juridiction_provenance || "—"}
                    </span>
                  </div>
                  <div className="detail-card">
                    <span className="detail-label">Statut Enrôlement</span>
                    <span className="status-inline">
                      {selectedDossier.est_enroller
                        ? "✓ Enrôlé"
                        : "✗ Non enrôlé"}
                    </span>
                  </div>
                  <div className="detail-card">
                    <span className="detail-label">Créé par</span>
                    <span className="detail-value">
                      {selectedDossier.utilisateur?.nom &&
                      selectedDossier.utilisateur?.role_label
                        ? `${selectedDossier.utilisateur.nom} (${selectedDossier.utilisateur.role_label})`
                        : selectedDossier.utilisateur?.nom
                          ? `${selectedDossier.utilisateur.nom}`
                          : "—"}
                    </span>
                  </div>
                  <div className="detail-card">
                    <span className="detail-label">Date Création</span>
                    <span className="detail-value">
                      {selectedDossier.created_at
                        ? new Date(
                            selectedDossier.created_at,
                          ).toLocaleDateString("fr-FR", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "—"}
                    </span>
                  </div>
                  {selectedDossier.updated_by && (
                    <>
                      <div className="detail-card">
                        <span className="detail-label">Modifié par</span>
                        <span className="detail-value">
                          {selectedDossier.updater?.nom &&
                          selectedDossier.updater?.role_label
                            ? `${selectedDossier.updater.nom} (${selectedDossier.updater.role_label})`
                            : selectedDossier.updater?.nom
                              ? `${selectedDossier.updater.nom}`
                              : "—"}
                        </span>
                      </div>
                      <div className="detail-card">
                        <span className="detail-label">Date Modification</span>
                        <span className="detail-value">
                          {selectedDossier.updated_at
                            ? new Date(
                                selectedDossier.updated_at,
                              ).toLocaleDateString("fr-FR", {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "—"}
                        </span>
                      </div>
                    </>
                  )}
                </div>
                {selectedDossier.observation && (
                  <div className="detail-card full-width">
                    <span className="detail-label">Observation</span>
                    <p className="detail-value-long">
                      {selectedDossier.observation}
                    </p>
                  </div>
                )}
                {/* Fichiers Section */}
                <div className="detail-card full-width">
                  <span className="detail-label">Fichier PIL</span>
                  {selectedDossier.url_fichiers_pil && (
                    <div
                      style={{ marginTop: "0.5rem", marginBottom: "0.75rem" }}
                    >
                      <span className="detail-value">
                        📄 {selectedDossier.url_fichiers_pil.split("/").pop()}
                      </span>
                    </div>
                  )}
                  <div
                    className="dossiers-pil-files-section"
                    style={{ marginTop: "0.75rem" }}
                  >
                    {selectedDossier.url_fichiers_pil ? (
                      <div className="files-actions-group">
                        <button
                          className="btn btn-sm btn-outline files-btn files-btn-view"
                          onClick={async () => {
                            try {
                              await downloadDossierFile(selectedDossier.id);
                            } catch {
                              error("Erreur lors du téléchargement du fichier");
                            }
                          }}
                          title="Télécharger le fichier"
                        >
                          <FiDownload />
                          <span>Télécharger</span>
                        </button>
                        <button
                          className="btn btn-sm btn-outline files-btn files-btn-replace"
                          onClick={() => {
                            setUploadTargetDossier(selectedDossier);
                            setShowUploadModal(true);
                          }}
                          title="Remplacer le fichier"
                        >
                          <FiRefreshCw />
                          <span>Remplacer</span>
                        </button>
                        <button
                          className="btn btn-sm btn-outline files-btn files-btn-delete"
                          onClick={() => handleDeleteFile(selectedDossier.id)}
                          title="Supprimer le fichier"
                        >
                          <FiTrash2 />
                          <span>Supprimer</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        className="btn btn-sm btn-outline files-btn files-btn-add"
                        onClick={() => {
                          setUploadTargetDossier(selectedDossier);
                          setShowUploadModal(true);
                        }}
                        title="Ajouter un fichier"
                      >
                        <FiPlusCircle />
                        <span>Ajouter un fichier</span>
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {/* === COMPLEMENTS SECTION === */}
              <section className="complements-section">
                <h3 className="section-title">📁 Compléments du Dossier</h3>
                <div className="complements-grid">
                  {/* Requête de Pourvoi */}
                  <div className="complement-card">
                    <div className="complement-header">
                      <h4>📝 Requête Pourvoi</h4>
                    </div>
                    <div className="complement-body">
                      {selectedDossier.requettePourvoi ? (
                        <div className="complement-details">
                          <div className="complement-row">
                            <span className="label">Date Dépôt Pourvoi:</span>
                            <span>
                              {selectedDossier.requettePourvoi
                                .date_depot_pourvoi
                                ? new Date(
                                    selectedDossier.requettePourvoi
                                      .date_depot_pourvoi,
                                  ).toLocaleDateString("fr-FR")
                                : "—"}
                            </span>
                          </div>
                          <div className="complement-row">
                            <span className="label">Réf Notification:</span>
                            <span>
                              {selectedDossier.requettePourvoi
                                .ref_notification_pourvoi || "—"}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="complement-empty">
                          📭 Pas de données disponibles
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Mémoire Ampliatif */}
                  <div className="complement-card">
                    <div className="complement-header">
                      <h4>📄 Mémoire Ampliatif</h4>
                    </div>
                    <div className="complement-body">
                      {selectedDossier.memoireAmpliatif ? (
                        <div className="complement-details">
                          <div className="complement-row">
                            <span className="label">Date Dépôt:</span>
                            <span>
                              {selectedDossier.memoireAmpliatif
                                .date_depot_ampliatif
                                ? new Date(
                                    selectedDossier.memoireAmpliatif
                                      .date_depot_ampliatif,
                                  ).toLocaleDateString("fr-FR")
                                : "—"}
                            </span>
                          </div>
                          <div className="complement-row">
                            <span className="label">Num Dépôt:</span>
                            <span>
                              {selectedDossier.memoireAmpliatif
                                .numero_depot_ampliatif || "—"}
                            </span>
                          </div>
                          <div className="complement-row">
                            <span className="label">Réf Notification:</span>
                            <span>
                              {selectedDossier.memoireAmpliatif
                                .ref_notification_ampliatif || "—"}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="complement-empty">
                          📭 Pas de données disponibles
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Mémoire Défense */}
                  <div className="complement-card">
                    <div className="complement-header">
                      <h4>⚖️ Mémoire Défense</h4>
                    </div>
                    <div className="complement-body">
                      {selectedDossier.memoireDefense ? (
                        <div className="complement-details">
                          <div className="complement-row">
                            <span className="label">Date Dépôt:</span>
                            <span>
                              {selectedDossier.memoireDefense.date_depot_defense
                                ? new Date(
                                    selectedDossier.memoireDefense
                                      .date_depot_defense,
                                  ).toLocaleDateString("fr-FR")
                                : "—"}
                            </span>
                          </div>
                          <div className="complement-row">
                            <span className="label">Réf Notification:</span>
                            <span>
                              {selectedDossier.memoireDefense
                                .ref_notification_defense || "—"}
                            </span>
                          </div>
                          <div className="complement-row">
                            <span className="label">Expéditeur:</span>
                            <span>
                              {selectedDossier.memoireDefense.expediteur || "—"}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="complement-empty">
                          📭 Pas de données disponibles
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Rapport */}
                  <div className="complement-card">
                    <div className="complement-header">
                      <h4>📊 Rapport</h4>
                    </div>
                    <div className="complement-body">
                      {selectedDossier.rapport ? (
                        <div className="complement-details">
                          <div className="complement-row">
                            <span className="label">Rapporteur:</span>
                            <span>
                              {selectedDossier.rapport.nom_rapporteur || "—"}
                            </span>
                          </div>
                          <div className="complement-row">
                            <span className="label">Date Désignation:</span>
                            <span>
                              {selectedDossier.rapport
                                .date_designation_rapporteur
                                ? new Date(
                                    selectedDossier.rapport
                                      .date_designation_rapporteur,
                                  ).toLocaleDateString("fr-FR")
                                : "—"}
                            </span>
                          </div>
                          <div className="complement-row">
                            <span className="label">Date Dépôt:</span>
                            <span>
                              {selectedDossier.rapport.date_depot_rapporteur
                                ? new Date(
                                    selectedDossier.rapport
                                      .date_depot_rapporteur,
                                  ).toLocaleDateString("fr-FR")
                                : "—"}
                            </span>
                          </div>
                          <div className="complement-row">
                            <span className="label">Num Dépôt:</span>
                            <span>
                              {selectedDossier.rapport
                                .numero_depot_rapporteur || "—"}
                            </span>
                          </div>
                          <div className="complement-row">
                            <span className="label">Envoyé au Rapporteur:</span>
                            <span>
                              {selectedDossier.rapport.est_envoye_au_rapporteur
                                ? "✓ Oui"
                                : "✗ Non"}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="complement-empty">
                          📭 Pas de données disponibles
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Dossier Connexe */}
                  <div className="complement-card">
                    <div className="complement-header">
                      <h4>🔗 Dossier Connexe</h4>
                    </div>
                    <div className="complement-body">
                      {selectedDossier.dossierConnexe ? (
                        <div className="complement-details">
                          <div className="complement-row">
                            <span className="label">Num Dossier:</span>
                            <span>
                              {selectedDossier.dossierConnexe
                                .numero_dossier_connexe || "—"}
                            </span>
                          </div>
                          <div className="complement-row">
                            <span className="label">Observation:</span>
                            <span>
                              {selectedDossier.dossierConnexe.observation ||
                                "—"}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="complement-empty">
                          📭 Pas de données disponibles
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Audience */}
                  <div className="complement-card">
                    <div className="complement-header">
                      <h4>🎤 Audience</h4>
                    </div>
                    <div className="complement-body">
                      {selectedDossier.audiance ? (
                        <div className="complement-details">
                          <div className="complement-row">
                            <span className="label">Date Audience:</span>
                            <span>
                              {selectedDossier.audiance.date_audience
                                ? new Date(
                                    selectedDossier.audiance.date_audience,
                                  ).toLocaleDateString("fr-FR")
                                : "—"}
                            </span>
                          </div>
                          <div className="complement-row">
                            <span className="label">Lieu Audience:</span>
                            <span>
                              {selectedDossier.audiance.lieu_audience || "—"}
                            </span>
                          </div>
                          <div className="complement-row">
                            <span className="label">Notes:</span>
                            <span>{selectedDossier.audiance.notes || "—"}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="complement-empty">
                          📭 Pas de données disponibles
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* Formulaire d'ajout de dossier */}
      <DossiersPILForm
        isOpen={showAddForm}
        onClose={() => setShowAddForm(false)}
        onSuccess={handleFormSuccess}
      />

      {/* Formulaire d'édition de dossier */}
      <DossiersPILEditForm
        isOpen={showEditForm}
        dossier={editingDossier}
        onClose={() => {
          setShowEditForm(false);
          setEditingDossier(null);
        }}
        onSuccess={handleEditFormSuccess}
      />

      {/* Modal d'upload de fichier */}
      <FileUploadModal
        isOpen={showUploadModal}
        dossierId={uploadTargetDossier?.id}
        onClose={() => {
          setShowUploadModal(false);
          setUploadTargetDossier(null);
        }}
        onSuccess={(updatedDossier) => {
          // Mettre à jour le dossier dans la liste
          setDossiers((prevDossiers) =>
            prevDossiers.map((d) =>
              d.id === updatedDossier.id ? updatedDossier : d,
            ),
          );
          // Mettre à jour le dossier sélectionné s'il est ouvert
          if (selectedDossier?.id === updatedDossier.id) {
            setSelectedDossier(updatedDossier);
          }
          // ✅ Mettre à jour le cache local
          setDossierDetailsCache((prev) => ({
            ...prev,
            [updatedDossier.id]: updatedDossier,
          }));
        }}
      />
    </div>
  );
}
