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
        Schema::table('memoires_defense', function (Blueprint $table) {
            $table->string('expediteur')->nullable()->after('ref_notification_defense');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('memoires_defense', function (Blueprint $table) {
            $table->dropColumn('expediteur');
        });
    }
};
