<?php

namespace App\Http\Controllers\student;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Validator;
use App\Models\UserProfile;
use App\Models\User;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\Hash;         // <-- This one is needed for checking/making passwords

// We no longer need 'use Illuminate\Validation\Rules\Password;'

class StudentProfileController extends Controller
{
	public function updateUsername(Request $request)
	{
		$authUser = $request->user();

		$data = $request->only(['username']);
		$validator = Validator::make($data, [
			'username' => [
				'required',
				'string',
				'min:3',
				'max:30',
				'regex:/^[A-Za-z0-9_]+$/',
				Rule::unique('user_profiles', 'username')
					->ignore($authUser->id, 'user_id')
					->where(function ($query) {
						$query->whereNull('deleted_at');
					}),
			],
		], [
			'username.regex' => 'Username may only contain letters, numbers, and underscores.',
		]);

		if ($validator->fails()) {
			return response()->json([
				'status' => 'error',
				'message' => 'Validation failed.',
				'errors' => $validator->errors()->toArray(),
			], 422);
		}

		/** @var User $authUser */
		$profile = $authUser->profile()->firstOrCreate(['user_id' => $authUser->id]);
		$profile->username = $data['username'];
		$profile->save();

		Log::info('StudentProfileController@updateUsername: username updated', ['user_id' => $authUser->id]);

		return response()->json(['status' => 'success']);
	}

	public function updateAvatar(Request $request, $id)
	{
		$authUser = $request->user();
		if (!$authUser || (int)$authUser->id !== (int)$id) {
			return response()->json(['message' => 'Unauthorized'], 403);
		}

		$data = $request->only(['avatar']);
		$validator = Validator::make($data, [
			'avatar' => ['required','string','url','max:2048'],
		]);

		if ($validator->fails()) {
			return response()->json([
				'status' => 'error',
				'message' => 'Validation failed.',
				'errors' => $validator->errors()->toArray(),
			], 422);
		}

		/** @var User $authUser */
		$profile = $authUser->profile()->firstOrCreate(['user_id' => $authUser->id]);
		$profile->avatar = $data['avatar'];
		$profile->save();

		Log::info('StudentProfileController@updateAvatar: avatar updated', ['user_id' => $authUser->id]);

		return response()->json(['status' => 'success']);
	}

	public function checkUsername(Request $request)
	{
		$authUser = $request->user();
		$username = $request->input('username');

		$validator = Validator::make(['username' => $username], [
			'username' => [
				'required',
				'string',
				'min:3',
				'max:30',
				'regex:/^[A-Za-z0-9_]+$/',
				Rule::unique('user_profiles', 'username')
					->ignore($authUser->id, 'user_id')
					->where(function ($query) {
						$query->whereNull('deleted_at');
					}),
			],
		], [
			'username.required' => 'Username is required.',
			'username.string' => 'Username must be a string.',
			'username.min' => 'Username must be at least 3 characters long.',
			'username.max' => 'Username must not exceed 30 characters.',
			'username.regex' => 'Username may only contain letters, numbers, and underscores.',
			'username.unique' => 'The username is taken.',
		]);

		if ($validator->fails()) {
			return response()->json([
				'status' => 'error',
				'message' => 'Validation failed.',
				'errors' => $validator->errors()->toArray(),
			], 422);
		}

		return response()->json(['status' => 'success', 'message' => 'Username is available']);
	}

	public function completeProfile(Request $request)
	{
		$authUser = $request->user();

        // Updated to include avatar
		$data = $request->only(['username', 'gender', 'bio', 'university', 'avatar']);
		$validator = Validator::make($data, [
			'username' => [
				'required',
				'string',
				'min:3',
				'max:30',
				'regex:/^[A-Za-z0-9_]+$/',
				Rule::unique('user_profiles', 'username')
					->ignore($authUser->id, 'user_id')
					->where(function ($query) {
						$query->whereNull('deleted_at');
					}),
			],
			'gender' => 'required|in:male,female',
			'bio' => 'nullable|string|max:500',
			'university' => 'required|string|in:valenzuela,quezon,antipolo,pampanga,nueva_ecija,laguna',
            'avatar' => 'required|string|url|max:2048', // Added avatar validation
		], [
			'username.regex' => 'Username may only contain letters, numbers, and underscores.',
			'username.unique' => 'The username is taken.',
			'username.min' => 'Username must be at least 3 characters long.',
			'username.max' => 'Username must not exceed 30 characters.',
			'username.required' => 'Username is required.',
			'gender.required' => 'Gender selection is required.',
			'gender.in' => 'Please select a valid gender option.',
			'university.required' => 'Campus selection is required.',
			'university.in' => 'Please select a valid campus.',
            'avatar.required' => 'Avatar selection is required.',
            'avatar.url' => 'Please select a valid avatar.',
		]);

		if ($validator->fails()) {
			return response()->json([
				'status' => 'error',
				'message' => 'Validation failed.',
				'errors' => $validator->errors()->toArray(),
			], 422);
		}

		/** @var User $authUser */
		$profile = $authUser->profile()->firstOrCreate(['user_id' => $authUser->id]);
		$profile->username = $data['username'];
		$profile->gender = $data['gender'];
		$profile->bio = $data['bio'];
		$profile->university = $data['university'];
        $profile->avatar = $data['avatar']; // Added avatar saving
		$profile->save();

		Log::info('StudentProfileController@completeProfile: profile completed/updated', ['user_id' => $authUser->id]);

		return response()->json(['status' => 'success', 'message' => 'Profile updated successfully']);
	}

    /**
     * Update the authenticated user's password.
     */
    public function updatePassword(Request $request)
    {
        /** @var User $authUser */
        $authUser = $request->user(); // Using the User model here

        $data = $request->only(['current_password', 'new_password', 'new_password_confirmation']);

        // --- START: MODIFIED VALIDATION ---
        // Using simple string rules instead of the Password rule object
        $validator = Validator::make($data, [
            'current_password' => 'required|string',
            'new_password' => [
                'required',
                'string',
                'min:8',      // Simple rule: minimum 8 characters
                'confirmed'   // Checks 'new_password_confirmation'
            ],
        ], [
            'new_password.confirmed' => 'The new password confirmation does not match.',
            'new_password.min' => 'The new password must be at least 8 characters.',
        ]);
        // --- END: MODIFIED VALIDATION ---

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed.',
                'errors' => $validator->errors()->toArray(),
            ], 422);
        }

        // Check if the current password is correct using the User model's password
        if (!Hash::check($data['current_password'], $authUser->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed.',
                'errors' => [
                    'current_password' => 'Your current password does not match our records.'
                ],
            ], 422);
        }

        // Update the password on the User model
        $authUser->password = Hash::make($data['new_password']);
        $authUser->save();

        Log::info('StudentProfileController@updatePassword: password updated', ['user_id' => $authUser->id]);

        return response()->json(['status' => 'success', 'message' => 'Password updated successfully']);
    }
}