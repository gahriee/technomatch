<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\auth\AuthController;
use App\Http\Controllers\auth\SignUpController;
use App\Http\Controllers\TopBarController;
/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

// Authenticated user route (returns current user data)
Route::middleware('auth:sanctum')->get('/user', [AuthController::class, 'me']);

// Public test API endpoint
Route::get('/hello', function () {
    return response()->json([
        'message' => 'Hello from Laravel API!',
        'status' => 'success'
    ]);
});

Route::post('/login', [AuthController::class, 'login']);
Route::post('/logout', [AuthController::class, 'logout']);
Route::middleware('auth:sanctum')->post('/logout', [AuthController::class, 'logout']);
Route::post('/signup/credentials', [SignUpController::class, 'credentials']);
Route::post('/signup/information', [SignUpController::class, 'information']);
Route::post('/signup/verify-email', [SignUpController::class, 'verifyEmail']);
Route::post('/signup/resend-verification', [SignUpController::class, 'resendVerification']);


Route::prefix('user-profiles')->middleware('auth:sanctum')->group(function () {
    Route::get('profile', [TopBarController::class, 'profile']);
});

// Include role-specific route files
require __DIR__.'/admin.php';
require __DIR__.'/student.php';
require __DIR__.'/professor.php'; 