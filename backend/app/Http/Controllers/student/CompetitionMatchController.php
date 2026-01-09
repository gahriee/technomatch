<?php

namespace App\Http\Controllers\student;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use App\Models\Competition;
use App\Models\Problem;
use App\Models\CompetitionProblem;
use App\Models\CompetitionSubmission;
use App\Models\CompetitionHistory;
use App\Models\User;
use App\Models\UserDashboardStat;
use App\Models\Leaderboard;
use App\Models\Rank;
use App\Events\ScoreUpdated;

class CompetitionMatchController extends Controller
{

    /**
     * Get competition problems with visible test cases for the authenticated user.
     */
    public function show($competitionId)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $competition = Competition::find($competitionId);
        if (!$competition) {
            return response()->json([
                'message' => 'Competition not found',
                'debug' => [
                    'competitionId' => $competitionId,
                    'userId' => $user->id,
                    'userRole' => $user->role ?? 'unknown'
                ]
            ], 404);
        }

        // Check if user is a participant
        $isParticipant = $competition->participants()->where('user_id', $user->id)->exists();
        if (!$isParticipant) {
            return response()->json(['message' => 'You are not a participant in this competition'], 403);
        }

        // Debug: Log competition status and details
        Log::info('CompetitionMatchController::show - Competition details', [
            'competitionId' => $competition->id,
            'status' => $competition->status,
            'date' => $competition->date,
            'time' => $competition->time,
            'duration' => $competition->duration,
            'ended_at' => $competition->ended_at,
            'competitionProblemsCount' => $competition->problems()->count()
        ]);

        // Check if competition is active
        if ($competition->status !== Competition::STATUS_ACTIVE) {
            if ($competition->status === Competition::STATUS_COMPLETED) {
                return response()->json(['message' => 'Competition has ended'], 410);
            } elseif ($competition->status === Competition::STATUS_OPEN) {
                return response()->json(['message' => 'Competition has not started yet'], 400);
            } else {
                return response()->json(['message' => 'Competition is not active'], 400);
            }
        }

        // Check if competition has expired
        if ($competition->ended_at && now('Asia/Manila')->greaterThan($competition->ended_at)) {
            Log::info('CompetitionMatchController::show - Competition expired, marking as finished', [
                'competitionId' => $competition->id,
                'ended_at' => $competition->ended_at,
                'current_time_manila' => now('Asia/Manila')->format('Y-m-d H:i:s'),
            ]);
            DB::transaction(function () use ($competition) {
                // Mark all participants as finished if they haven't finished yet
                CompetitionHistory::where('competition_id', $competition->id)
                    ->whereNull('finished_at')
                    ->update(['finished_at' => now('Asia/Manila')->format('Y-m-d H:i:s')]);
                
                $competition->status = Competition::STATUS_COMPLETED;
                $competition->ended_at = now('Asia/Manila')->format('Y-m-d H:i:s');
                $competition->save();
                
                // Calculate competition results and update statistics
                $this->calculateCompetitionResults($competition);
            });

            return response()->json([
                'message' => 'Competition has expired',
            ], 410);
        }

        $competitionProblemIds = CompetitionProblem::query()
            ->where('competition_id', $competition->id)
            ->pluck('problem_id')
            ->all();

        Log::info('CompetitionMatchController::show - Competition problem IDs', [
            'competitionId' => $competition->id,
            'competitionProblemIds' => $competitionProblemIds,
            'count' => count($competitionProblemIds)
        ]);

        if (empty($competitionProblemIds)) {
            return response()->json([
                'message' => 'No problems for this competition',
                'debug' => [
                    'competitionId' => $competition->id,
                    'competitionStatus' => $competition->status,
                    'competitionProblemsCount' => $competition->problems()->count()
                ]
            ], 404);
        }

        $problems = Problem::query()
            ->whereIn('id', $competitionProblemIds)
            ->where('status', 'active')
            ->with(['testCases' => function ($q) {
                // Return visible test cases; map output to expected_output on client consumption
                $q->visible()->select(['id','problem_id','input','output','is_hidden']);
            }])
            ->get()
            ->map(function ($p) use ($competition) {
                // Get the testcase_score for this problem from competition_problems
                $competitionProblem = CompetitionProblem::where('competition_id', $competition->id)
                    ->where('problem_id', $p->id)
                    ->first();
                
                // Shape constraints as string and include expected_output alias for client
                $p->constraints = is_array($p->constraints) ? implode("\n", $p->constraints) : ($p->constraints ?? '');
                $p->test_cases = $p->testCases->map(function ($tc) {
                    return [
                        'id' => $tc->id,
                        'input' => $tc->input,
                        'expected_output' => $tc->output,
                        'is_hidden' => (bool) $tc->is_hidden,
                    ];
                })->values();
                $p->testcase_score = $competitionProblem ? $competitionProblem->testcase_score : 0;
                $p->problem_score = $competitionProblem ? $competitionProblem->problem_score : 0;
                unset($p->testCases);
                return $p;
            })
            ->values();

        Log::info('CompetitionMatchController::show - Problems fetched', [
            'competitionId' => $competition->id,
            'problemsCount' => $problems->count(),
            'problemIds' => $problems->pluck('id')->toArray()
        ]);

        $response = [
            'data' => [
                'competition' => [
                    'id' => $competition->id,
                    'title' => $competition->title,
                    'status' => $competition->status,
                    'date' => $competition->date,
                    'time' => $competition->time,
                    'duration' => $competition->duration,
                    'ended_at' => $competition->ended_at,
                    'language_id' => $competition->language_id,
                    'total_score' => $competition->total_score,
                ],
                'problems' => $problems,
            ]
        ];

        Log::info('CompetitionMatchController::show - Response prepared', [
            'competitionId' => $competition->id,
            'responseSize' => strlen(json_encode($response))
        ]);

        return response()->json($response);
    }

    /**
     * Get latest competition submission for a problem within a competition by the authenticated user.
     */
    public function latest($competitionId, $problemId)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $competition = Competition::find($competitionId);
        if (!$competition) {
            return response()->json(['message' => 'Competition not found'], 404);
        }

        $latest = CompetitionSubmission::query()
            ->where('user_id', $user->id)
            ->where('competition_id', $competition->id)
            ->where('problem_id', $problemId)
            ->latest()
            ->first();

        if (!$latest) {
            return response()->json([]);
        }

        return response()->json($latest);
    }

    /**
     * Store a competition submission and update competition history scoring.
     */
    public function store(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $validated = $request->validate([
            'competition_id' => 'required|exists:competitions,id',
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

        $competition = Competition::find($validated['competition_id']);
        if (!$competition || $competition->status !== Competition::STATUS_ACTIVE) {
            return response()->json(['message' => 'Competition not found or not active'], 400);
        }

        // Ensure problem is part of this competition's problem set and get testcase score
        $competitionProblem = CompetitionProblem::query()
            ->where('competition_id', $competition->id)
            ->where('problem_id', $validated['problem_id'])
            ->first();
        if (!$competitionProblem) {
            return response()->json(['message' => 'Problem is not part of this competition'], 422);
        }

        $result = DB::transaction(function () use ($validated, $user, $competition, $competitionProblem) {
            $history = CompetitionHistory::query()
                ->where('competition_id', $competition->id)
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->first();

            if (!$history) {
                $history = CompetitionHistory::create([
                    'competition_id' => $competition->id,
                    'user_id' => $user->id,
                    'submission_count' => 0,
                    'total_score' => 0,
                    'per_problem_scores' => [],
                    'per_testcase_scores' => [],
                    'finished_at' => null,
                ]);
            }

            // Calculate submission score based on CompetitionProblem scoring
            $submissionScore = 0;
            if (!empty($validated['test_case_results'])) {
                $passedTestCases = collect($validated['test_case_results'])
                    ->filter(fn($result) => $result === 'Accepted')
                    ->count();
                $totalTestCases = count($validated['test_case_results']);
                
                // Calculate score as percentage of test cases passed
                if ($totalTestCases > 0) {
                    $testCasePercentage = $passedTestCases / $totalTestCases;
                    // Use the problem_score from CompetitionProblem
                    $submissionScore = $testCasePercentage * $competitionProblem->problem_score;
                }
            }

            // Create submission
            $submission = CompetitionSubmission::create([
                'user_id' => $user->id,
                'competition_id' => $competition->id,
                'problem_id' => $validated['problem_id'],
                'language_id' => $validated['language_id'],
                'competition_history_id' => $history->id,
                'source_code' => $validated['source_code'],
                'status' => $validated['status'] ?? 'Saved',
                'stdout' => $validated['stdout'] ?? null,
                'stderr' => $validated['stderr'] ?? null,
                'execution_time' => $validated['execution_time'] ?? null,
                'memory_used' => $validated['memory_used'] ?? null,
                'score' => $submissionScore,
                'test_case_results' => $validated['test_case_results'] ?? null,
            ]);

            // Update history counters and per-problem details
            $history->submission_count = ($history->submission_count ?? 0) + 1;

            // Update per_problem_scores - only store the best score per problem
            $perProblem = $history->per_problem_scores ?? [];
            $pid = (string) $validated['problem_id'];
            if (!isset($perProblem[$pid])) {
                $perProblem[$pid] = 0;
            }
            if (!is_null($submission->score)) {
                // Keep the best score per problem
                $perProblem[$pid] = max((int) $perProblem[$pid], (int) $submission->score);
            }
            $history->per_problem_scores = $perProblem;

            // Update per_testcase_scores - store individual test case scores
            $perTc = $history->per_testcase_scores ?? [];
            
            // Get the problem to determine test case count
            $problem = Problem::find($validated['problem_id']);
            $testCaseCount = $problem ? $problem->testCases()->count() : 3; // Default to 3
            
            // Initialize test case scores array for this problem if not exists
            if (!isset($perTc[$pid]) || !is_array($perTc[$pid])) {
                $perTc[$pid] = [];
                // Initialize all test cases with 0
                for ($i = 1; $i <= $testCaseCount; $i++) {
                    $perTc[$pid][$i] = 0;
                }
            }
            
            // Calculate individual test case scores based on CompetitionProblem testcase_score
            $testCaseResults = $validated['test_case_results'] ?? [];
            $totalTestCases = count($testCaseResults);
            $testCaseScore = $totalTestCases > 0 ? $competitionProblem->testcase_score : 0;
            
            foreach ($testCaseResults as $index => $result) {
                $testCaseIndex = $index + 1; // Convert to 1-based indexing
                if ($result === 'Accepted') {
                    $perTc[$pid][$testCaseIndex] = $testCaseScore;
                } else {
                    $perTc[$pid][$testCaseIndex] = 0;
                }
            }
            
            $history->per_testcase_scores = $perTc;

            // Recompute total score as sum of best per-problem scores
            $history->total_score = array_sum($perProblem);

            $history->save();

            // Broadcast score update to competition
            broadcast(new ScoreUpdated(
                $competition->id,
                $user->id,
                $history->total_score,
                $history->per_problem_scores
            ));

            return $submission;
        });

        return response()->json(['data' => $result], 201);
    }

    /**
     * Finish a competition and calculate final scores.
     */
    public function finish(Request $request, $competitionId)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $altTabCount = $request->input('alt_tab_count', 0);
        $isAltTabLimit = $request->input('is_alt_tab_limit', false);

        $competition = Competition::find($competitionId);
        if (!$competition) {
            return response()->json(['message' => 'Competition not found'], 404);
        }

        // Check if competition is still active
        if ($competition->status === Competition::STATUS_COMPLETED) {
            return response()->json(['message' => 'Competition is already finished'], 400);
        }

        try {
            $competitionEnded = false;
            
            DB::transaction(function () use ($competition, $user, $altTabCount, $isAltTabLimit, &$competitionEnded) {
                // Update user's competition history to mark as finished
                $history = CompetitionHistory::where('competition_id', $competition->id)
                    ->where('user_id', $user->id)
                    ->first();

                if ($history) {
                    // Update alt tab count and mark as finished with Manila timezone
                    $history->total_alt_attempts = $altTabCount;
                    $history->finished_at = now('Asia/Manila')->format('Y-m-d H:i:s');
                    $history->save();
                }

                // Check if competition should end (all participants finished or time expired)
                $finishedCount = CompetitionHistory::where('competition_id', $competition->id)
                    ->whereNotNull('finished_at')
                    ->count();

                $totalParticipants = $competition->participants()->count();

                // End competition only if time has expired
                // NOT when all participants finish (let them finish individually)
                if (!$isAltTabLimit && 
                    ($competition->ended_at && now('Asia/Manila')->greaterThan($competition->ended_at))) {
                    $competition->status = Competition::STATUS_COMPLETED;
                    $competition->ended_at = now('Asia/Manila')->format('Y-m-d H:i:s');
                    $competition->save();
                    $competitionEnded = true;
                    
                    // Calculate competition results and update statistics
                    $this->calculateCompetitionResults($competition);
                }
            });

            // Calculate final score for this user
            $userHistory = CompetitionHistory::where('competition_id', $competition->id)
                ->where('user_id', $user->id)
                ->first();

            $totalScore = $userHistory ? $userHistory->total_score : 0;

            return response()->json([
                'message' => 'Competition finished successfully',
                'data' => [
                    'total_score' => $totalScore,
                    'competition_ended' => $competitionEnded
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('CompetitionMatchController::finish - Error finishing competition', [
                'competitionId' => $competitionId,
                'userId' => $user->id,
                'error' => $e->getMessage()
            ]);

            return response()->json(['message' => 'Failed to finish competition'], 500);
        }
    }

    /**
     * Track alt-tab attempts for a user in a competition
     */
    public function trackAltTab(Request $request, $competitionId)
    {
        try {
            $user = $request->user();

            // Find the competition and verify user is a participant
            $competition = Competition::where('id', $competitionId)
                ->where('status', Competition::STATUS_ACTIVE)
                ->whereHas('participants', function ($query) use ($user) {
                    $query->where('user_id', $user->id);
                })
                ->first();

            if (!$competition) {
                return response()->json(['message' => 'Competition not found or not active'], 404);
            }

            // Find existing competition history or create new one
            $competitionHistory = CompetitionHistory::where('competition_id', $competitionId)
                ->where('user_id', $user->id)
                ->first();

            if ($competitionHistory) {
                // Increment existing count
                $competitionHistory->total_alt_attempts = ($competitionHistory->total_alt_attempts ?? 0) + 1;
                $competitionHistory->save();
            } else {
                // Create new record with count 1
                $competitionHistory = CompetitionHistory::create([
                    'competition_id' => $competitionId,
                    'user_id' => $user->id,
                    'total_alt_attempts' => 1,
                ]);
            }

            return response()->json([
                'message' => 'Alt tab tracked successfully',
                'alt_tab_count' => $competitionHistory->total_alt_attempts
            ]);

        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to track alt tab'], 500);
        }
    }

    /**
     * Get current alt-tab count for a competition.
     */
    public function getAltTabCount(Request $request, $competitionId)
    {
        try {
            $user = $request->user();

            // Find the competition and verify user is a participant
            $competition = Competition::where('id', $competitionId)
                ->whereHas('participants', function ($query) use ($user) {
                    $query->where('user_id', $user->id);
                })
                ->first();

            if (!$competition) {
                return response()->json(['message' => 'Competition not found or user not a participant'], 404);
            }

            // Get competition history for this user
            $history = CompetitionHistory::where('competition_id', $competitionId)
                ->where('user_id', $user->id)
                ->first();

            $altTabCount = $history ? ($history->total_alt_attempts ?? 0) : 0;

            return response()->json([
                'alt_tab_count' => $altTabCount
            ]);

        } catch (\Exception $e) {
            Log::error('CompetitionMatchController::getAltTabCount - Error getting alt tab count', [
                'competitionId' => $competitionId,
                'userId' => $user->id ?? null,
                'error' => $e->getMessage()
            ]);

            return response()->json(['message' => 'Failed to get alt tab count'], 500);
        }
    }

    /**
     * Get competition status with participant information and scores
     */
    public function getCompetitionStatus($competitionId)
    {
        try {
            $user = Auth::user();
            if (!$user) {
                return response()->json(['message' => 'Unauthorized'], 401);
            }

            $competition = Competition::find($competitionId);
            if (!$competition) {
                return response()->json(['message' => 'Competition not found'], 404);
            }

            // Get all participants in the competition with their competition history
            $participants = [];
            $participantIds = $competition->participants()->pluck('user_id');
            
            foreach ($participantIds as $participantId) {
                $participant = User::with('profile')->find($participantId);
                if ($participant) {
                    $competitionHistory = CompetitionHistory::where('competition_id', $competitionId)
                        ->where('user_id', $participantId)
                        ->first();
                    
                    // Get participant's rank information from leaderboard
                    $leaderboardEntry = Leaderboard::where('user_id', $participantId)->orderByDesc('updated_at')->first();
                    $rank = $leaderboardEntry ? Rank::where('order', $leaderboardEntry->rank_order)->first() : null;
                    
                    $participants[] = [
                        'user_id' => $participant->id,
                        'username' => $participant->profile?->username ?? $participant->email,
                        'avatar' => $participant->profile?->avatar,
                        'rank_title' => $rank ? $rank->title : 'Unranked',
                        'rank_color' => $rank ? $rank->color : '#666666',
                        'total_score' => $competitionHistory?->total_score ?? 0,
                        'per_problem_scores' => $competitionHistory?->per_problem_scores ?? [],
                        'per_testcase_scores' => $competitionHistory?->per_testcase_scores ?? [],
                        'finished_at' => $competitionHistory?->finished_at,
                        'alt_tab_count' => $competitionHistory?->total_alt_attempts ?? 0,
                    ];
                }
            }

            return response()->json([
                'data' => [
                    'competition_id' => $competition->id,
                    'title' => $competition->title,
                    'status' => $competition->status,
                    'participants' => $participants,
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('CompetitionMatchController::getCompetitionStatus - Error getting competition status', [
                'competitionId' => $competitionId,
                'userId' => $user->id ?? null,
                'error' => $e->getMessage()
            ]);

            return response()->json(['message' => 'Failed to get competition status'], 500);
        }
    }

    /**
     * Calculate competition results and update user statistics and leaderboard ratings.
     */
    private function calculateCompetitionResults(Competition $competition)
    {
        try {
            // Get all participants' competition histories
            $histories = CompetitionHistory::where('competition_id', $competition->id)
                ->with('user')
                ->orderByDesc('total_score')
                ->get();

            if ($histories->count() === 0) {
                Log::warning('CompetitionMatchController::calculateCompetitionResults - No participants found', [
                    'competitionId' => $competition->id
                ]);
                return;
            }

            Log::info('CompetitionMatchController::calculateCompetitionResults - Competition results', [
                'competitionId' => $competition->id,
                'participantCount' => $histories->count(),
                'participants' => $histories->map(function ($h) {
                    return [
                        'user_id' => $h->user_id,
                        'total_score' => $h->total_score,
                        'finished_at' => $h->finished_at
                    ];
                })
            ]);

            // Update UserDashboardStat for all participants
            foreach ($histories as $index => $history) {
                $this->updateUserDashboardStats($history, $index + 1, $histories->count());
            }

            // Update Leaderboard ratings for all participants
            $this->updateLeaderboardRatings($histories);

        } catch (\Exception $e) {
            Log::error('CompetitionMatchController::calculateCompetitionResults - Error calculating competition results', [
                'competitionId' => $competition->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
        }
    }

    /**
     * Update user dashboard statistics.
     */
    private function updateUserDashboardStats(CompetitionHistory $history, int $position, int $totalParticipants)
    {
        try {
            $user = $history->user;
            $dashboardStats = $user->dashboardStats;

            // Create dashboard stats if they don't exist
            if (!$dashboardStats) {
                $dashboardStats = UserDashboardStat::create([
                    'user_id' => $user->id,
                    'problems_solved' => 0,
                    'solved_this_week' => 0,
                    'win_rate' => 0.0,
                    'win_rate_change' => 0.0,
                    'ranked_wins' => 0,
                    'ranked_losses' => 0,
                    'ranked_matches' => 0,
                    'br_firsts' => 0,
                    'br_seconds' => 0,
                    'br_thirds' => 0,
                    'br_matches' => 0,
                ]);
            }

            // Update battle royale statistics based on position
            $dashboardStats->br_matches = $dashboardStats->br_matches + 1;
            
            if ($position === 1) {
                $dashboardStats->br_firsts = $dashboardStats->br_firsts + 1;
            } elseif ($position === 2) {
                $dashboardStats->br_seconds = $dashboardStats->br_seconds + 1;
            } elseif ($position === 3) {
                $dashboardStats->br_thirds = $dashboardStats->br_thirds + 1;
            }

            $dashboardStats->save();

            Log::info('CompetitionMatchController::updateUserDashboardStats - Updated dashboard stats', [
                'userId' => $user->id,
                'position' => $position,
                'totalParticipants' => $totalParticipants,
                'brMatches' => $dashboardStats->br_matches,
                'brFirsts' => $dashboardStats->br_firsts,
                'brSeconds' => $dashboardStats->br_seconds,
                'brThirds' => $dashboardStats->br_thirds
            ]);

        } catch (\Exception $e) {
            Log::error('CompetitionMatchController::updateUserDashboardStats - Error updating dashboard stats', [
                'userId' => $history->user_id,
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Update leaderboard ratings based on competition results.
     */
    private function updateLeaderboardRatings($histories)
    {
        try {
            // Get current leaderboard entries for all participants
            $leaderboards = [];
            foreach ($histories as $history) {
                $leaderboard = Leaderboard::where('user_id', $history->user_id)->first();
                
                if (!$leaderboard) {
                    $leaderboard = Leaderboard::create([
                        'user_id' => $history->user_id,
                        'rating' => 1000, // Starting rating
                        'points' => 0,
                        'rank_order' => 1, // Default rank
                    ]);
                }
                
                $leaderboards[] = $leaderboard;
            }

            // Calculate rating changes based on competition performance
            $kFactor = 32; // K-factor for rating changes
            
            for ($i = 0; $i < count($histories); $i++) {
                $currentHistory = $histories[$i];
                $currentLeaderboard = $leaderboards[$i];
                
                $oldRating = $currentLeaderboard->rating;
                $ratingChange = 0;
                
                // Calculate rating change based on position and score
                for ($j = 0; $j < count($histories); $j++) {
                    if ($i !== $j) {
                        $opponentHistory = $histories[$j];
                        $opponentLeaderboard = $leaderboards[$j];
                        
                        // Calculate expected score
                        $expectedScore = 1 / (1 + pow(10, ($opponentLeaderboard->rating - $currentLeaderboard->rating) / 400));
                        
                        // Actual score based on position (1st place beats everyone, etc.)
                        $actualScore = $i < $j ? 1 : 0;
                        
                        // Add to rating change
                        $ratingChange += $kFactor * ($actualScore - $expectedScore);
                    }
                }
                
                // Update rating
                $newRating = max(0, round($oldRating + $ratingChange));
                $currentLeaderboard->rating = $newRating;
                
                // Handle points and promotion logic
                $this->handlePointsAndPromotion($currentLeaderboard, $i + 1, count($histories));
                
                $currentLeaderboard->save();
                
                Log::info('CompetitionMatchController::updateLeaderboardRatings - Updated rating', [
                    'userId' => $currentHistory->user_id,
                    'position' => $i + 1,
                    'oldRating' => $oldRating,
                    'newRating' => $newRating,
                    'ratingChange' => $newRating - $oldRating
                ]);
            }

        } catch (\Exception $e) {
            Log::error('CompetitionMatchController::updateLeaderboardRatings - Error updating ratings', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Handle points accumulation, promotion and demotion logic for a player.
     */
    private function handlePointsAndPromotion(Leaderboard $leaderboard, int $position, int $totalParticipants)
    {
        try {
            $oldPoints = $leaderboard->points;
            $oldRankOrder = $leaderboard->rank_order;
            
            // Calculate points based on position
            $pointsAwarded = $this->calculatePointsAwarded($position, $totalParticipants);
            $newPoints = max(-50, min(100, $oldPoints + $pointsAwarded));
            $leaderboard->points = $newPoints;

            // Check for promotion if player has 100 points and finished in top 3
            if ($newPoints >= 100 && $position <= 3) {
                $this->handlePromotion($leaderboard);
            }
            // Check for demotion if player has -50 points and finished in bottom half
            elseif ($newPoints <= -50 && $position > ($totalParticipants / 2)) {
                $this->handleDemotion($leaderboard);
            }

            Log::info('CompetitionMatchController::handlePointsAndPromotion - Updated points and rank', [
                'userId' => $leaderboard->user_id,
                'position' => $position,
                'pointsAwarded' => $pointsAwarded,
                'oldPoints' => $oldPoints,
                'newPoints' => $newPoints,
                'oldRankOrder' => $oldRankOrder,
                'newRankOrder' => $leaderboard->rank_order,
                'wasPromoted' => $leaderboard->rank_order !== $oldRankOrder && $leaderboard->rank_order > $oldRankOrder,
                'wasDemoted' => $leaderboard->rank_order !== $oldRankOrder && $leaderboard->rank_order < $oldRankOrder
            ]);

        } catch (\Exception $e) {
            Log::error('CompetitionMatchController::handlePointsAndPromotion - Error handling points and promotion', [
                'userId' => $leaderboard->user_id,
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Calculate points awarded based on position in competition.
     */
    private function calculatePointsAwarded(int $position, int $totalParticipants): int
    {
        // Award more points for better positions
        if ($position === 1) {
            return 50; // 1st place
        } elseif ($position === 2) {
            return 30; // 2nd place
        } elseif ($position === 3) {
            return 20; // 3rd place
        } elseif ($position <= $totalParticipants / 2) {
            return 10; // Top half
        } else {
            return -10; // Bottom half
        }
    }

    /**
     * Handle player promotion to next rank.
     */
    private function handlePromotion(Leaderboard $leaderboard)
    {
        try {
            // Get current rank
            $currentRank = Rank::where('order', $leaderboard->rank_order)->first();
            
            if (!$currentRank) {
                Log::warning('CompetitionMatchController::handlePromotion - Current rank not found', [
                    'userId' => $leaderboard->user_id,
                    'rankOrder' => $leaderboard->rank_order
                ]);
                return;
            }

            // Check if already at highest rank
            if ($currentRank->isHighest()) {
                Log::info('CompetitionMatchController::handlePromotion - Player already at highest rank', [
                    'userId' => $leaderboard->user_id,
                    'rankOrder' => $leaderboard->rank_order
                ]);
                return;
            }

            // Get next rank
            $nextRank = $currentRank->nextRank;
            
            if (!$nextRank) {
                Log::warning('CompetitionMatchController::handlePromotion - Next rank not found', [
                    'userId' => $leaderboard->user_id,
                    'currentRankOrder' => $leaderboard->rank_order
                ]);
                return;
            }

            // Promote player
            $oldRankOrder = $leaderboard->rank_order;
            $leaderboard->rank_order = $nextRank->order;
            $leaderboard->points = 0; // Reset points after promotion

            Log::info('CompetitionMatchController::handlePromotion - Player promoted', [
                'userId' => $leaderboard->user_id,
                'oldRankOrder' => $oldRankOrder,
                'newRankOrder' => $nextRank->order,
                'oldRankTitle' => $currentRank->title,
                'newRankTitle' => $nextRank->title
            ]);

        } catch (\Exception $e) {
            Log::error('CompetitionMatchController::handlePromotion - Error handling promotion', [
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
            // Get current rank
            $currentRank = Rank::where('order', $leaderboard->rank_order)->first();
            
            if (!$currentRank) {
                Log::warning('CompetitionMatchController::handleDemotion - Current rank not found', [
                    'userId' => $leaderboard->user_id,
                    'rankOrder' => $leaderboard->rank_order
                ]);
                return;
            }

            // Check if already at lowest rank
            if ($currentRank->isLowest()) {
                Log::info('CompetitionMatchController::handleDemotion - Player already at lowest rank', [
                    'userId' => $leaderboard->user_id,
                    'rankOrder' => $leaderboard->rank_order
                ]);
                return;
            }

            // Get previous rank
            $previousRank = $currentRank->previousRank;
            
            if (!$previousRank) {
                Log::warning('CompetitionMatchController::handleDemotion - Previous rank not found', [
                    'userId' => $leaderboard->user_id,
                    'currentRankOrder' => $leaderboard->rank_order
                ]);
                return;
            }

            // Demote player
            $oldRankOrder = $leaderboard->rank_order;
            $leaderboard->rank_order = $previousRank->order;
            $leaderboard->points = 0; // Reset points after demotion

            Log::info('CompetitionMatchController::handleDemotion - Player demoted', [
                'userId' => $leaderboard->user_id,
                'oldRankOrder' => $oldRankOrder,
                'newRankOrder' => $previousRank->order,
                'oldRankTitle' => $currentRank->title,
                'newRankTitle' => $previousRank->title
            ]);

        } catch (\Exception $e) {
            Log::error('CompetitionMatchController::handleDemotion - Error handling demotion', [
                'userId' => $leaderboard->user_id,
                'error' => $e->getMessage()
            ]);
        }
    }
}
