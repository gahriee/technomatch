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
        Schema::create('ranked_submissions', function (Blueprint $table) {
            $table->id();

            // Relationships / identifiers
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('lobby_id')->constrained('lobbies')->cascadeOnDelete();
            $table->foreignId('problem_id')->constrained('problems')->cascadeOnDelete();
            $table->unsignedBigInteger('language_id');

            // Optional link to ranked_histories for convenience
            $table->foreignId('ranked_history_id')->nullable()->constrained('ranked_histories')->nullOnDelete();

            // Payload
            $table->longText('source_code');
            $table->longText('stdout')->nullable();
            $table->longText('stderr')->nullable();

            // Metadata
            $table->string('status')->nullable();
            $table->double('execution_time')->nullable();
            $table->unsignedBigInteger('memory_used')->nullable();
            $table->unsignedInteger('score')->nullable();
            $table->json('test_case_results')->nullable(); // array of per-test statuses or details

            // Indexes
            $table->index('user_id');
            $table->index('lobby_id');
            $table->index('problem_id');
            $table->index('ranked_history_id');

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ranked_submissions');
    }
};


