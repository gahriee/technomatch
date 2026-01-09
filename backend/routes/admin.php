<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\admin\UserManagementController;
use App\Http\Controllers\admin\ProblemManagement;
use App\Http\Controllers\admin\StaffManagementController;
use App\Http\Controllers\admin\RankManagementController;
use App\Http\Controllers\admin\DashboardController;
use App\Http\Controllers\admin\SeasonManagementController;
use App\Http\Controllers\admin\AuditLogController;
use App\Http\Controllers\ProfileController;
/*
|--------------------------------------------------------------------------
| Admin API Routes
|--------------------------------------------------------------------------
|
| These routes are for admin-specific functionality and require admin role.
|
*/

Route::prefix('admin')->middleware(['auth:sanctum', 'audit'])->group(function () {
    
    // Admin dashboard routes
    Route::get('/dashboard/stats', [DashboardController::class, 'getStats']);

    Route::get('/profile', [ProfileController::class, 'show']);
    Route::post('/profile', [ProfileController::class, 'update']);

    // User management routes
    Route::get('/users/demographics', [UserManagementController::class, 'demographics']);
    Route::get('/users/ranks', [UserManagementController::class, 'getRanks']);
    Route::get('/users', [UserManagementController::class, 'index']);
    Route::post('/users', [UserManagementController::class, 'store']);
    Route::post('/users/import', [UserManagementController::class, 'import']);
    Route::get('/users/template', [UserManagementController::class, 'downloadTemplate']);
    Route::get('/users/{id}', [UserManagementController::class, 'show']);
    Route::put('/users/{id}', [UserManagementController::class, 'update']);
    Route::delete('/users/{id}', [UserManagementController::class, 'destroy']);
    Route::put('/users/{id}/activate', [UserManagementController::class, 'activate']);
    Route::put('/users/{id}/archive', [UserManagementController::class, 'archive']);

    // Staff management routes
    Route::get('/staff/demographics', [StaffManagementController::class, 'demographics']);
    Route::get('/staff/ranks', [StaffManagementController::class, 'getRanks']);
    Route::get('/staff', [StaffManagementController::class, 'index']);
    Route::post('/staff', [StaffManagementController::class, 'store']);
    Route::get('/staff/{id}', [StaffManagementController::class, 'show']);
    Route::put('/staff/{id}', [StaffManagementController::class, 'update']);
    Route::delete('/staff/{id}', [StaffManagementController::class, 'destroy']);
    Route::put('/staff/{id}/activate', [StaffManagementController::class, 'activate']);
    Route::put('/staff/{id}/archive', [StaffManagementController::class, 'archive']);
    
    // Problem management routes
    Route::get('/problems/demographics', [ProblemManagement::class, 'demographics']);
    Route::get('/problems', [ProblemManagement::class, 'index']);
    Route::post('/problems', [ProblemManagement::class, 'store']);
    Route::get('/problems/{id}', [ProblemManagement::class, 'show']);
    Route::put('/problems/{id}', [ProblemManagement::class, 'update']);
    Route::delete('/problems/{id}', [ProblemManagement::class, 'destroy']);
    Route::put('/problems/{id}/activate', [ProblemManagement::class, 'activate']);
    Route::put('/problems/{id}/archive', [ProblemManagement::class, 'archive']);
    
    // Rank management routes
    Route::get('/ranks/statistics', [RankManagementController::class, 'statistics']);
    Route::get('/ranks', [RankManagementController::class, 'index']);
    Route::post('/ranks', [RankManagementController::class, 'store']);
    Route::post('/ranks/reorder', [RankManagementController::class, 'reorder']);
    Route::get('/ranks/search', [RankManagementController::class, 'search']);
    Route::get('/ranks/order-range', [RankManagementController::class, 'byOrderRange']);
    Route::get('/ranks/highest', [RankManagementController::class, 'highest']);
    Route::get('/ranks/lowest', [RankManagementController::class, 'lowest']);
    Route::get('/ranks/export', [RankManagementController::class, 'export']);
    Route::get('/ranks/{id}', [RankManagementController::class, 'show']);
    Route::put('/ranks/{id}', [RankManagementController::class, 'update']);
    Route::post('/ranks/{id}', [RankManagementController::class, 'update']); // For FormData with _method=PUT
    Route::delete('/ranks/{id}', [RankManagementController::class, 'destroy']);

    // Season management routes
    Route::get('/seasons', [SeasonManagementController::class, 'index']);
    Route::post('/seasons', [SeasonManagementController::class, 'store']);
    Route::get('/seasons/{id}', [SeasonManagementController::class, 'show']);
    Route::put('/seasons/{id}', [SeasonManagementController::class, 'update']);
    Route::delete('/seasons/{id}', [SeasonManagementController::class, 'destroy']);

    // Audit logs
    Route::get('/audit-logs', [AuditLogController::class, 'index']);
}); 