<?php

namespace App\Http\Controllers\auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\UserProfile;
use App\Models\VerificationCode;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Mail;
use App\Mail\VerificationCodeMail;
use Illuminate\Support\Facades\Storage;

class SignUpController extends Controller
{
    /**
     * Handle the first step of registration: saving credentials
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function credentials(Request $request)
    {
        $request->validate([
            'email' => 'required|email|unique:users,email',
            'password' => [
                'required',
                'min:8',
                'regex:/[A-Z]/',
                'regex:/[a-z]/',
                'regex:/[0-9]/',
                'regex:/[!@#$%^&*(),_.?":{}|<>]/',
            ],
            'terms_accepted' => 'required|boolean|accepted',
        ], [
            'password.min' => 'Password must be at least 8 characters.',
            'password.regex' => 'Password must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character.',
            'terms_accepted.required' => 'You must accept the Terms and Conditions to proceed.',
            'terms_accepted.accepted' => 'You must accept the Terms and Conditions to proceed.',
        ]);

        User::create([
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'registration_status' => 'information',
            'role' => 'student', // Changed from 'player' to 'student' to match model options
            'status' => 'activated' // Changed from 'active' to 'activated' to match model options
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Credentials saved successfully'
        ]);
    }

    /**
     * Handle the second step of registration: saving user information
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function information(Request $request)
    {
        $request->validate([
            'email' => 'required|email|exists:users,email',
            'role' => 'required|in:' . implode(',', User::getRoleOptions()),
            'gender' => 'required|in:' . implode(',', UserProfile::getGenderOptions()),
            'firstname' => 'required|string|max:255',
            'lastname' => 'required|string|max:255',
            'university' => 'nullable|string|max:255',
        ]);

        $user = User::where('email', $request->email)->first();
        if ($user->registration_status !== 'information') {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid signup step'
            ], 400);
        }

        $code = str_pad(rand(0, 999999), 6, '0', STR_PAD_LEFT);
        
        $user->update([
            'role' => $request->role,
            'registration_status' => 'verification',
        ]);

        // Create verification code in the database
        VerificationCode::create([
            'user_id' => $user->id,
            'code' => $code,
            'type' => 'email_verification',
            'expires_at' => now()->addMinutes(15),
            'used' => false
        ]);

        UserProfile::create([
            'user_id' => $user->id,
            'first_name' => ucwords(strtolower($request->firstname)),
            'last_name' => ucwords(strtolower($request->lastname)),
            'gender' => $request->gender,
            'university' => $request->university ? strtoupper($request->university) : null,
            'username' => Str::slug($request->firstname . '-' . $request->lastname . '-' . Str::random(5)),
            'avatar' => '',
            'bio' => '',
            'rating' => 0,
            'rank_id' => 1, // Default rank
        ]);

        Mail::to($user->email)->send(new VerificationCodeMail($code));

        return response()->json([
            'status' => 'success',
            'message' => 'Information saved. Check your email for the verification code.'
        ]);
    }

    /**
     * Handle the final step of registration: email verification
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function verifyEmail(Request $request)
    {
        $request->validate([
            'email' => 'required|email|exists:users,email',
            'code' => 'required|string|size:6',
        ]);

        $user = User::where('email', $request->email)->first();
        if ($user->registration_status !== 'verification') {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid signup step'
            ], 400);
        }

        // Find the latest verification code for this user
        $verificationCode = VerificationCode::where('user_id', $user->id)
            ->where('code', $request->code)
            ->where('type', 'email_verification')
            ->where('used', false)
            ->where('expires_at', '>', now())
            ->latest()
            ->first();

        if (!$verificationCode) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid or expired verification code'
            ], 400);
        }

        // Mark the verification code as used
        $verificationCode->markAsUsed();

        // Generate avatar for the user
        $avatarPath = $this->generateAvatar($user);
        
        // Update user profile with avatar if it exists
        if ($user->profile) {
            $user->profile->update([
                'avatar' => $avatarPath
            ]);
        }

        $user->completeRegistration();
        $user->update([
            'email_verified_at' => now(),
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Email verified. Please log in.',
            'data' => [
                'avatar_path' => $avatarPath ? url($avatarPath) : null,
                'user_info' => [
                    'id' => $user->id,
                    'email' => $user->email,
                    'role' => $user->role,
                    'status' => $user->status,
                    'registration_status' => $user->registration_status,
                    'profile' => $user->profile ? [
                        'full_name' => $user->profile->full_name,
                        'display_name' => $user->profile->display_name,
                        'initials' => $user->profile->initials,
                        'username' => $user->profile->username,
                        'avatar_url' => $user->profile->avatar_url,
                        'has_avatar' => $user->profile->hasAvatar(),
                        'rating' => $user->profile->rating,
                        'rating_level' => $user->profile->rating_level,
                        'rating_level_display' => $user->profile->rating_level_display,
                    ] : null,
                ]
            ]
        ]);
    }

    /**
     * Generate a Google-like avatar for the user
     * 
     * @param User $user
     * @return string|null
     */
    protected function generateAvatar(User $user)
    {
        // Make sure we have the profile data
        $profile = $user->profile;
        if (!$profile) {
            return null;
        }

        try {
            // Use the model's initials accessor
            $initials = $profile->initials;
            
            // Create a 200x200 image using GD library
            $image = imagecreate(200, 200);
            
            // Define colors matching CreateUser.jsx exactly
            $colors = [
                [211, 47, 47],   // #D32F2F - Red
                [25, 118, 210],  // #1976D2 - Blue  
                [56, 142, 60],   // #388E3C - Green
                [251, 192, 45],  // #FBC02D - Yellow
                [123, 31, 162],  // #7B1FA2 - Purple
            ];
            
            // Pick a random color
            $colorIndex = array_rand($colors);
            $bgColor = $colors[$colorIndex];
            
            // Set background color
            $backgroundColor = imagecolorallocate($image, $bgColor[0], $bgColor[1], $bgColor[2]);
            imagefill($image, 0, 0, $backgroundColor);
            
            // Set text color (white)
            $textColor = imagecolorallocate($image, 255, 255, 255);
            
            // Use built-in font size 5 (largest available) for better visibility
            // This approximates the 80px font size from CreateUser.jsx
            $fontSize = 5;
            $fontWidth = imagefontwidth($fontSize);
            $fontHeight = imagefontheight($fontSize);
            
            // Calculate text position to center it
            $textWidth = strlen($initials) * $fontWidth;
            $x = (200 - $textWidth) / 2;
            $y = (200 - $fontHeight) / 2;
            
            // Add text to image
            imagestring($image, $fontSize, $x, $y, $initials, $textColor);
            
            // Generate a unique filename
            $uniqueName = 'avatar_' . Str::uuid() . '.png';
            $avatarPath = 'avatars/' . $uniqueName;
            $fullPath = public_path($avatarPath);
            
            // Make sure the avatars directory exists in public
            $publicAvatarDir = public_path('avatars');
            if (!file_exists($publicAvatarDir)) {
                mkdir($publicAvatarDir, 0755, true);
            }
            
            // Save the image as PNG (matching CreateUser.jsx format)
            imagepng($image, $fullPath);
            imagedestroy($image);
            
            return $avatarPath;
            
        } catch (\Exception $e) {
            // If avatar generation fails, return null (no avatar)
            return null;
        }
    }

    /**
     * Resend verification code to the user
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function resendVerification(Request $request)
    {
        $request->validate(['email' => 'required|email|exists:users,email']);

        $user = User::where('email', $request->email)->first();
        if ($user->registration_status !== 'verification') {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid signup step'
            ], 400);
        }

        // Invalidate any existing verification codes
        VerificationCode::where('user_id', $user->id)
            ->where('type', 'email_verification')
            ->where('used', false)
            ->update(['used' => true]);

        // Create a new verification code
        $code = str_pad(rand(0, 999999), 6, '0', STR_PAD_LEFT);
        VerificationCode::create([
            'user_id' => $user->id,
            'code' => $code,
            'type' => 'email_verification',
            'expires_at' => now()->addMinutes(15),
            'used' => false
        ]);

        Mail::to($user->email)->send(new VerificationCodeMail($code));

        return response()->json([
            'status' => 'success',
            'message' => 'Verification code resent successfully'
        ]);
    }
}