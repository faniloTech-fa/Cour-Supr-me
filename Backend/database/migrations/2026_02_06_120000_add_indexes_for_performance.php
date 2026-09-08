<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations - Add indexes for better query performance
     */
    public function up(): void
    {
        // === DOSSIERS_PIL TABLE ===
        Schema::table('dossiers_pil', function (Blueprint $table) {
            // Index sur user_id (foreign key)
            $table->index('user_id', 'dossiers_pil_user_id_index');

            // Index sur est_enroller (filtering)
            $table->index('est_enroller', 'dossiers_pil_est_enroller_index');

            // Index sur created_at (sorting and filtering)
            $table->index('created_at', 'dossiers_pil_created_at_index');
        });

        // === REQUETTES_POURVOI TABLE ===
        Schema::table('requettes_pourvoi', function (Blueprint $table) {
            // Index sur dossier_pil_id (foreign key - CRITICAL for JOIN queries)
            $table->index('dossier_pil_id', 'requettes_pourvoi_dossier_pil_id_index');

            // Index sur date_depot_pourvoi (filtering)
            $table->index('date_depot_pourvoi', 'requettes_pourvoi_date_depot_index');
        });

        // === MEMOIRES_AMPLIATIFS TABLE ===
        Schema::table('memoires_ampliatifs', function (Blueprint $table) {
            // Index sur dossier_pil_id (foreign key - CRITICAL for JOIN queries)
            $table->index('dossier_pil_id', 'memoires_ampliatifs_dossier_pil_id_index');

            // Index sur date_depot_ampliatif (filtering)
            $table->index('date_depot_ampliatif', 'memoires_ampliatifs_date_depot_index');
        });

        // === MEMOIRES_DEFENSES TABLE ===
        Schema::table('memoires_defense', function (Blueprint $table) {
            // Index sur dossier_pil_id (foreign key - CRITICAL for JOIN queries)
            $table->index('dossier_pil_id', 'memoires_defense_dossier_pil_id_index');

            // Index sur date_depot_defense (filtering)
            $table->index('date_depot_defense', 'memoires_defense_date_depot_index');
        });

        // === RAPPORTS TABLE ===
        Schema::table('rapports', function (Blueprint $table) {
            // Index sur dossier_pil_id (foreign key - CRITICAL for JOIN queries)
            $table->index('dossier_pil_id', 'rapports_dossier_pil_id_index');

            // Index sur date_designation_rapporteur (filtering)
            $table->index('date_designation_rapporteur', 'rapports_date_designation_index');

            // Index sur date_depot_rapporteur (filtering)
            $table->index('date_depot_rapporteur', 'rapports_date_depot_index');

            // Index sur est_envoye_au_rapporteur (filtering)
            $table->index('est_envoye_au_rapporteur', 'rapports_est_envoye_index');
        });

        // === DOSSIERS_CONNEXES TABLE ===
        Schema::table('dossiers_connexes', function (Blueprint $table) {
            // Index sur dossier_pil_id (foreign key - CRITICAL for JOIN queries)
            $table->index('dossier_pil_id', 'dossiers_connexes_dossier_pil_id_index');
        });

        // === AUDIANCES TABLE ===
        Schema::table('audiances', function (Blueprint $table) {
            // Index sur dossier_pil_id (foreign key - CRITICAL for JOIN queries)
            $table->index('dossier_pil_id', 'audiances_dossier_pil_id_index');

            // Index sur date_audience (filtering and sorting)
            $table->index('date_audience', 'audiances_date_audience_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // === DOSSIERS_PIL TABLE ===
        Schema::table('dossiers_pil', function (Blueprint $table) {
            $table->dropIndexIfExists('dossiers_pil_user_id_index');
            $table->dropIndexIfExists('dossiers_pil_est_enroller_index');
            $table->dropIndexIfExists('dossiers_pil_created_at_index');
        });

        // === REQUETTES_POURVOI TABLE ===
        Schema::table('requettes_pourvoi', function (Blueprint $table) {
            $table->dropIndexIfExists('requettes_pourvoi_dossier_pil_id_index');
            $table->dropIndexIfExists('requettes_pourvoi_date_depot_index');
        });

        // === MEMOIRES_AMPLIATIFS TABLE ===
        Schema::table('memoires_ampliatifs', function (Blueprint $table) {
            $table->dropIndexIfExists('memoires_ampliatifs_dossier_pil_id_index');
            $table->dropIndexIfExists('memoires_ampliatifs_date_depot_index');
        });

        // === MEMOIRES_DEFENSES TABLE ===
        Schema::table('memoires_defense', function (Blueprint $table) {
            $table->dropIndexIfExists('memoires_defense_dossier_pil_id_index');
            $table->dropIndexIfExists('memoires_defense_date_depot_index');
        });

        // === RAPPORTS TABLE ===
        Schema::table('rapports', function (Blueprint $table) {
            $table->dropIndexIfExists('rapports_dossier_pil_id_index');
            $table->dropIndexIfExists('rapports_date_designation_index');
            $table->dropIndexIfExists('rapports_date_depot_index');
            $table->dropIndexIfExists('rapports_est_envoye_index');
        });

        // === DOSSIERS_CONNEXES TABLE ===
        Schema::table('dossiers_connexes', function (Blueprint $table) {
            $table->dropIndexIfExists('dossiers_connexes_dossier_pil_id_index');
        });

        // === AUDIANCES TABLE ===
        Schema::table('audiances', function (Blueprint $table) {
            $table->dropIndexIfExists('audiances_dossier_pil_id_index');
            $table->dropIndexIfExists('audiances_date_audience_index');
        });
    }
};
