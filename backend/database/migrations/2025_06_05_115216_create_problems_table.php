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
        Schema::create('problems', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('description');
            $table->enum('difficulty', ['easy', 'medium', 'hard']);
            $table->json('constraints');
            $table->json('tags');
            $table->enum('status', ['active', 'archived']);
            $table->timestamps();
            $table->softDeletes();

            $table->unique('title');
            $table->index('title');
            $table->index('status');
            $table->index('difficulty');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('problems');
    }
};
