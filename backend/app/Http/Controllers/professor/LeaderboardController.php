<?php

namespace App\Http\Controllers\professor;

use App\Http\Controllers\Controller;
use App\Models\Leaderboard;
use App\Models\UserDashboardStat;
use App\Models\UserProfile;
use App\Models\UserProblemProgress;
use App\Models\Rank;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class LeaderboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $page = $request->get('page', 1);
            $perPage = $request->get('per_page', 10);
            $rankFilter = $request->get('rank', 'overall');
            $languageFilter = $request->get('language', '');
            $searchQuery = $request->get('search', '');

            $leaderboardQuery = Leaderboard::with(['user.profile'])
                ->whereHas('user', function ($query) {
                    $query->where('role', 'student');
                })
                ->orderBy('rank_order', 'desc')
                ->orderBy('points', 'desc')
                ->orderBy('rating', 'desc');

            if ($rankFilter !== 'overall') {
                $rank = Rank::select('order')->where('title', $rankFilter)->first();
                if ($rank) {
                    $leaderboardQuery->where('rank_order', $rank->order);
                }
            }

            if (!empty($searchQuery)) {
                $leaderboardQuery->whereHas('user', function ($query) use ($searchQuery) {
                    $query->where('email', 'like', "%{$searchQuery}%")
                          ->orWhereHas('profile', function ($profileQuery) use ($searchQuery) {
                            $profileQuery->where('username', 'like', "%{$searchQuery}%");
                          });
                });
            }

            if (!empty($languageFilter)) {
                $leaderboardQuery->whereHas('user', function ($query) use ($languageFilter) {
                    $query->where(function ($subQuery) use ($languageFilter) {
                        $subQuery->whereHas('progressiveSubmissions', function ($progQuery) use ($languageFilter) {
                            $progQuery->where('language_id', $languageFilter);
                        })->orWhereHas('competitionSubmissions', function ($compQuery) use ($languageFilter) {
                            $compQuery->where('language_id', $languageFilter);
                        })->orWhereHas('rankedSubmissions', function ($rankQuery) use ($languageFilter) {
                            $rankQuery->where('language_id', $languageFilter);
                        });
                    });
                });
            }

            $total = $leaderboardQuery->count();
            $totalPages = ceil($total / $perPage);

            $leaderboardEntries = $leaderboardQuery
                ->skip(($page - 1) * $perPage)
                ->take($perPage)
                ->get();

            $userIds = $leaderboardEntries->pluck('user_id');
            $userStats = UserDashboardStat::whereIn('user_id', $userIds)
                ->get()
                ->keyBy('user_id');

            $rankOrders = $leaderboardEntries->pluck('rank_order')->unique();
            $ranks = Rank::whereIn('order', $rankOrders)
                ->get()
                ->keyBy('order');

            $leaderboard = $leaderboardEntries->map(function ($entry, $index) use ($userStats, $ranks, $page, $perPage) {
                $userStat = $userStats->get($entry->user_id);
                $position = (($page - 1) * $perPage) + $index + 1;
                $rank = $ranks->get($entry->rank_order);
                
                $rankedMatches = $userStat?->ranked_matches ?? 0;
                $rankedWins = $userStat?->ranked_wins ?? 0;
                $winRate = $rankedMatches > 0 ? round(($rankedWins / $rankedMatches) * 100, 2) : 0;

                return [
                    'user_id' => $entry->user_id,
                    'position' => $position,
                    'username' => $entry->user->profile?->username ?? $entry->user->email ?? 'Unknown User',
                    'rating' => $entry->rating,
                    'points' => $entry->points,
                    'win_rate' => $winRate,
                    'matches_played' => $rankedMatches,
                    'avatar' => $entry->user->profile?->avatar ?? null,
                    'rank_title' => $rank ? $rank->title : 'Unranked',
                    'rank_color' => $rank ? $rank->color : '#6366f1',
                ];
            });

            $availableRanks = Rank::select('title', 'color', 'order')
                ->orderBy('order', 'asc')
                ->get()
                ->map(function ($rank) {
                    return [
                        'title' => $rank->title,
                        'color' => $rank->color,
                        'order' => $rank->order,
                    ];
                });

            $availableLanguages = [
                ['id' => 71, 'name' => 'Python (3.8.1)'],
                ['id' => 62, 'name' => 'Java (OpenJDK 13)'],
                ['id' => 52, 'name' => 'C (GCC 9.2.0)']
            ];

            return response()->json([
                'success' => true,
                'leaderboard' => $leaderboard,
                'available_ranks' => $availableRanks,
                'available_languages' => $availableLanguages,
                'current_filter' => $rankFilter,
                'pagination' => [
                    'current_page' => (int) $page,
                    'total_pages' => (int) $totalPages,
                    'total' => (int) $total,
                    'per_page' => (int) $perPage,
                    'has_more_pages' => $page < $totalPages,
                ],
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch leaderboard data',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function getUserDetails($userId): JsonResponse
    {
        try {
            $userProfile = UserProfile::where('user_id', $userId)->first();
            if (!$userProfile) {
                return response()->json([
                    'success' => false,
                    'message' => 'User profile not found',
                ], 404);
            }

            $userStats = UserDashboardStat::where('user_id', $userId)->first();
            if (!$userStats) {
                return response()->json([
                    'success' => false,
                    'message' => 'User statistics not found',
                ], 404);
            }

            $leaderboardEntry = Leaderboard::global()->where('user_id', $userId)->first();

            $problemProgress = UserProblemProgress::with(['problem'])
                ->where('user_id', $userId)
                ->get();

            $problemsByDifficulty = collect();
            if ($problemProgress->isNotEmpty()) {
                $problemsByDifficulty = $problemProgress->where('status', 'solved')
                    ->filter(fn($progress) => $progress->problem !== null)
                    ->groupBy(fn($progress) => $progress->problem->difficulty ?? 'unknown')
                    ->map(fn($group) => $group->count());
            }

            $recentProblems = collect();
            if ($problemProgress->isNotEmpty()) {
                $recentProblems = $problemProgress->where('status', 'solved')
                    ->filter(fn($progress) => $progress->problem !== null)
                    ->sortByDesc('updated_at')
                    ->take(10)
                    ->map(function ($progress) {
                        return [
                            'problem_id' => $progress->problem_id,
                            'title' => $progress->problem->title ?? 'Unknown Problem',
                            'difficulty' => $progress->problem->difficulty ?? 'unknown',
                            'solved_at' => $progress->updated_at ? $progress->updated_at->format('Y-m-d H:i:s') : 'Unknown',
                        ];
                    });
            }

            $totalProblemsSolved = $userStats->problems_solved ?? 0;
            $problemsThisWeek = $userStats->solved_this_week ?? 0;
            $overallWinRate = $userStats->overall_win_rate ?? 0;
            $performanceLevel = $userStats->performance_level_display ?? 'Unknown';

            $rankInfo = null;
            $rankModel = null;
            if ($leaderboardEntry && $leaderboardEntry->rank_order) {
                $rankModel = Rank::where('order', $leaderboardEntry->rank_order)->first();
            }
            
            if (!$rankModel) {
                $rankModel = Rank::orderBy('order', 'asc')->first();
            }
            
            if ($rankModel) {
                $rankInfo = [
                    'title' => $rankModel->title ?? 'Unknown',
                    'color' => $rankModel->color ?? '#6366f1',
                    'order' => $rankModel->order ?? 0,
                ];
            }

            $position = 1;
            if ($leaderboardEntry) {
                $position = Leaderboard::where('rank_order', '>', $leaderboardEntry->rank_order ?? 0)
                    ->orWhere(function ($query) use ($leaderboardEntry) {
                        $query->where('rank_order', $leaderboardEntry->rank_order)
                              ->where('points', '>', $leaderboardEntry->points);
                    })
                    ->orWhere(function ($query) use ($leaderboardEntry) {
                        $query->where('rank_order', $leaderboardEntry->rank_order)
                              ->where('points', $leaderboardEntry->points)
                              ->where('rating', '>', $leaderboardEntry->rating);
                    })
                    ->count() + 1;
            }

            $userDetails = [
                'user_id' => $userId,
                'profile' => [
                    'first_name' => $userProfile->first_name ?? '',
                    'last_name' => $userProfile->last_name ?? '',
                    'username' => $userProfile->username ?? 'Unknown',
                    'full_name' => $userProfile->full_name ?? 'Unknown User',
                    'display_name' => $userProfile->display_name ?? 'Unknown User',
                    'gender' => $userProfile->gender ?? '',
                    'bio' => $userProfile->bio ?? '',
                    'university' => $userProfile->university ?? '',
                    'avatar' => $userProfile->avatar ?? null,
                    'avatar_url' => $userProfile->avatar_url ?? '',
                    'initials' => $userProfile->initials ?? 'U',
                ],
                'leaderboard' => [
                    'position' => $position,
                    'rating' => $leaderboardEntry->rating ?? 0,
                    'points' => $leaderboardEntry->points ?? 0,
                    'rank' => $rankInfo,
                ],
                'statistics' => [
                    'problems_solved' => $totalProblemsSolved,
                    'solved_this_week' => $problemsThisWeek,
                    'win_rate' => $userStats->win_rate ?? 0,
                    'win_rate_change' => $userStats->win_rate_change ?? 0,
                    'overall_win_rate' => $overallWinRate,
                    'performance_level' => $performanceLevel,
                    'ranked_stats' => [
                        'wins' => $userStats->ranked_wins ?? 0,
                        'losses' => $userStats->ranked_losses ?? 0,
                        'draws' => $userStats->ranked_draws ?? 0,
                        'matches' => $userStats->ranked_matches ?? 0,
                        'win_rate' => ($userStats->ranked_matches ?? 0) > 0 ? 
                            round((($userStats->ranked_wins ?? 0) / ($userStats->ranked_matches ?? 1)) * 100, 2) : 0,
                    ],
                    'battle_royale_stats' => [
                        'firsts' => $userStats->br_firsts ?? 0,
                        'seconds' => $userStats->br_seconds ?? 0,
                        'thirds' => $userStats->br_thirds ?? 0,
                        'matches' => $userStats->br_matches ?? 0,
                        'win_rate' => ($userStats->br_matches ?? 0) > 0 ? 
                            round((($userStats->br_firsts ?? 0) / ($userStats->br_matches ?? 1)) * 100, 2) : 0,
                    ],
                ],
                'problem_progress' => [
                    'total_solved' => $totalProblemsSolved,
                    'solved_this_week' => $problemsThisWeek,
                    'by_difficulty' => $problemsByDifficulty,
                    'recent_problems' => $recentProblems,
                ],
            ];

            return response()->json([
                'success' => true,
                'user_details' => $userDetails,
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch user details',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}