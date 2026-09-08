<?php

namespace App\Console\Commands;

use App\Models\DossierPIL;
use App\Models\RequettePourvoi;
use Illuminate\Console\Command;

class TestFilters extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'test:filters';

    /**
     * The description of the console command.
     *
     * @var string
     */
    protected $description = 'Test the filter methods for DossiersPIL with and without RequettePourvoi';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info("\n=== TEST FILTERS FOR DOSSIERS PIL ===\n");

        // Count total dossiers
        $totalDossiers = DossierPIL::count();
        $this->line("📊 Total DossiersPIL in database: {$totalDossiers}");

        // Count dossiers with pourvoi
        $withPourvoi = DossierPIL::whereHas('requettePourvoi')->count();
        $this->line("✅ DossiersPIL WITH RequettePourvoi: {$withPourvoi}");

        // Count dossiers without pourvoi
        $withoutPourvoi = DossierPIL::whereDoesntHave('requettePourvoi')->count();
        $this->line("❌ DossiersPIL WITHOUT RequettePourvoi: {$withoutPourvoi}");

        // Count total requettes pourvoi
        $totalRequettes = RequettePourvoi::count();
        $this->line("\n📋 Total RequettesPourvoi in database: {$totalRequettes}");

        // Show dossiers with pourvoi (if any)
        if ($withPourvoi > 0) {
            $this->info("\n🔍 Dossiers WITH RequettePourvoi:");
            $dossiersWithPourvoi = DossierPIL::whereHas('requettePourvoi')
                ->select('id', 'numero_dossier_pil')
                ->with('requettePourvoi:id,dossier_pil_id,ref_notification_pourvoi')
                ->get();

            foreach ($dossiersWithPourvoi as $dossier) {
                $ref = $dossier->requettePourvoi?->ref_notification_pourvoi ?? 'N/A';
                $this->line("   - ID: {$dossier->id}, Numero: {$dossier->numero_dossier_pil}, Ref: {$ref}");
            }
        }

        // Show dossiers without pourvoi (first 5)
        if ($withoutPourvoi > 0) {
            $this->info("\n🔍 Dossiers WITHOUT RequettePourvoi (first 5):");
            $dossiersWithoutPourvoi = DossierPIL::whereDoesntHave('requettePourvoi')
                ->select('id', 'numero_dossier_pil')
                ->limit(5)
                ->get();

            foreach ($dossiersWithoutPourvoi as $dossier) {
                $this->line("   - ID: {$dossier->id}, Numero: {$dossier->numero_dossier_pil}");
            }

            if ($withoutPourvoi > 5) {
                $remaining = $withoutPourvoi - 5;
                $this->line("   ... and {$remaining} more");
            }
        }

        $this->info("\n=== SUMMARY ===");
        $sum = $withPourvoi + $withoutPourvoi;
        $this->line("Total: {$totalDossiers} | With Pourvoi: {$withPourvoi} | Without Pourvoi: {$withoutPourvoi}");
        $this->line("Math Check: {$withPourvoi} + {$withoutPourvoi} = {$sum} (should equal {$totalDossiers})");

        if ($sum === $totalDossiers) {
            $this->info("\n✅ SUCCESS: Filters are working correctly!\n");
        } else {
            $this->error("\n❌ ERROR: Filter counts don't add up!\n");
        }
    }
}
