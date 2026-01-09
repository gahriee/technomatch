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
        Schema::create('audit_logs', function (Blueprint $table): void {
            $table->id(); // Log ID

            // When the action occurred (UTC recommended). Using timestamp with timezone
            $table->timestampTz('occurred_at')->useCurrent();

            // Who did the action
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('user_role', 50)->nullable();

            // What happened and where
            $table->string('action', 100); // e.g., LOGIN, CREATE, UPDATE
            $table->string('entity', 100); // Entity / Resource name
            $table->string('entity_id', 64)->nullable(); // Identifier of affected record

            // Request context
            $table->ipAddress('ip_address')->nullable();
            $table->text('user_agent')->nullable();

            // Optional geolocation or structured location data
            $table->json('location')->nullable();

            $table->timestamps();

            // Helpful indexes for common queries
            $table->index('occurred_at');
            $table->index(['entity', 'entity_id']);
            $table->index(['user_id', 'action']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
    }
};


