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
        Schema::table('dossiers_pil', function (Blueprint $table) {
            // Ajouter la colonne updated_by pour tracker qui a modifié le dossier
            $table->unsignedBigInteger('updated_by')->nullable()->after('user_id');

            // Ajouter la clé étrangère
            $table->foreign('updated_by')
                ->references('id')
                ->on('utilisateurs')
                ->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('dossiers_pil', function (Blueprint $table) {
            // Supprimer la clé étrangère
            $table->dropForeign(['updated_by']);
            // Supprimer la colonne
            $table->dropColumn('updated_by');
        });
    }
};
