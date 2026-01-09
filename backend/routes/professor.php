<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\professor\ProblemManagement;
use App\Http\Controllers\professor\CompetitionController;
use App\Http\Controllers\professor\CompetitionParticipantsController;
use App\Http\Controllers\professor\LeaderboardController;
use App\Http\Controllers\professor\DashboardController;
use App\Http\Controllers\ProfileController;

Route::prefix('professor')->middleware(['auth:sanctum', 'audit'])->group(function () {
    
    Route::get('/dashboard/stats', [DashboardController::class, 'getStats']);

    Route::get('/profile', [ProfileController::class, 'show']);
    Route::post('/profile', [ProfileController::class, 'update']);
    
    Route::get('/problems/demographics', [ProblemManagement::class, 'demographics']);
    Route::get('/problems', [ProblemManagement::class, 'index']);
    Route::post('/problems', [ProblemManagement::class, 'store']);
    Route::get('/problems/{id}', [ProblemManagement::class, 'show']);
    Route::put('/problems/{id}', [ProblemManagement::class, 'update']);
    Route::delete('/problems/{id}', [ProblemManagement::class, 'destroy']);
    Route::put('/problems/{id}/activate', [ProblemManagement::class, 'activate']);
    Route::put('/problems/{id}/archive', [ProblemManagement::class, 'archive']);

    // Competitions
    Route::get('/competitions', [CompetitionController::class, 'index']);
    Route::post('/competitions', [CompetitionController::class, 'store']);
    Route::get('/competitions/problems', [CompetitionController::class, 'getProblems']);
    Route::get('/competitions/{id}', [CompetitionController::class, 'show']);
    Route::put('/competitions/{id}', [CompetitionController::class, 'update']);
    Route::get('/competitions/{id}/participants', [CompetitionController::class, 'getParticipants']);
    Route::post('/competitions/{competitionId}/participants/{participantId}/certificate', [CompetitionParticipantsController::class, 'uploadCertificate']);
    Route::delete('/competitions/{competitionId}/participants/{participantId}/certificate', [CompetitionParticipantsController::class, 'removeCertificate']);
    Route::post('/competitions/{competitionId}/participants/{participantId}/{action}', [CompetitionController::class, 'updateParticipant']);

    // Competition Participants Management
    Route::get('/competitions/{id}/details', [CompetitionParticipantsController::class, 'getCompetition']);
    Route::get('/competitions/{id}/participants/all', [CompetitionParticipantsController::class, 'getParticipants']);
    Route::get('/competitions/{id}/participants/pending', [CompetitionParticipantsController::class, 'getPendingParticipants']);
    Route::get('/competitions/{id}/participants/accepted', [CompetitionParticipantsController::class, 'getAcceptedParticipants']);
    Route::get('/competitions/{id}/participants/export-pdf', [CompetitionParticipantsController::class, 'exportParticipantsPdf']);
    
    // Specific status update routes (using CompetitionParticipantsController)
    Route::post('/competitions/{competitionId}/participants/{participantId}/accept', [CompetitionParticipantsController::class, 'acceptParticipant']);
    Route::post('/competitions/{competitionId}/participants/{participantId}/decline', [CompetitionParticipantsController::class, 'declineParticipant']);
    Route::post('/competitions/{competitionId}/participants/{participantId}/remove', [CompetitionParticipantsController::class, 'removeParticipant']);

    // Leaderboard
    Route::get('/leaderboard', [LeaderboardController::class, 'index']);
    Route::get('/leaderboard/ranks', [LeaderboardController::class, 'getRanks']);
    Route::get('/leaderboard/languages', [LeaderboardController::class, 'getLanguages']);
    Route::get('/leaderboard/user/{userId}', [LeaderboardController::class, 'getUserDetails']);
});