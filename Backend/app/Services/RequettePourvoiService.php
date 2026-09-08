<?php

namespace App\Services;

use App\Models\RequettePourvoi;
use App\Models\DossierPIL;
use Illuminate\Contracts\Pagination\Paginator;
use Illuminate\Database\Eloquent\Collection;

class RequettePourvoiService
{
    /**
     * Récupérer toutes les requêtes de pourvoi avec pagination
     */
    public function getAllRequettes(int $perPage = 15): Paginator
    {
        return RequettePourvoi::with(['dossierPIL'])
            ->paginate($perPage);
    }

    /**
     * Ajouter une Requête de Pourvoi comme complément à un DossierPIL
     * Auto-génère la référence au format REF-POURVOI-YYYY-XX à partir du numéro
     */
    public function addRequetteComplement(array $data): RequettePourvoi
    {
        // Si un numéro est fourni, construire la référence complète
        if (isset($data['numero_notification_pourvoi']) && !empty($data['numero_notification_pourvoi'])) {
            $data['ref_notification_pourvoi'] = $this->buildReferenceFromNumber(
                $data['numero_notification_pourvoi']
            );
        } elseif (!isset($data['ref_notification_pourvoi']) || empty($data['ref_notification_pourvoi'])) {
            // Sinon, générer une nouvelle référence automatiquement
            $data['ref_notification_pourvoi'] = $this->generateReference();
        }

        return RequettePourvoi::create($data);
    }

    /**
     * Générer automatiquement la référence de notification pourvoi
     * Format: REF-POURVOI-YYYY-XX (ex: REF-POURVOI-2026-01)
     * XX = numéro séquentiel (minimum 2 chiffres: 01, 02, 03...)
     * YYYY = année actuelle
     */
    private function generateReference(): string
    {
        $currentYear = now()->format('Y'); // Année complète (2026)

        // Récupérer le dernier numéro séquentiel pour l'année actuelle
        $lastRequette = RequettePourvoi::where('ref_notification_pourvoi', 'like', "REF-POURVOI-{$currentYear}-%")
            ->orderBy('ref_notification_pourvoi', 'desc')
            ->first();

        $lastNumber = 0;
        if ($lastRequette) {
            // Extraire le numéro de la dernière référence
            // Format: REF-POURVOI-2026-01 → extrait "01"
            if (preg_match('/REF-POURVOI-\d+-(\d+)$/', $lastRequette->ref_notification_pourvoi, $matches)) {
                $lastNumber = (int) $matches[1];
            }
        }

        // Incrémenter et formater (minimum 2 chiffres)
        $nextNumber = $lastNumber + 1;
        $formattedNumber = str_pad($nextNumber, 2, '0', STR_PAD_LEFT);

        $reference = "REF-POURVOI-{$currentYear}-{$formattedNumber}";

        \Log::info("📝 Génération de référence pourvoi", [
            'year' => $currentYear,
            'last_number' => $lastNumber,
            'next_number' => $nextNumber,
            'generated_reference' => $reference
        ]);

        return $reference;
    }

    /**
     * Construire la référence complète à partir du numéro fourni par l'utilisateur
     * Valide que le numéro n'existe pas déjà
     * Format: REF-POURVOI-YYYY-XX (ex: REF-POURVOI-2026-01)
     *
     * @param string $numero Le numéro fourni par l'utilisateur (ex: "01", "122")
     * @return string La référence complète (ex: "REF-POURVOI-2026-01")
     * @throws \Exception Si le numéro existe déjà
     */
    private function buildReferenceFromNumber(string $numero): string
    {
        $currentYear = now()->format('Y'); // Année complète

        // Formater le numéro avec des zéros à gauche (minimum 2 chiffres)
        $numericPart = (int) $numero;
        $formattedNumber = str_pad($numericPart, 2, '0', STR_PAD_LEFT);

        $reference = "REF-POURVOI-{$currentYear}-{$formattedNumber}";

        // Vérifier si cette référence existe déjà
        $exists = RequettePourvoi::where('ref_notification_pourvoi', $reference)->first();
        if ($exists) {
            \Log::warning("⚠️ Tentative de création avec un numéro existant", [
                'numero' => $numero,
                'reference' => $reference,
                'existing_id' => $exists->id
            ]);
            throw new \Exception("Le numéro {$numero} existe déjà dans le système (Réf: {$reference})");
        }

        \Log::info("📝 Référence construite à partir du numéro", [
            'user_input' => $numero,
            'year' => $currentYear,
            'formatted_number' => $formattedNumber,
            'built_reference' => $reference
        ]);

        return $reference;
    }

    /**
     * Récupérer une requête par ID
     */
    public function getRequetteById(int $id): RequettePourvoi
    {
        return RequettePourvoi::with(['dossierPIL'])
            ->findOrFail($id);
    }

    /**
     * Mettre à jour la Requête de Pourvoi d'un DossierPIL
     * Retourne null si la requête n'existe pas
     * Si un numéro est fourni, construit la référence complète
     */
    public function updateRequetteComplement(int $dossierPILId, array $data): ?RequettePourvoi
    {
        $requette = RequettePourvoi::where('dossier_pil_id', $dossierPILId)->first();

        if (!$requette) {
            return null;
        }

        // Si un numéro est fourni, construire la référence complète
        if (isset($data['numero_notification_pourvoi']) && !empty($data['numero_notification_pourvoi'])) {
            $newRef = $this->buildReferenceFromNumber($data['numero_notification_pourvoi']);

            // Vérifier si ce numéro existe déjà dans une autre requète
            if ($newRef !== $requette->ref_notification_pourvoi) {
                $exists = RequettePourvoi::where('ref_notification_pourvoi', $newRef)->first();
                if ($exists) {
                    throw new \Exception("Le numéro {$data['numero_notification_pourvoi']} existe déjà dans le système (Réf: {$newRef})");
                }
            }

            $data['ref_notification_pourvoi'] = $newRef;
        }

        $requette->update($data);
        return $requette;
    }

    /**
     * Supprimer la Requête de Pourvoi d'un DossierPIL
     * Retourne true si supprimée, false si non trouvée
     */
    public function deleteRequetteComplement(int $dossierPILId): bool
    {
        $requette = RequettePourvoi::where('dossier_pil_id', $dossierPILId)->first();

        if (!$requette) {
            return false;
        }

        return $requette->delete();
    }

    /**
     * Rechercher des requêtes
     */
    public function search(string $query, int $perPage = 15): Paginator
    {
        return RequettePourvoi::whereHas('dossierPIL', function ($q) use ($query) {
            $q->where('numero_dossier_pil', 'ilike', "%{$query}%")
              ->orWhere('demandeur', 'ilike', "%{$query}%");
        })
        ->with(['dossierPIL'])
        ->paginate($perPage);
    }
}
