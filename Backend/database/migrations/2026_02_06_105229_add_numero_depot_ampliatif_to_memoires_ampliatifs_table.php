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
        Schema::table('memoires_ampliatifs', function (Blueprint $table) {
            $table->string('numero_depot_ampliatif')->nullable()->after('date_depot_ampliatif');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('memoires_ampliatifs', function (Blueprint $table) {
            $table->dropColumn('numero_depot_ampliatif');
        });
    }
};
