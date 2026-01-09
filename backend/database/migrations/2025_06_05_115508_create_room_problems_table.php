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
    Schema::create('room_problems', function (Blueprint $table) {
        $table->id();
        $table->foreignId('room_id')->constrained('rooms')->onDelete('cascade');
        $table->foreignId('problem_id')->constrained('problems')->onDelete('cascade');
        $table->integer('points');
        $table->timestamps();
        $table->softDeletes();

        $table->index('room_id');
        $table->unique(['room_id', 'problem_id']);
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('room_problems');
    }
};
