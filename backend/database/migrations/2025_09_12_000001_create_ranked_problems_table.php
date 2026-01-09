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
        Schema::create('ranked_problems', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('lobby_id');
            $table->unsignedBigInteger('problem_id');
            $table->enum('difficulty', ['easy', 'medium', 'hard']); // easy | medium | hard
            $table->timestamps();

            // Indexes
            $table->index(['lobby_id']);
            $table->index(['difficulty']);
            $table->unique(['lobby_id', 'problem_id'], 'ranked_problems_lobby_problem_unique');

            // Foreign keys
            $table->foreign('lobby_id')
                ->references('id')->on('lobbies')
                ->onDelete('cascade');
            $table->foreign('problem_id')
                ->references('id')->on('problems')
                ->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ranked_problems');
    }
};


