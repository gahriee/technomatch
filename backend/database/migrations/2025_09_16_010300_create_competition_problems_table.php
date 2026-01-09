<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('competition_problems', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('competition_id')->constrained('competitions')->cascadeOnDelete();
            $table->foreignId('problem_id')->constrained('problems')->cascadeOnDelete();
            $table->string('difficulty')->nullable();
            $table->decimal('testcase_score', 8, 2)->default(0);
            $table->timestamps();

            $table->unique(['competition_id', 'problem_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('competition_problems');
    }
};


