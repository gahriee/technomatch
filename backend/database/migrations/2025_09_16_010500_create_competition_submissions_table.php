<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('competition_submissions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('competition_id')->constrained('competitions')->cascadeOnDelete();
            $table->foreignId('problem_id')->constrained('problems')->cascadeOnDelete();
            $table->unsignedBigInteger('language_id')->nullable();
            $table->foreignId('competition_history_id')->nullable()->constrained('competition_histories')->nullOnDelete();
            $table->longText('source_code')->nullable();
            $table->longText('stdout')->nullable();
            $table->longText('stderr')->nullable();
            $table->string('status')->nullable();
            $table->decimal('execution_time', 8, 3)->nullable();
            $table->unsignedInteger('memory_used')->nullable();
            $table->unsignedInteger('score')->default(0);
            $table->json('test_case_results')->nullable();
            $table->timestamps();

            $table->index(['competition_id', 'problem_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('competition_submissions');
    }
};


