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
        Schema::create('ranked_histories', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('lobby_id');
            $table->unsignedBigInteger('user_id');

            // Basic scoring summary
            $table->integer('points_change')->default(0); // ELO or rank delta
            $table->unsignedInteger('submission_count')->default(0);
            $table->unsignedInteger('total_score')->default(0);

            // Optional detailed scoring
            // per_problem_scores: { problem_id: { score:int, attempts:int, status:string } }
            $table->json('per_problem_scores')->nullable();
            // per_testcase_scores: { problem_id: { test_case_id: { status:string, time:float, memory:int } } }
            $table->json('per_testcase_scores')->nullable();

            $table->timestamp('finished_at')->nullable();
            $table->timestamps();

            // Indexes
            $table->index(['lobby_id']);
            $table->index(['user_id']);
            $table->unique(['lobby_id', 'user_id'], 'ranked_histories_lobby_user_unique');

            // Foreign keys
            $table->foreign('lobby_id')
                ->references('id')->on('lobbies')
                ->onDelete('cascade');
            $table->foreign('user_id')
                ->references('id')->on('users')
                ->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ranked_histories');
    }
};


