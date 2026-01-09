<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('student_dashboard_stats', function (Blueprint $table) {
            $table->id();

            // Link to users
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete()->index();
            // Overall metrics
            $table->unsignedInteger('problems_solved')->default(0);
            $table->unsignedInteger('solved_this_week')->default(0);
            $table->decimal('win_rate', 5, 2)->default(0);      // 0-100
            $table->decimal('win_rate_change', 5, 2)->default(0); // e.g. +3.00

            // Ranked matches (1v1)
            $table->unsignedInteger('ranked_wins')->default(0);
            $table->unsignedInteger('ranked_losses')->default(0);
            $table->unsignedInteger('ranked_matches')->default(0);

            // Battle Royale (5 players)
            $table->unsignedInteger('br_firsts')->default(0);
            $table->unsignedInteger('br_seconds')->default(0);
            $table->unsignedInteger('br_thirds')->default(0);
            $table->unsignedInteger('br_matches')->default(0);

            $table->timestamps();

            // Keep one row per user
            $table->unique('user_id');
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_dashboard_stats');
    }
};