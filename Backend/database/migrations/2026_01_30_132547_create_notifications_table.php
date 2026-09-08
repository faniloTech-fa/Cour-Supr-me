<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('notifications', function (Blueprint $table) {
            $table->id();
            $table->string('numero_notification')->unique();
            $table->string('partie_concernee');
            $table->string('ordonnance_ou_arret')->nullable();
            $table->string('adresse')->nullable();
            $table->string('url_fichier_notification')->nullable();
            $table->string('statut_notification')->default('En attente');
            $table->foreignId('dossier_pil_id')->constrained('dossiers_pil')->onDelete('cascade');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('notifications');
    }
};
