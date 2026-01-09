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
        Schema::create('rooms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('host_id')->constrained('users')->onDelete('cascade');
            $table->string('name');
            $table->string('description')->nullable();
            $table->integer('duration');
            $table->enum('status', ['waiting', 'ongoing', 'finished']);
            $table->foreignId('minimum_rank_id')->constrained('ranks')->onDelete('cascade');
            $table->foreignId('maximum_rank_id')->constrained('ranks')->onDelete('cascade');
            $table->boolean('is_private');
            $table->string('password')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('finished_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->unique('name');
            $table->index('status');
            $table->index('is_private');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rooms');
    }
};
