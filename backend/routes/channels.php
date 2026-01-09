<?php

use Illuminate\Support\Facades\Broadcast;

// Broadcasting routes without authentication
Broadcast::routes();

// Simplified channel authorization without user authentication
Broadcast::channel('user-matches', fn () => true);
Broadcast::channel('user-matches.{userId}', fn ($userId) => true);
Broadcast::channel('lobby.{lobbyId}', function ($lobbyId) {
    // Allow access to lobby channels without authentication
    return true;
});