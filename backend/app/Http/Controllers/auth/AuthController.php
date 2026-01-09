<?php

namespace App\Http\Controllers\auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\User;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        if (!Auth::attempt($request->only('email', 'password'))) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid credentials'
            ], 401);
        }

        $user = Auth::user();

        if ($user->status !== 'active') {
            return response()->json([
                'status' => 'error',
                'message' => 'Your account is not active. Please contact the admin.'
            ], 403);
        }

        if (!$user->hasCompletedRegistration()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Complete your registration before logging in.',
                'data' => [
                    'signup_email' => $user->email,
                    'registration_status' => $user->registration_status,
                ]
            ], 403);
        }
            
        $token = $user->createToken('authToken')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Login successful',
            'data' => [
                'user_id' => $user->id,
                'token' => $token,
                'name' => $user->display_name,
                'role' => $user->role,
            ]
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        
        return response()->json([
            'status' => 'success',
            'message' => 'Logged out successfully'
        ]);
    }

    public function me(Request $request)
    {
        $user = Auth::user()->load('profile');
        
        return response()->json([
            'status' => 'success',
            'data' => [
                'id' => $user->id,
                'email' => $user->email,
                'role' => $user->role,
                'profile' => [
                    'username' => $user->profile->username ?? null,
                ],
            ],
        ]);
    }
}