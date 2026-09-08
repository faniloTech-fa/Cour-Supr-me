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
        Schema::create('rapports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('dossier_pil_id')->constrained('dossiers_pil')->onDelete('cascade');
            $table->dateTime('date_designation_rapporteur')->nullable();
            $table->string('nom_rapporteur')->nullable();
            $table->dateTime('date_depot_rapporteur')->nullable();
            $table->string('numero_depot_rapporteur')->nullable();
            $table->string('url_fichier_rapport')->nullable();
            $table->boolean('est_envoye_au_rapporteur')->default(false);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rapports');
    }
};
