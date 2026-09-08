<?php

namespace App\Console\Commands;

use App\Models\DossierPIL;
use App\Services\DossierPILService;
use Illuminate\Console\Command;

class TestAPIEndpoint extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'test:api-endpoint';

    /**
     * The description of the console command.
     *
     * @var string
     */
    protected $description = 'Test the API endpoint for dossiers-pil with filtering';

    protected DossierPILService $dossierService;

    public function __construct(DossierPILService $dossierService)
    {
        parent::__construct();
        $this->dossierService = $dossierService;
    }

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info("\n=== TEST API ENDPOINT BEHAVIORS ===\n");

        // Test 1: All dossiers
        $this->info("✅ Test 1: getAllDossiers() - should return 14");
        $all = $this->dossierService->getAllDossiers(100, 1);
        $this->line("   Result: {$all->total()} dossiers");

        // Test 2: Dossiers with pourvoi
        $this->info("\n✅ Test 2: getDossiersWithPourvoi() - should return 5");
        $with = $this->dossierService->getDossiersWithPourvoi(100, 1);
        $this->line("   Result: {$with->total()} dossiers");

        // Test 3: Dossiers without pourvoi
        $this->info("\n✅ Test 3: getDossiersWithoutPourvoi() - should return 9");
        $without = $this->dossierService->getDossiersWithoutPourvoi(100, 1);
        $this->line("   Result: {$without->total()} dossiers");

        // Show first few items
        if ($without->count() > 0) {
            $this->info("\n   First items without pourvoi:");
            foreach ($without->items() as $dossier) {
                $this->line("   - ID: {$dossier->id}, Numero: {$dossier->numero_dossier_pil}");
            }
        }

        // Test 4: Pagination with per_page=4
        $this->info("\n✅ Test 4: getDossiersWithoutPourvoi(4, 1) - should return first 4 of 9");
        $page1 = $this->dossierService->getDossiersWithoutPourvoi(4, 1);
        $this->line("   Page 1 Count: {$page1->count()}, Total: {$page1->total()}, Last Page: {$page1->lastPage()}");

        foreach ($page1->items() as $dossier) {
            $this->line("   - {$dossier->numero_dossier_pil}");
        }

        $this->info("\n✅ Test 5: getDossiersWithoutPourvoi(4, 2) - should return next 4");
        $page2 = $this->dossierService->getDossiersWithoutPourvoi(4, 2);
        $this->line("   Page 2 Count: {$page2->count()}, Total: {$page2->total()}");

        foreach ($page2->items() as $dossier) {
            $this->line("   - {$dossier->numero_dossier_pil}");
        }

        $this->info("\n=== SUMMARY ===");
        $this->line("AllDossiers: {$all->total()} | With: {$with->total()} | Without: {$without->total()}");
        $this->line("Expected Without: 9 | Actual: {$without->total()}");

        if ($without->total() === 9) {
            $this->info("\n✅ SUCCESS: API services are filtering correctly!\n");
        } else {
            $this->error("\n❌ ERROR: API services are not filtering correctly!\n");
        }
    }
}
