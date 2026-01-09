<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Match Queue
        Schema::create('match_queues', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->enum('status', ['searching', 'matched', 'cancelled'])->default('searching');
            $table->timestamps();
            
            // Indexes for performance
            $table->index(['status', 'created_at']); // For finding active searches by time
            $table->index('user_id'); // For finding user's queue status
        });

        // 2. Match Requests
        Schema::create('match_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('player1_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('player2_id')->constrained('users')->onDelete('cascade');
            $table->enum('status', ['pending', 'accepted', 'declined', 'expired'])->default('pending');
            $table->timestamps();
            
            // Indexes for performance
            $table->index(['player1_id', 'status']); // For finding user's outgoing requests
            $table->index(['player2_id', 'status']); // For finding user's incoming requests
            $table->index(['status', 'created_at']); // For finding requests by status and time
            $table->index(['player1_id', 'player2_id']); // For checking existing requests between users
        });

        // 3. Match Acceptances
        Schema::create('match_acceptances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('match_request_id')->constrained('match_requests')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->enum('status', ['pending', 'accepted', 'declined'])->default('pending');
            $table->timestamp('responded_at')->nullable();
            $table->timestamps();
            
            // Indexes for performance
            $table->index(['match_request_id', 'status']); // For finding acceptances by request and status
            $table->index(['user_id', 'status']); // For finding user's acceptances
            $table->index(['status', 'created_at']); // For finding pending acceptances by time
        });

        // 4. Lobbies
        Schema::create('lobbies', function (Blueprint $table) {
            $table->id();
            $table->foreignId('match_request_id')->constrained('match_requests')->onDelete('cascade');
            $table->foreignId('player1_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('player2_id')->constrained('users')->onDelete('cascade');
            $table->enum('status', ['waiting', 'cancelled', 'expired', 'ready'])->default('waiting');
            $table->timestamp('start_time')->nullable();
            $table->timestamp('end_time')->nullable();
            $table->timestamps();
            
            // Indexes for performance
            $table->index(['status', 'created_at']); // For finding active lobbies by time
            $table->index(['player1_id', 'status']); // For finding user's lobbies as player1
            $table->index(['player2_id', 'status']); // For finding user's lobbies as player2
            $table->index(['match_request_id']); // For finding lobby by match request
            $table->index(['start_time']); // For finding lobbies by start time
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('lobbies');
        Schema::dropIfExists('match_acceptances');
        Schema::dropIfExists('match_requests');
        Schema::dropIfExists('match_queues');
    }
};