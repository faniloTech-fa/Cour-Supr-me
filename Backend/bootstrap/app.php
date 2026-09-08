<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__.'/../routes/api.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Enregistrer le middleware CORS pour l'API
        $middleware->api(append: [
            \Illuminate\Http\Middleware\HandleCors::class,
        ]);

        // Alias pour les middlewares de rôle
        $middleware->alias([
            'role.greffier' => \App\Http\Middleware\CheckRoleGreffier::class,
            'role.ppcs' => \App\Http\Middleware\CheckRolePPCS::class,
            'role.greffiers.ppcs' => \App\Http\Middleware\CheckRoleGreffiersAndPPCS::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();
