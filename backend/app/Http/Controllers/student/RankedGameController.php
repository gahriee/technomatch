<?php

namespace App\Http\Controllers\student;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use App\Models\Lobby;
use App\Models\Problem;
use App\Models\RankedProblem;
use App\Models\RankedSubmission;
use App\Models\RankedHistory;
use App\Models\User;
use App\Models\UserDashboardStat;
use App\Models\Leaderboard;
use App\Models\Rank;

class RankedGameController extends Controller
{
    /**
     * Debug endpoint to check lobby status and ranked problems.
     */
    public function debug($lobbyId)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $lobby = Lobby::find($lobbyId);
        if (!$lobby) {
            return response()->json(['message' => 'Lobby not found'], 404);
        }

        $isUserInLobby = $lobby->hasUser($user->id);
        $rankedProblems = $lobby->rankedProblems()->with('problem')->get();
        $rankedHistories = $lobby->rankedHistories()->get();

        return response()->json([
            'debug' => [
                'lobby' => [
                    'id' => $lobby->id,
                    'status' => $lobby->status,
                    'player1_id' => $lobby->player1_id,
                    'player2_id' => $lobby->player2_id,
                    'player1_response' => $lobby->player1_response,
                    'player2_response' => $lobby->player2_response,
                    'start_time' => $lobby->start_time,
                    'end_time' => $lobby->end_time,
                    'created_at' => $lobby->created_at,
                ],
                'user' => [
                    'id' => $user->id,
                    'role' => $user->role ?? 'unknown',
                    'isInLobby' => $isUserInLobby,
                ],
                'rankedProblems' => $rankedProblems->map(function ($rp) {
                    return [
                        'id' => $rp->id,
                        'problem_id' => $rp->problem_id,
                        'difficulty' => $rp->difficulty,
                        'testcase_score' => $rp->testcase_score,
                        'problem_title' => $rp->problem->title ?? 'N/A',
                        'problem_status' => $rp->problem->status ?? 'N/A',
                    ];
                }),
                'rankedHistories' => $rankedHistories->map(function ($rh) {
                    return [
                        'id' => $rh->id,
                        'user_id' => $rh->user_id,
                        'total_score' => $rh->total_score,
                        'submission_count' => $rh->submission_count,
                        'finished_at' => $rh->finished_at,
                    ];
                }),
            ]
        ]);
    }
    /**
     * Get ranked lobby problems (3 problems) with visible test cases for the authenticated user.
     */
    public function show($lobbyId)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $lobby = Lobby::getLobbyForUser($lobbyId, $user->id);
        if (!$lobby) {
            return response()->json([
                'message' => 'Lobby not found',
                'debug' => [
                    'lobbyId' => $lobbyId,
                    'userId' => $user->id,
                    'userRole' => $user->role ?? 'unknown'
                ]
            ], 404);
        }

        if ($lobby->end_time && now()->greaterThan($lobby->end_time)) {
            DB::transaction(function () use ($lobby) {
                RankedHistory::where('lobby_id', $lobby->id)
                    ->whereNull('finished_at')
                    ->update(['finished_at' => now()]);
                
                $lobby->status = Lobby::STATUS_FINISHED;
                $lobby->save();
                
                $this->calculateMatchResults($lobby);
            });

            return response()->json([
                'message' => 'Lobby has expired',
            ], 410);
        }

        if ($lobby->status === Lobby::STATUS_FINISHED) {
            return response()->json([
                'message' => 'Lobby has finished',
            ], 410);
        }

        if ($lobby->status === Lobby::STATUS_READY && $lobby->rankedProblems()->count() === 0) {
            try { 
                $lobby->initializeRankedMatch(); 
            } catch (\Throwable $e) {
                Log::error('RankedGameController::show - Failed to initialize ranked match', [
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString()
                ]);
            }
        }

        $rankedProblemIds = RankedProblem::query()
            ->where('lobby_id', $lobby->id)
            ->pluck('problem_id')
            ->all();

        if (empty($rankedProblemIds)) {
            return response()->json([
                'message' => 'No ranked problems for this lobby',
                'debug' => [
                    'lobbyId' => $lobby->id,
                    'lobbyStatus' => $lobby->status,
                    'rankedProblemsCount' => $lobby->rankedProblems()->count()
                ]
            ], 404);
        }

        $problems = Problem::query()
            ->whereIn('id', $rankedProblemIds)
            ->where('status', 'active')
            ->with(['testCases' => function ($q) {
                $q->visible()->select(['id','problem_id','input','output','is_hidden']);
            }])
            ->get()
            ->map(function ($p) use ($lobby) {
                $rankedProblem = RankedProblem::where('lobby_id', $lobby->id)
                    ->where('problem_id', $p->id)
                    ->first();
                
                $p->constraints = is_array($p->constraints) ? implode("\n", $p->constraints) : ($p->constraints ?? '');
                $p->test_cases = $p->testCases->map(function ($tc) {
                    return [
                        'id' => $tc->id,
                        'input' => $tc->input,
                        'expected_output' => $tc->output,
                        'is_hidden' => (bool) $tc->is_hidden,
                    ];
                })->values();
                $p->testcase_score = $rankedProblem ? $rankedProblem->testcase_score : 0;
                unset($p->testCases);
                return $p;
            })
            ->values();

        $response = [
            'data' => [
                'lobby' => [
                    'id' => $lobby->id,
                    'status' => $lobby->status,
                    'start_time' => $lobby->start_time,
                    'end_time' => $lobby->end_time,
                ],
                'problems' => $problems,
            ]
        ];

        return response()->json($response);
    }

    /**
     * Get latest ranked submission for a problem within a lobby by the authenticated user.
     */
    public function latest($lobbyId, $problemId)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $lobby = Lobby::getLobbyForUser($lobbyId, $user->id);
        if (!$lobby) {
            return response()->json(['message' => 'Lobby not found'], 404);
        }

        $latest = RankedSubmission::query()
            ->where('user_id', $user->id)
            ->where('lobby_id', $lobby->id)
            ->where('problem_id', $problemId)
            ->latest()
            ->first();

        if (!$latest) {
            return response()->json([]);
        }

        return response()->json($latest);
    }

    /**
     * Store a ranked submission and update ranked history scoring.
     */
    public function store(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $validated = $request->validate([
            'lobby_id' => 'required|exists:lobbies,id',
            'problem_id' => 'required|exists:problems,id',
            'language_id' => 'required|integer',
            'source_code' => 'required|string',
            'status' => 'nullable|string',
            'stdout' => 'nullable|string',
            'stderr' => 'nullable|string',
            'execution_time' => 'nullable|numeric',
            'memory_used' => 'nullable|integer',
            'score' => 'nullable|integer|min:0',
            'test_case_results' => 'nullable|array',
        ]);

        $lobby = Lobby::getLobbyForUser($validated['lobby_id'], $user->id);
        if (!$lobby || $lobby->status !== Lobby::STATUS_READY) {
            return response()->json(['message' => 'Lobby not found or not active'], 400);
        }

        $rankedProblem = RankedProblem::query()
            ->where('lobby_id', $lobby->id)
            ->where('problem_id', $validated['problem_id'])
            ->first();
        if (!$rankedProblem) {
            return response()->json(['message' => 'Problem is not part of this lobby'], 422);
        }

        $result = DB::transaction(function () use ($validated, $user, $lobby, $rankedProblem) {
            $history = RankedHistory::query()
                ->where('lobby_id', $lobby->id)
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->first();

            if (!$history) {
                $history = RankedHistory::create([
                    'lobby_id' => $lobby->id,
                    'user_id' => $user->id,
                    'points_change' => 0,
                    'submission_count' => 0,
                    'total_score' => 0,
                    'per_problem_scores' => [],
                    'per_testcase_scores' => [],
                    'finished_at' => null,
                ]);
            }

            $submissionScore = 0;
            if (!empty($validated['test_case_results'])) {
                $passedTestCases = collect($validated['test_case_results'])
                    ->filter(fn($result) => $result === 'Accepted')
                    ->count();
                $submissionScore = $passedTestCases * $rankedProblem->testcase_score;
            }

            $submission = RankedSubmission::create([
                'user_id' => $user->id,
                'lobby_id' => $lobby->id,
                'problem_id' => $validated['problem_id'],
                'language_id' => $validated['language_id'],
                'ranked_history_id' => $history->id,
                'source_code' => $validated['source_code'],
                'status' => $validated['status'] ?? 'Saved',
                'stdout' => $validated['stdout'] ?? null,
                'stderr' => $validated['stderr'] ?? null,
                'execution_time' => $validated['execution_time'] ?? null,
                'memory_used' => $validated['memory_used'] ?? null,
                'score' => $submissionScore,
                'test_case_results' => $validated['test_case_results'] ?? null,
            ]);

            $history->submission_count = ($history->submission_count ?? 0) + 1;

            $perProblem = $history->per_problem_scores ?? [];
            $pid = (string) $validated['problem_id'];
            if (!isset($perProblem[$pid])) {
                $perProblem[$pid] = 0;
            }
            if (!is_null($submission->score)) {
                $perProblem[$pid] = max((int) $perProblem[$pid], (int) $submission->score);
            }
            $history->per_problem_scores = $perProblem;

            $perTc = $history->per_testcase_scores ?? [];
            
            $problem = Problem::find($validated['problem_id']);
            $testCaseCount = $problem ? $problem->testCases()->count() : 3;
            
            if (!isset($perTc[$pid]) || !is_array($perTc[$pid])) {
                $perTc[$pid] = [];
                for ($i = 1; $i <= $testCaseCount; $i++) {
                    $perTc[$pid][$i] = 0;
                }
            }
            
            $testCaseResults = $validated['test_case_results'] ?? [];
            $testcaseScore = $rankedProblem ? $rankedProblem->testcase_score : 0;
            
            foreach ($testCaseResults as $index => $result) {
                $testCaseIndex = $index + 1;
                if ($result === 'Accepted') {
                    $perTc[$pid][$testCaseIndex] = $testcaseScore;
                } else {
                    $perTc[$pid][$testCaseIndex] = 0;
                }
            }
            
            $history->per_testcase_scores = $perTc;

            $history->total_score = array_sum($perProblem);

            $history->save();

            return $submission;
        });

        return response()->json(['data' => $result], 201);
    }

    /**
     * Finish a ranked match and calculate final scores.
     */
    public function finish(Request $request, $lobbyId)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $altTabCount = $request->input('alt_tab_count', 0);
        $isAltTabLimit = $request->input('is_alt_tab_limit', false);

        $lobby = Lobby::getLobbyForUser($lobbyId, $user->id);
        if (!$lobby) {
            return response()->json(['message' => 'Lobby not found'], 404);
        }

        if ($lobby->status === Lobby::STATUS_FINISHED) {
            return response()->json(['message' => 'Lobby is already finished'], 400);
        }

        try {
            $matchEnded = false;
            
            DB::transaction(function () use ($lobby, $user, $altTabCount, $isAltTabLimit, &$matchEnded) {
                $history = RankedHistory::where('lobby_id', $lobby->id)
                    ->where('user_id', $user->id)
                    ->first();

                if ($history) {
                    $history->total_alt_attempts = $altTabCount;
                    $history->finished_at = now();
                    $history->save();
                }

                $finishedCount = RankedHistory::where('lobby_id', $lobby->id)
                    ->whereNotNull('finished_at')
                    ->count();

                if ($finishedCount >= 2) {
                    $lobby->status = Lobby::STATUS_FINISHED;
                    $lobby->save();
                    $matchEnded = true;
                    
                    $this->calculateMatchResults($lobby);
                }
            });

            $userHistory = RankedHistory::where('lobby_id', $lobby->id)
                ->where('user_id', $user->id)
                ->first();

            $totalScore = $userHistory ? $userHistory->total_score : 0;

            return response()->json([
                'message' => 'Match finished successfully',
                'data' => [
                    'total_score' => $totalScore,
                    'match_ended' => $matchEnded
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('RankedGameController::finish - Error finishing match', [
                'lobbyId' => $lobbyId,
                'userId' => $user->id,
                'error' => $e->getMessage()
            ]);

            return response()->json(['message' => 'Failed to finish match'], 500);
        }
    }

    /**
     * Track alt-tab attempts for a user in a ranked match
     */
    public function trackAltTab(Request $request, $lobbyId)
    {
        try {
            $user = $request->user();

            $lobby = Lobby::where('id', $lobbyId)
                ->where('status', Lobby::STATUS_READY)
                ->where(function ($query) use ($user) {
                    $query->where('player1_id', $user->id)
                          ->orWhere('player2_id', $user->id);
                })
                ->first();

            if (!$lobby) {
                return response()->json(['message' => 'Lobby not found or not active'], 404);
            }

            $rankedHistory = RankedHistory::where('lobby_id', $lobbyId)
                ->where('user_id', $user->id)
                ->first();

            if ($rankedHistory) {
                $rankedHistory->total_alt_attempts = ($rankedHistory->total_alt_attempts ?? 0) + 1;
                $rankedHistory->save();
            } else {
                $rankedHistory = RankedHistory::create([
                    'lobby_id' => $lobbyId,
                    'user_id' => $user->id,
                    'total_alt_attempts' => 1,
                ]);
            }

            return response()->json([
                'message' => 'Alt tab tracked successfully',
                'alt_tab_count' => $rankedHistory->total_alt_attempts
            ]);

        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to track alt tab'], 500);
        }
    }

    /**
     * Get current alt-tab count for a ranked match.
     */
    public function getAltTabCount(Request $request, $lobbyId)
    {
        try {
            $user = $request->user();

            $lobby = Lobby::where('id', $lobbyId)
                ->where(function ($query) use ($user) {
                    $query->where('player1_id', $user->id)
                          ->orWhere('player2_id', $user->id);
                })
                ->first();

            if (!$lobby) {
                return response()->json(['message' => 'Lobby not found or user not in lobby'], 404);
            }

            $history = RankedHistory::where('lobby_id', $lobbyId)
                ->where('user_id', $user->id)
                ->first();

            $altTabCount = $history ? ($history->total_alt_attempts ?? 0) : 0;

            return response()->json([
                'alt_tab_count' => $altTabCount
            ]);

        } catch (\Exception $e) {
            Log::error('RankedGameController::getAltTabCount - Error getting alt tab count', [
                'lobbyId' => $lobbyId,
                'userId' => $user->id ?? null,
                'error' => $e->getMessage()
            ]);

            return response()->json(['message' => 'Failed to get alt tab count'], 500);
        }
    }

    /**
     * Get lobby status with player information and scores
     */
    public function getLobbyStatus($lobbyId)
    {
        try {
            $user = Auth::user();
            if (!$user) {
                return response()->json(['message' => 'Unauthorized'], 401);
            }

            $lobby = Lobby::getLobbyForUser($lobbyId, $user->id);
            if (!$lobby) {
                return response()->json(['message' => 'Lobby not found'], 404);
            }

            $players = [];
            $playerIds = [$lobby->player1_id, $lobby->player2_id];
            
            foreach ($playerIds as $playerId) {
                $player = User::with('profile')->find($playerId);
                if ($player) {
                    $rankedHistory = RankedHistory::where('lobby_id', $lobbyId)
                        ->where('user_id', $playerId)
                        ->first();
                    
                    $leaderboardEntry = Leaderboard::where('user_id', $playerId)->orderByDesc('updated_at')->first();
                    $rank = $leaderboardEntry ? Rank::where('order', $leaderboardEntry->rank_order)->first() : null;
                    
                    $players[] = [
                        'user_id' => $player->id,
                        'username' => $player->profile?->username ?? $player->email,
                        'avatar' => $player->profile?->avatar,
                        'rank_title' => $rank ? $rank->title : 'Unranked',
                        'rank_color' => $rank ? $rank->color : '#666666',
                        'total_score' => $rankedHistory?->total_score ?? 0,
                        'per_problem_scores' => $rankedHistory?->per_problem_scores ?? [],
                        'per_testcase_scores' => $rankedHistory?->per_testcase_scores ?? [],
                        'points_change' => $rankedHistory?->points_change ?? 0,
                        'finished_at' => $rankedHistory?->finished_at,
                        'alt_tab_count' => $rankedHistory?->total_alt_attempts ?? 0,
                    ];
                }
            }

            return response()->json([
                'data' => [
                    'lobby_id' => $lobby->id,
                    'status' => $lobby->status,
                    'players' => $players,
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('RankedGameController::getLobbyStatus - Error getting lobby status', [
                'lobbyId' => $lobbyId,
                'userId' => $user->id ?? null,
                'error' => $e->getMessage()
            ]);

            return response()->json(['message' => 'Failed to get lobby status'], 500);
        }
    }

    /**
     * Finish all expired ranked matches (can be called by a scheduled job).
     */
    public function finishExpiredMatches()
    {
        try {
            $expiredLobbies = Lobby::where('status', Lobby::STATUS_READY)
                ->where('end_time', '<', now())
                ->get();

            $finishedCount = 0;

            foreach ($expiredLobbies as $lobby) {
                DB::transaction(function () use ($lobby, &$finishedCount) {
                    RankedHistory::where('lobby_id', $lobby->id)
                        ->whereNull('finished_at')
                        ->update(['finished_at' => now()]);
                    
                    $lobby->status = Lobby::STATUS_FINISHED;
                    $lobby->save();
                    
                    $this->calculateMatchResults($lobby);
                    $finishedCount++;
                });
            }

            return response()->json([
                'message' => "Finished {$finishedCount} expired matches"
            ]);

        } catch (\Exception $e) {
            Log::error('RankedGameController::finishExpiredMatches - Error finishing expired matches', [
                'error' => $e->getMessage()
            ]);

            return response()->json(['message' => 'Failed to finish expired matches'], 500);
        }
    }

    /**
     * Calculate match results and update user statistics and leaderboard ratings.
     */
    private function calculateMatchResults(Lobby $lobby)
    {
        try {
            $histories = RankedHistory::where('lobby_id', $lobby->id)
                ->with('user')
                ->get();

            if ($histories->count() !== 2) {
                return;
            }

            $player1 = $histories->first();
            $player2 = $histories->last();

            $winner = null;
            $loser = null;
            $isDraw = false;

            if ($player1->total_score == 0 && $player2->total_score == 0) {
                $isDraw = true;
            } elseif ($player1->total_score > $player2->total_score) {
                $winner = $player1;
                $loser = $player2;
            } elseif ($player2->total_score > $player1->total_score) {
                $winner = $player2;
                $loser = $player1;
            } elseif ($player1->total_score == $player2->total_score && $player1->total_score > 0) {
                if ($player1->finished_at < $player2->finished_at) {
                    $winner = $player1;
                    $loser = $player2;
                } else {
                    $winner = $player2;
                    $loser = $player1;
                }
            }

            $this->updateUserDashboardStats($player1, $winner === $player1, $isDraw);
            $this->updateUserDashboardStats($player2, $winner === $player2, $isDraw);

            if ($isDraw) {
                $player1->points_change = 0;
                $player1->save();
                $player2->points_change = 0;
                $player2->save();
            } else {
                $this->updateLeaderboardRatings($player1, $player2, $winner);
            }

        } catch (\Exception $e) {
            Log::error('RankedGameController::calculateMatchResults - Error calculating match results', [
                'lobbyId' => $lobby->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
        }
    }

    /**
     * Update user dashboard statistics.
     */
    private function updateUserDashboardStats(RankedHistory $history, bool $isWinner, bool $isDraw)
    {
        try {
            $user = $history->user;
            $dashboardStats = $user->dashboardStats;

            if (!$dashboardStats) {
                $dashboardStats = UserDashboardStat::create([
                    'user_id' => $user->id,
                    'problems_solved' => 0,
                    'solved_this_week' => 0,
                    'win_rate' => 0.0,
                    'win_rate_change' => 0.0,
                    'ranked_wins' => 0,
                    'ranked_losses' => 0,
                    'ranked_draws' => 0,
                    'ranked_matches' => 0,
                    'br_firsts' => 0,
                    'br_seconds' => 0,
                    'br_thirds' => 0,
                    'br_matches' => 0,
                ]);
            }

            $oldWinRate = $dashboardStats->win_rate;

            $dashboardStats->ranked_matches = $dashboardStats->ranked_matches + 1;
            
            if ($isDraw) {
                $dashboardStats->ranked_draws = ($dashboardStats->ranked_draws ?? 0) + 1;
            } else {
                if ($isWinner) {
                    $dashboardStats->ranked_wins = $dashboardStats->ranked_wins + 1;
                } else {
                    $dashboardStats->ranked_losses = $dashboardStats->ranked_losses + 1;
                }
            }

            $totalMatches = $dashboardStats->ranked_matches;
            $newWinRate = $totalMatches > 0 ? ($dashboardStats->ranked_wins / $totalMatches) * 100 : 0.0;
            $winRateChange = $newWinRate - $oldWinRate;

            $dashboardStats->win_rate = $newWinRate;
            $dashboardStats->win_rate_change = $winRateChange;
            $dashboardStats->save();

        } catch (\Exception $e) {
            Log::error('RankedGameController::updateUserDashboardStats - Error updating dashboard stats', [
                'userId' => $history->user_id,
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Update leaderboard ratings based on match results.
     */
    private function updateLeaderboardRatings(RankedHistory $player1, RankedHistory $player2, ?RankedHistory $winner)
    {
        try {
            $leaderboard1 = Leaderboard::where('user_id', $player1->user_id)->first();
            $leaderboard2 = Leaderboard::where('user_id', $player2->user_id)->first();

            if (!$leaderboard1) {
                $leaderboard1 = Leaderboard::create([
                    'user_id' => $player1->user_id,
                    'rating' => 1000,
                    'points' => 0,
                    'rank_order' => 1,
                ]);
            }

            if (!$leaderboard2) {
                $leaderboard2 = Leaderboard::create([
                    'user_id' => $player2->user_id,
                    'rating' => 1000,
                    'points' => 0,
                    'rank_order' => 1,
                ]);
            }

            $oldRating1 = $leaderboard1->rating;
            $oldRating2 = $leaderboard2->rating;
            $oldPoints1 = $leaderboard1->points;
            $oldPoints2 = $leaderboard2->points;
            $oldRankOrder1 = $leaderboard1->rank_order;
            $oldRankOrder2 = $leaderboard2->rank_order;

            $kFactor = 32;
            
            if ($winner) {
                if ($winner === $player1) {
                    $expected1 = 1 / (1 + pow(10, ($oldRating2 - $oldRating1) / 400));
                    $expected2 = 1 - $expected1;
                    
                    $newRating1 = $oldRating1 + $kFactor * (1 - $expected1);
                    $newRating2 = $oldRating2 + $kFactor * (0 - $expected2);
                } else {
                    $expected1 = 1 / (1 + pow(10, ($oldRating2 - $oldRating1) / 400));
                    $expected2 = 1 - $expected1;
                    
                    $newRating1 = $oldRating1 + $kFactor * (0 - $expected1);
                    $newRating2 = $oldRating2 + $kFactor * (1 - $expected2);
                }
            } else {
                $expected1 = 1 / (1 + pow(10, ($oldRating2 - $oldRating1) / 400));
                $expected2 = 1 - $expected1;
                
                $newRating1 = $oldRating1 + $kFactor * (0.5 - $expected1);
                $newRating2 = $oldRating2 + $kFactor * (0.5 - $expected2);
            }

            $newRating1 = max(0, round($newRating1));
            $newRating2 = max(0, round($newRating2));

            $leaderboard1->rating = $newRating1;
            $leaderboard2->rating = $newRating2;

            $this->handlePointsAndPromotion($leaderboard1, $leaderboard2, $winner === $player1, $winner === null);
            $this->handlePointsAndPromotion($leaderboard2, $leaderboard1, $winner === $player2, $winner === null);

            $leaderboard1->save();
            $leaderboard2->save();

            $player1PointsChange = $this->calculatePointsAwarded($newRating1, $newRating2, $player1->total_score > $player2->total_score, $player1->total_score === $player2->total_score);
            $player2PointsChange = $this->calculatePointsAwarded($newRating2, $newRating1, $player2->total_score > $player1->total_score, $player1->total_score === $player2->total_score);
            
            $player1->points_change = $player1PointsChange;
            $player1->save();

            $player2->points_change = $player2PointsChange;
            $player2->save();

        } catch (\Exception $e) {
            Log::error('RankedGameController::updateLeaderboardRatings - Error updating ratings', [
                'lobbyId' => $player1->lobby_id,
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Handle points accumulation, promotion and demotion logic for a player.
     */
    private function handlePointsAndPromotion(Leaderboard $leaderboard, Leaderboard $opponentLeaderboard, bool $isWinner, bool $isDraw)
    {
        try {
            $oldPoints = $leaderboard->points;
            $oldRankOrder = $leaderboard->rank_order;
            
            $pointsAwarded = $this->calculatePointsAwarded($leaderboard->rating, $opponentLeaderboard->rating, $isWinner, $isDraw);

            $currentRank = Rank::where('order', $leaderboard->rank_order)->first();
            $isAtHighestRank = $currentRank && $currentRank->isHighest();
            
            if ($isAtHighestRank) {
                $newPoints = max(-50, $oldPoints + $pointsAwarded);
            } else {
                $newPoints = max(-50, min(100, $oldPoints + $pointsAwarded));
            }
            $leaderboard->points = $newPoints;

            if ($newPoints >= 100) {
                $this->handlePromotion($leaderboard);
            }
            elseif ($newPoints <= -50 && !$isWinner && !$isDraw) {
                $this->handleDemotion($leaderboard);
            }

        } catch (\Exception $e) {
            Log::error('RankedGameController::handlePointsAndPromotion - Error handling points and promotion', [
                'userId' => $leaderboard->user_id,
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Calculate points awarded based on rating difference and match result using ELO-style formula.
     */
    private function calculatePointsAwarded(int $playerRating, int $opponentRating, bool $isWinner, bool $isDraw): int
    {
        if ($isDraw) {
            return 5;
        }
        
        $expectedScore = 1 / (1 + pow(10, ($opponentRating - $playerRating) / 400));
        
        $actualScore = $isWinner ? 1 : 0;
        
        $pointsK = 20;
        
        $pointsChange = $pointsK * ($actualScore - $expectedScore);
        
        return round($pointsChange);
    }

    /**
     * Handle player promotion to next rank.
     */
    private function handlePromotion(Leaderboard $leaderboard)
    {
        try {
            $currentRank = Rank::where('order', $leaderboard->rank_order)->first();
            
            if (!$currentRank) {
                return;
            }

            if ($currentRank->isHighest()) {
                return;
            }

            $nextRank = $currentRank->nextRank;
            
            if (!$nextRank) {
                return;
            }

            $oldRankOrder = $leaderboard->rank_order;
            $leaderboard->rank_order = $nextRank->order;
            $leaderboard->points = 0;

        } catch (\Exception $e) {
            Log::error('RankedGameController::handlePromotion - Error handling promotion', [
                'userId' => $leaderboard->user_id,
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Handle player demotion to previous rank.
     */
    private function handleDemotion(Leaderboard $leaderboard)
    {
        try {
            $currentRank = Rank::where('order', $leaderboard->rank_order)->first();
            
            if (!$currentRank) {
                return;
            }

            if ($currentRank->isLowest()) {
                return;
            }

            $previousRank = $currentRank->previousRank;
            
            if (!$previousRank) {
                return;
            }

            $oldRankOrder = $leaderboard->rank_order;
            $leaderboard->rank_order = $previousRank->order;
            $leaderboard->points = 0;

        } catch (\Exception $e) {
            Log::error('RankedGameController::handleDemotion - Error handling demotion', [
                'userId' => $leaderboard->user_id,
                'error' => $e->getMessage()
            ]);
        }
    }
}