<?php

namespace App\Http\Controllers\student;

use App\Http\Controllers\Controller;
use App\Models\Leaderboard;
use App\Models\UserDashboardStat;
use App\Models\Rank;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class LeaderboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $page = (int) $request->get('page', 1);
            $perPage = (int) $request->get('per_page', 10);
            $rankFilter = $request->get('rank', 'overall');
            $searchQuery = $request->get('search', '');
            $userId = auth()->id();

            $baseQuery = Leaderboard::with(['user.profile'])
                ->whereHas('user', fn($q) => $q->where('role', 'student'))
                ->when($rankFilter !== 'overall', fn($q) => $q->whereHas('rank', fn($sq) => $sq->where('title', 'like', "%{$rankFilter}%")))
                ->when(!empty($searchQuery), fn($q) => $q->whereHas('user.profile', fn($sq) => $sq->where('username', 'like', "%{$searchQuery}%")));

            $total = $baseQuery->count();
            $totalPages = ceil($total / $perPage);

            $entries = $baseQuery->orderBy('rank_order', 'desc')
                ->orderBy('points', 'desc')
                ->orderBy('rating', 'desc')
                ->skip(($page - 1) * $perPage)
                ->take($perPage)
                ->get();

            $userStats = UserDashboardStat::whereIn('user_id', $entries->pluck('user_id'))->get()->keyBy('user_id');
            $ranks = Rank::whereIn('order', $entries->pluck('rank_order')->unique())->get()->keyBy('order');

            $leaderboard = $entries->map(function ($entry, $index) use ($userStats, $ranks, $page, $perPage) {
                $stat = $userStats->get($entry->user_id);
                $rank = $ranks->get($entry->rank_order);
                
                return [
                    'user_id'        => $entry->user_id,
                    'position'       => (($page - 1) * $perPage) + $index + 1,
                    'username'       => $entry->user->profile?->username ?? $entry->user->email ?? 'Unknown User',
                    'rating'         => $entry->rating,
                    'points'         => $entry->points,
                    'win_rate'       => $stat ? round($stat->win_rate, 2) : 0,
                    'matches_played' => $stat->ranked_matches ?? 0,
                    'avatar'         => $entry->user->profile?->avatar,
                    'rank_title'     => $rank?->title ?? 'Unranked',
                    'rank_color'     => $rank?->color ?? '#6366f1',
                ];
            });

            $userRank = null;
            if ($userId) {
                $userEntry = Leaderboard::with(['user.profile'])
                    ->where('user_id', $userId)
                    ->whereHas('user', fn($q) => $q->where('role', 'student'))
                    ->when($rankFilter !== 'overall', fn($q) => $q->whereHas('rank', fn($sq) => $sq->where('title', 'like', "%{$rankFilter}%")))
                    ->when(!empty($searchQuery), fn($q) => $q->whereHas('user.profile', fn($sq) => $sq->where('username', 'like', "%{$searchQuery}%")))
                    ->first();

                if ($userEntry) {
                    $userRank = $this->formatUserRank($userEntry, $userId, $rankFilter, $searchQuery);
                }
            }

            return response()->json([
                'success'         => true,
                'leaderboard'     => $leaderboard,
                'user_rank'       => $userRank,
                'available_ranks' => Rank::select('title', 'color', 'order')->orderBy('order')->get(),
                'current_filter'  => $rankFilter,
                'pagination'      => [
                    'current_page'   => $page,
                    'total_pages'    => (int) $totalPages,
                    'total'          => (int) $total,
                    'per_page'       => $perPage,
                    'has_more_pages' => $page < $totalPages,
                ],
            ]);

        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => 'Failed to fetch leaderboard data', 'error' => $e->getMessage()], 500);
        }
    }

    public function myRank(): JsonResponse
    {
        try {
            $userId = auth()->id();
            if (!$userId) return response()->json(['success' => false, 'message' => 'User not authenticated'], 401);

            $userEntry = Leaderboard::with(['user.profile'])->where('user_id', $userId)->first();
            if (!$userEntry) return response()->json(['success' => false, 'message' => 'User not found in leaderboard'], 404);

            return response()->json([
                'success'   => true,
                'user_rank' => $this->formatUserRank($userEntry, $userId)
            ]);
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => 'Failed to fetch user rank', 'error' => $e->getMessage()], 500);
        }
    }

    public function getRanks(): JsonResponse
    {
        try {
            return response()->json([
                'success' => true,
                'ranks'   => Rank::select('title', 'color', 'order')->orderBy('order')->get()
            ]);
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => 'Failed to fetch ranks', 'error' => $e->getMessage()], 500);
        }
    }

    private function formatUserRank($entry, $userId, $rankFilter = 'overall', $searchQuery = ''): array
    {
        $stat = UserDashboardStat::where('user_id', $userId)->first();
        $rankData = Rank::where('order', $entry->rank_order)->first();

        $positionQuery = Leaderboard::whereHas('user', fn($q) => $q->where('role', 'student'))
            ->when($rankFilter !== 'overall', fn($q) => $q->whereHas('rank', fn($sq) => $sq->where('title', 'like', "%{$rankFilter}%")))
            ->when(!empty($searchQuery), fn($q) => $q->whereHas('user.profile', fn($sq) => $sq->where('username', 'like', "%{$searchQuery}%")));

        $higherRank = clone $positionQuery;
        $sameRankHigherPoints = clone $positionQuery;
        $sameRankSamePointsHigherRating = clone $positionQuery;

        $count = $higherRank->where('rank_order', '>', $entry->rank_order)->count();
        $count += $sameRankHigherPoints->where('rank_order', $entry->rank_order)->where('points', '>', $entry->points)->count();
        $count += $sameRankSamePointsHigherRating->where('rank_order', $entry->rank_order)->where('points', $entry->points)->where('rating', '>', $entry->rating)->count();

        return [
            'user_id'        => $entry->user_id,
            'position'       => $count + 1,
            'username'       => $entry->user->profile?->username ?? $entry->user->email ?? 'Unknown User',
            'rating'         => $entry->rating,
            'points'         => $entry->points,
            'win_rate'       => $stat ? round($stat->win_rate, 2) : 0,
            'matches_played' => $stat->ranked_matches ?? 0,
            'avatar'         => $entry->user->profile?->avatar,
            'rank_title'     => $rankData?->title ?? 'Unranked',
            'rank_color'     => $rankData?->color ?? '#6366f1',
        ];
    }
}