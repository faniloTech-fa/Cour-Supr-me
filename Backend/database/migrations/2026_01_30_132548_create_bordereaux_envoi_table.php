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
        Schema::create('bordereaux_envoi', function (Blueprint $table) {
            $table->id();
            $table->string('numero_bordereau')->unique();
            $table->integer('rang')->nullable();
            $table->string('designation');
            $table->integer('nombre')->default(0);
            $table->text('observation')->nullable();
            $table->boolean('est_signer_gec')->default(false);
            $table->boolean('est_envoye_ppcs')->default(false);
            $table->string('url_fichier_bordereau')->nullable();
            $table->foreignId('dossier_pil_id')->constrained('dossiers_pil')->onDelete('cascade');
            $table->foreignId('rapporteur_id')->nullable()->constrained('rapporteurs')->onDelete('set null');
            $table->foreignId('notification_id')->nullable()->constrained('notifications')->onDelete('set null');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('bordereaux_envoi');
    }
};
