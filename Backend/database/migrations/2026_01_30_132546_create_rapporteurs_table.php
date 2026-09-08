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
        Schema::create('rapporteurs', function (Blueprint $table) {
            $table->id();
            $table->string('nom_rapporteur');
            $table->string('nom_designateur')->nullable();
            $table->string('photo_rapporteur')->nullable();
            $table->string('im_rapporteur')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rapporteurs');
    }
};
