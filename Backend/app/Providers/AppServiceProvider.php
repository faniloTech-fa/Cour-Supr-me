<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use App\Services\DossierPILService;
use App\Services\BordereauEnvoiService;
use App\Services\NotificationService;
use App\Services\ReclamationService;
use App\Services\UtilisateurService;
use App\Services\RapporteurService;
use App\Services\RequettePourvoiService;
use App\Services\MemoireAmpliatifService;
use App\Services\MemoireDefenseService;
use App\Services\RapportService;
use App\Services\DossierConnexeService;
use App\Services\AudianceService;
use App\Http\Controllers\DossierPILController;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // Services génériques
        $this->app->singleton(DossierPILService::class, function ($app) {
            return new DossierPILService();
        });

        $this->app->singleton(BordereauEnvoiService::class, function ($app) {
            return new BordereauEnvoiService();
        });

        $this->app->singleton(NotificationService::class, function ($app) {
            return new NotificationService();
        });

        $this->app->singleton(ReclamationService::class, function ($app) {
            return new ReclamationService();
        });

        $this->app->singleton(UtilisateurService::class, function ($app) {
            return new UtilisateurService();
        });

        $this->app->singleton(RapporteurService::class, function ($app) {
            return new RapporteurService();
        });

        // Services spécialisés pour les types de DossierPIL
        $this->app->singleton(RequettePourvoiService::class, function ($app) {
            return new RequettePourvoiService($app->make(DossierPILService::class));
        });

        $this->app->singleton(MemoireAmpliatifService::class, function ($app) {
            return new MemoireAmpliatifService($app->make(DossierPILService::class));
        });

        $this->app->singleton(MemoireDefenseService::class, function ($app) {
            return new MemoireDefenseService($app->make(DossierPILService::class));
        });

        $this->app->singleton(RapportService::class, function ($app) {
            return new RapportService($app->make(DossierPILService::class));
        });

        $this->app->singleton(DossierConnexeService::class, function ($app) {
            return new DossierConnexeService($app->make(DossierPILService::class));
        });

        $this->app->singleton(AudianceService::class, function ($app) {
            return new AudianceService($app->make(DossierPILService::class));
        });

        // Controller DossierPIL avec injection de dépendances
        $this->app->singleton(DossierPILController::class, function ($app) {
            return new DossierPILController(
                $app->make(DossierPILService::class),
                $app->make(RequettePourvoiService::class),
                $app->make(MemoireAmpliatifService::class),
                $app->make(MemoireDefenseService::class),
                $app->make(RapportService::class),
                $app->make(DossierConnexeService::class),
                $app->make(AudianceService::class)
            );
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        //
    }
}

