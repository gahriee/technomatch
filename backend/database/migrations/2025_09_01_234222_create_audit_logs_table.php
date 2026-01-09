<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            
            // Who performed the action (nullable if system-generated)
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete()->index();

            // Short action type (e.g., "login", "match_played", "rank_up")
            $table->string('action', 100)->index();

            // Optional: the model/table affected
            $table->string('auditable_type')->nullable();  // e.g., "App\Models\Leaderboard"
            $table->unsignedBigInteger('auditable_id')->nullable(); // e.g., affected row ID

            // Extra details (JSON or text)
            $table->json('metadata')->nullable(); // e.g., {"old_rank":"Bronze 3","new_rank":"Silver 1"}

            $table->ipAddress('ip_address')->nullable();   // store where action came from
            $table->string('user_agent')->nullable();      // browser/device info

            $table->timestamps();

            // Indexing for faster queries
            $table->index(['auditable_type', 'auditable_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
    }
};
