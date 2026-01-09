<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\File; // Added for file operations
use Illuminate\Support\Facades\DB;   // Added for transaction safety
use App\Models\UserProfile;

class ProfileController extends Controller
{
    /**
     * Get the authenticated user's profile.
     */
    public function show()
    {
        $user = Auth::user();
        
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthenticated'], 401);
        }

        // Load the profile relationship
        $user->load('profile');

        return response()->json([
            'status' => 'success',
            'data' => $user
        ]);
    }

    /**
     * Update the authenticated user's profile.
     */
    public function update(Request $request)
    {
        $user = Auth::user();
        
        $request->validate([
            'first_name' => 'required|string|max:255',
            'last_name' => 'required|string|max:255',
            'username' => 'required|string|max:255|unique:user_profiles,username,' . $user->profile->id,
            'gender' => 'required|in:male,female',
            'email' => 'required|email|unique:users,email,' . $user->id,
            'password' => 'nullable|string|min:8|confirmed',
            'avatar' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:2048',
        ]);

        $passwordChanged = false;

        DB::transaction(function () use ($user, $request, &$passwordChanged) {
            $user->email = $request->email;
            
            if ($request->filled('password')) {
                $user->password = Hash::make($request->password);
                $passwordChanged = true;
            }
            $user->save();

            if ($request->hasFile('avatar')) {
                if ($user->profile->avatar && !preg_match("/^https?:\/\//i", $user->profile->avatar)) {
                    Storage::disk('public')->delete($user->profile->avatar);
                    
                    $oldPublicPath = public_path('storage/' . $user->profile->avatar);
                    if (File::exists($oldPublicPath)) {
                        File::delete($oldPublicPath);
                    }
                }

                $avatarPath = $request->file('avatar')->store('avatars', 'public');

                try {
                    $dest = public_path('storage/' . $avatarPath);
                    File::ensureDirectoryExists(dirname($dest));
                    File::copy(Storage::disk('public')->path($avatarPath), $dest);
                } catch (\Exception $e) {
                    \Log::error('Avatar update copy failed: ' . $e->getMessage());
                }
                $user->profile->avatar = $avatarPath;
            }

            $user->profile->update([
                'first_name' => $request->first_name,
                'last_name' => $request->last_name,
                'username' => $request->username,
                'gender' => $request->gender,
                'avatar' => $request->hasFile('avatar') ? $user->profile->avatar : $user->profile->avatar
            ]);
        });

        if ($passwordChanged) {
            return response()->json([
                'status' => 'success',
                'message' => 'Profile updated. Password changed, please login again.',
                'action' => 'logout', 
                'data' => null
            ]);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Profile updated successfully',
            'data' => $user->load('profile')
        ]);
    }
}