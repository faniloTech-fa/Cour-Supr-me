<?php

// Test script to verify filter functionality
// Run this from backend root: php test_filters.php

require 'vendor/autoload.php';

$app = require_once 'bootstrap/app.php';

use App\Models\DossierPIL;
use App\Models\RequettePourvoi;
use Illuminate\Contracts\Console\Kernel;

$kernel = $app->make(Kernel::class);
$kernel->bootstrap();

echo "\n=== TEST FILTERS FOR DOSSIERS PIL ===\n\n";

// Count total dossiers
$totalDossiers = DossierPIL::count();
echo "📊 Total DossiersPIL in database: $totalDossiers\n";

// Count dossiers with pourvoi
$withPourvoi = DossierPIL::whereHas('requettePourvoi')->count();
echo "✅ DossiersPIL WITH RequettePourvoi: $withPourvoi\n";

// Count dossiers without pourvoi
$withoutPourvoi = DossierPIL::whereDoesntHave('requettePourvoi')->count();
echo "❌ DossiersPIL WITHOUT RequettePourvoi: $withoutPourvoi\n";

// Count total requettes pourvoi
$totalRequettes = RequettePourvoi::count();
echo "\n📋 Total RequettesPourvoi in database: $totalRequettes\n";

// Show dossiers with pourvoi (if any)
if ($withPourvoi > 0) {
    echo "\n🔍 Dossiers WITH RequettePourvoi:\n";
    $dossiersWithPourvoi = DossierPIL::whereHas('requettePourvoi')
        ->select('id', 'numero_dossier_pil')
        ->with('requettePourvoi:id,dossier_pil_id,ref_notification_pourvoi')
        ->get();

    foreach ($dossiersWithPourvoi as $dossier) {
        echo "  - ID: {$dossier->id}, Numero: {$dossier->numero_dossier_pil}, Ref: {$dossier->requettePourvoi->ref_notification_pourvoi}\n";
    }
}

// Show dossiers without pourvoi (first 5)
if ($withoutPourvoi > 0) {
    echo "\n🔍 Dossiers WITHOUT RequettePourvoi (first 5):\n";
    $dossiersWithoutPourvoi = DossierPIL::whereDoesntHave('requettePourvoi')
        ->select('id', 'numero_dossier_pil')
        ->limit(5)
        ->get();

    foreach ($dossiersWithoutPourvoi as $dossier) {
        echo "  - ID: {$dossier->id}, Numero: {$dossier->numero_dossier_pil}\n";
    }

    if ($withoutPourvoi > 5) {
        echo "  ... and " . ($withoutPourvoi - 5) . " more\n";
    }
}

echo "\n=== SUMMARY ===\n";
echo "Total: $totalDossiers | With Pourvoi: $withPourvoi | Without Pourvoi: $withoutPourvoi\n";
echo "Math Check: $withPourvoi + $withoutPourvoi = " . ($withPourvoi + $withoutPourvoi) . " (should equal $totalDossiers)\n";

echo "\n✅ If math checks out, filters are working correctly!\n\n";
