<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\UserProfile;
use App\Models\User;
use App\Models\Leaderboard;
use App\Models\Season;

class TopBarController extends Controller
{
    /**
     * Return user profile summary for topbar.
     */
    public function profile()
    {
        $user = auth()->user();
        
        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'User not authenticated',
            ], 401);
        }

        // Prefer using relations available on the User model
        /** @var User $user */
        $profile = $user->profile()->with('user:id,role')->first();
        
        if (!$profile) {
            return response()->json([
                'status' => 'error',
                'message' => 'Profile not found',
            ], 404);
        }
        
        return response()->json([
            'status' => 'success',
            'data' => [
                'id' => $profile->id,
                'user_id' => $profile->user_id,
                'username' => $profile->username ?? '',
                'first_name' => $profile->first_name ?? '',
                'last_name' => $profile->last_name ?? '',
                'avatar' => $profile->avatar,
                'avatar_url' => $profile->avatar_url,
                'display_name' => $profile->display_name,
                'role' => optional($profile->user)->role,
            ],
        ]);
    }

    /**
     * Return rank info for topbar.
     */
    public function rank()
    {
        $user = auth()->user();

        $latestSeason = Season::orderByDesc('id')->first();
        $scope = Leaderboard::with('rank');
        $scope = $latestSeason ? $scope->bySeason($latestSeason->id) : $scope->global();

        $entry = (clone $scope)->byUser($user->id)->first();

        if (!$entry) {
            return response()->json([
                'status' => 'success',
                'rank_title' => 'Unranked',
                'rating' => 0,
                'minimum_rating' => 0,
                'maximum_rating' => 0,
                'rank_icon' => null,
                'rank_color' => '#6b7280',
            ]);
        }

        return response()->json([
            'status' => 'success',
            'rank_title' => $entry->rank?->title ?? 'Unranked',
            'rating' => (int) $entry->rating,
            'minimum_rating' => 0,
            'maximum_rating' => 100,
            'rank_icon' => $entry->rank?->icon,
            'rank_color' => $entry->rank?->color_with_fallback ?? '#6b7280',
        ]);
    }
}
