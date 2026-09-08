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
        Schema::create('audiances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('dossier_pil_id')->constrained('dossiers_pil')->onDelete('cascade');
            $table->dateTime('date_audience')->nullable();
            $table->string('lieu_audience')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('audiances');
    }
};
