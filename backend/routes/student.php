<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\student\TopBarController;
use App\Http\Controllers\student\StudentProfileController;
use App\Http\Controllers\student\DashboardController;
use App\Http\Controllers\student\ProgressiveController;
use App\Http\Controllers\student\ProgressiveGameController;
use App\Http\Controllers\student\QuickMatchController;
use App\Http\Controllers\student\RankedGameController;
use App\Http\Controllers\student\LeaderboardController;
use App\Http\Controllers\student\RecentMatchController;
use App\Http\Controllers\student\CompetitionController;
use App\Http\Controllers\student\CompetitionMatchController;
use App\Http\Controllers\ProfileController;
/*
|--------------------------------------------------------------------------
| Student API Routes
|--------------------------------------------------------------------------
|
| These routes are for student-specific functionality and require student role.
|
*/

Route::prefix('student')->middleware('auth:sanctum')->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'dashboard']);

    Route::get('/profile', [ProfileController::class, 'show']);
    Route::post('/profile', [ProfileController::class, 'update']);
    // Topbar endpoints
    Route::prefix('user-profiles')->group(function () {
        Route::post('update-username', [StudentProfileController::class, 'updateUsername']);
        Route::post('update-avatar', [StudentProfileController::class, 'updateAvatar']);
        Route::post('check-username', [StudentProfileController::class, 'checkUsername']);
        Route::post('complete-profile', [StudentProfileController::class, 'completeProfile']);
        Route::post('update-password', [StudentProfileController::class, 'updatePassword']);
    });

    // Progressive problems listing
    Route::get('/problems/progress', [ProgressiveController::class, 'progress']);
    Route::get('/problems', [ProgressiveController::class, 'index']);

    // Progressive game endpoints
    Route::get('/game/problems/{id}', [ProgressiveGameController::class, 'show']);
    Route::get('/game/submissions/latest/{problemId}', [ProgressiveGameController::class, 'latest']);
    Route::post('/game/submissions', [ProgressiveGameController::class, 'store']);

    // Quick Match endpoints
    Route::prefix('quick-match')->group(function () {
        // Queue management
        Route::post('/queue/join', [QuickMatchController::class, 'joinQueue']);
        Route::delete('/queue/leave', [QuickMatchController::class, 'leaveQueue']);
        Route::get('/queue/status', [QuickMatchController::class, 'getQueueStatus']);

        // Lobby management
        Route::get('/lobby/active', [QuickMatchController::class, 'getActiveLobby']);
        Route::post('/lobby/{id}/start', [QuickMatchController::class, 'startLobby']);
        Route::post('/lobby/{id}/end', [QuickMatchController::class, 'endLobby']);

        // Lobby accept/decline (new flow)
        Route::post('/lobbies/{id}/ready', [QuickMatchController::class, 'lobbyReady']);
        Route::post('/lobbies/{id}/decline', [QuickMatchController::class, 'lobbyDecline']);

        // History
        Route::get('/history', [QuickMatchController::class, 'getMatchHistory']);
        
        // Cleanup (can be called by scheduled jobs)
        Route::post('/cleanup-expired', [QuickMatchController::class, 'cleanupExpiredRequests']);
    });

    // Ranked game endpoints
    Route::prefix('ranked')->group(function () {
        Route::get('/debug/{lobbyId}', [RankedGameController::class, 'debug']);
        Route::get('/lobbies/{lobbyId}', [RankedGameController::class, 'show']);
        Route::get('/lobbies/{lobbyId}/problems/{problemId}/latest', [RankedGameController::class, 'latest']);
        Route::get('/lobbies/{lobbyId}/status', [RankedGameController::class, 'getLobbyStatus']);
        Route::post('/submissions', [RankedGameController::class, 'store']);
        Route::post('/lobbies/{lobbyId}/finish', [RankedGameController::class, 'finish']);
        Route::post('/lobbies/{lobbyId}/track-alt-tab', [RankedGameController::class, 'trackAltTab'])->name('ranked.track-alt-tab');
        Route::get('/lobbies/{lobbyId}/alt-tab-count', [RankedGameController::class, 'getAltTabCount']);
    });

    // Leaderboard endpoints
    Route::get('/leaderboard', [LeaderboardController::class, 'index']);
    Route::get('/leaderboard/my-rank', [LeaderboardController::class, 'myRank']);
    Route::get('/leaderboard/ranks', [LeaderboardController::class, 'getRanks']);

    // Recent matches endpoint
    Route::get('/recent-matches', [RecentMatchController::class, 'index']);

    // Competition endpoints
    Route::get('/competitions', [CompetitionController::class, 'index']);
    Route::get('/my-competitions', [CompetitionController::class, 'myCompetitions']);
    Route::get('/competitions/my-certificates', [CompetitionController::class, 'myCertificates']);
    Route::prefix('competitions')->group(function () {
        Route::get('/{id}', [CompetitionController::class, 'show']);
        Route::get('/{id}/participants', [CompetitionController::class, 'participants']);
        Route::get('/{id}/user-history', [CompetitionController::class, 'userHistory']);
        Route::post('/join', [CompetitionController::class, 'join']);
        Route::post('/join-private', [CompetitionController::class, 'joinPrivate']);
        Route::get('/{id}/problems', [CompetitionMatchController::class, 'show']);
        Route::get('/{id}/problems/{problemId}/latest', [CompetitionMatchController::class, 'latest']);
        Route::get('/{id}/status', [CompetitionMatchController::class, 'getCompetitionStatus']);
        Route::post('/{id}/submissions', [CompetitionMatchController::class, 'store']);
        Route::post('/{id}/finish', [CompetitionMatchController::class, 'finish']);
        Route::post('/{id}/track-alt-tab', [CompetitionMatchController::class, 'trackAltTab']);
        Route::get('/{id}/alt-tab-count', [CompetitionMatchController::class, 'getAltTabCount']);
    });


}); 