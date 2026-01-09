<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('leaderboards', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete()->index();
            $table->foreignId('season_id')->nullable()->constrained('seasons')->nullOnDelete()->index();

            // Core progression
            $table->unsignedInteger('rating')->default(1000)->index();  // MMR for matchmaking
            $table->unsignedInteger('points')->default(0);              // 0–100 progress inside current rank
            $table->foreignId('rank_id')->nullable()->constrained('ranks')->nullOnDelete()->index(); // optional: Bronze, Silver, etc.

            $table->timestamps();
            $table->softDeletes();

            // Ensure only one leaderboard row per user per season
            $table->unique(['user_id', 'season_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('leaderboards');
    }
};
