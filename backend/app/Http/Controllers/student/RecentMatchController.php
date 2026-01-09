<?php

namespace App\Http\Controllers\student;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\RankedHistory;
use App\Models\User;
use App\Models\Problem;
use App\Http\Controllers\Controller;

class RecentMatchController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthenticated',
            ], 401);
        }

        try {
            // Get recent ranked matches for the user with lobby and problems
            $recentMatches = RankedHistory::with(['lobby.rankedProblems.problem'])
                ->where('user_id', $user->id)
                ->orderBy('created_at', 'desc')
                ->limit(10)
                ->get();

            $matches = $recentMatches->map(function ($match) use ($user) {
                $lobby = $match->lobby;
                if (!$lobby) {
                    return null;
                }

                // Get opponent information
                $opponentId = $lobby->player1_id == $user->id ? $lobby->player2_id : $lobby->player1_id;
                $opponent = User::with('profile')->find($opponentId);
                $opponentName = 'Unknown';
                if ($opponent) {
                    $opponentName = $opponent->profile?->username ?? $opponent->email ?? 'Unknown';
                }

                // Determine match result
                $result = 'draw';
                if ($match->finished_at) {
                    // Get both players' scores to determine winner
                    $player1Score = RankedHistory::where('lobby_id', $lobby->id)
                        ->where('user_id', $lobby->player1_id)
                        ->first()?->total_score ?? 0;
                    $player2Score = RankedHistory::where('lobby_id', $lobby->id)
                        ->where('user_id', $lobby->player2_id)
                        ->first()?->total_score ?? 0;

                    if ($player1Score > $player2Score) {
                        $result = $lobby->player1_id == $user->id ? 'win' : 'loss';
                    } elseif ($player2Score > $player1Score) {
                        $result = $lobby->player2_id == $user->id ? 'win' : 'loss';
                    }
                }

                // Get problem information from lobby
                $problems = [];
                $testCaseScoresByProblem = [];
                
                if ($lobby->rankedProblems) {
                    foreach ($lobby->rankedProblems as $rankedProblem) {
                        if ($rankedProblem->problem) {
                            $problemId = $rankedProblem->problem->id;
                            $problems[] = [
                                'id' => $problemId,
                                'title' => $rankedProblem->problem->title,
                                'difficulty' => $rankedProblem->difficulty,
                                'testcase_score' => $rankedProblem->testcase_score
                            ];
                            
                            // Group test case scores by problem ID
                            $testCaseScoresByProblem[$problemId] = [];
                        }
                    }
                }
                
                // Organize test case scores by problem ID
                $perTestcaseScores = $match->per_testcase_scores ?? [];
                
                // Handle both old format (problemId_testCaseIndex) and new format (problemId => [scores])
                foreach ($perTestcaseScores as $key => $value) {
                    if (is_string($key) && strpos($key, '_') !== false) {
                        // Old format: "problemId_testCaseIndex" (e.g., "4_1", "4_2", "8_1")
                        $parts = explode('_', $key);
                        if (count($parts) === 2) {
                            $problemId = (int)$parts[0];
                            $testCaseIndex = (int)$parts[1];
                            
                            if (isset($testCaseScoresByProblem[$problemId])) {
                                $testCaseScoresByProblem[$problemId][$testCaseIndex - 1] = $value;
                            }
                        }
                    } else {
                        // New format: problemId => [scores] (1-based indexing from RankedGameController)
                        $problemId = (int)$key;
                        if (is_array($value) && isset($testCaseScoresByProblem[$problemId])) {
                            // Convert 1-based indexing to 0-based for frontend consistency
                            foreach ($value as $testCaseIndex => $score) {
                                $testCaseScoresByProblem[$problemId][$testCaseIndex - 1] = $score;
                            }
                        }
                    }
                }
                
                // Ensure arrays are properly indexed and fill missing test cases with 0
                foreach ($testCaseScoresByProblem as $problemId => &$scores) {
                    // Find the problem to get expected test case count
                    $problem = collect($problems)->firstWhere('id', $problemId);
                    
                    // Get actual test case count from the problem, fallback to 3 if not found
                    $expectedTestCases = 3; // Default fallback
                    if ($problem) {
                        // Get the actual problem from database to count test cases
                        $actualProblem = Problem::find($problemId);
                        if ($actualProblem) {
                            $expectedTestCases = $actualProblem->testCases()->count();
                        }
                    }
                    
                    // Ensure we have the right number of test cases, fill with 0 if missing
                    for ($i = 0; $i < $expectedTestCases; $i++) {
                        if (!isset($scores[$i])) {
                            $scores[$i] = 0;
                        }
                    }
                    
                    // Sort by index to ensure proper order
                    ksort($scores);
                }

                // Create a general problem title for the match
                $problemTitle = 'Problem Match';
                if (!empty($problems)) {
                    if (count($problems) === 1) {
                        $problemTitle = $problems[0]['title'];
                    } else {
                        $problemTitle = count($problems) . ' Problems Match';
                    }
                }

                // Format match time
                $matchTime = $match->created_at ? $match->created_at->format('M j, Y g:i A') : 'Unknown';

                return [
                    'lobby_id' => $lobby->id,
                    'user_id' => $user->id,
                    'points_change' => $match->points_change ?? 0,
                    'submission_count' => $match->submission_count ?? 0,
                    'total_score' => $match->total_score ?? 0,
                    'total_alt_attempts' => $match->total_alt_attempts ?? 0,
                    'per_problem_scores' => $match->per_problem_scores ?? [],
                    'per_testcase_scores' => $testCaseScoresByProblem, // Use structured test case scores
                    'finished_at' => $match->finished_at ? \Carbon\Carbon::parse($match->finished_at, 'Asia/Manila')->toISOString() : null,
                    'opponent' => $opponentName,
                    'result' => $result,
                    'problem_title' => $problemTitle,
                    'match_time' => $matchTime,
                    'problems' => $problems, // Add the problems array for detailed modal
                ];
            })->filter()->values();

            return response()->json([
                'status' => 'success',
                'data' => $matches
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch recent matches',
            ], 500);
        }
    }
}
