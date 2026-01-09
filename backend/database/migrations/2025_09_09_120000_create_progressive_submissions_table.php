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
        Schema::create('progressive_submissions', function (Blueprint $table) {
            $table->id();

            // Relationships / identifiers
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('problem_id')->constrained('problems')->cascadeOnDelete();
            $table->unsignedBigInteger('language_id');

            // Payload
            $table->longText('source_code');
            $table->longText('stdout')->nullable();
            $table->longText('stderr')->nullable();

            // Metadata
            $table->string('status')->nullable();
            $table->double('execution_time')->nullable();
            $table->unsignedBigInteger('memory_used')->nullable();

            // Indexes
            $table->index('user_id');
            $table->index('problem_id');

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('progressive_submissions');
    }
};


