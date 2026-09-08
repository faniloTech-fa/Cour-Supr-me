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
        Schema::create('dossiers_pil', function (Blueprint $table) {
            $table->id();

            // Champs principaux
            $table->string('numero_dossier_pil')->unique();
            $table->string('demandeur');
            $table->string('nom_defendeurs')->nullable();
            $table->string('domicile_defendeurs')->nullable();
            $table->string('decision_attaquee')->nullable();
            $table->string('juridiction_provenance')->nullable();
            $table->text('observation')->nullable();
            $table->string('url_fichiers_pil')->nullable();

            // Statut et relations
            $table->boolean('est_enroller')->default(false);
            $table->foreignId('user_id')->constrained('utilisateurs')->onDelete('cascade');

            // Timestamps
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('dossiers_pil');
    }
};
