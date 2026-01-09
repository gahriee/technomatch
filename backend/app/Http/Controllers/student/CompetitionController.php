<?php

namespace App\Http\Controllers\student;

use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use App\Models\Competition;
use App\Models\CompetitionParticipant;
use App\Models\CompetitionHistory;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Carbon\Carbon;

class CompetitionController extends Controller
{
    public function index(Request $request)
    {
        $perPage = (int) $request->query('rows', 12);
        $status = $request->query('status');
        $search = (string) $request->query('search', '');

        $query = Competition::query()
            ->where('status', 'open')
            ->where('is_private', false)
            ->orderByDesc('created_at');

        if ($status && in_array($status, ['draft', 'open', 'active', 'completed', 'cancelled'])) {
            $query->where('status', $status);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $comps = $query->paginate($perPage);
        $items = collect($comps->items())->map(fn($c) => $this->formatCompetitionAttributes($c));

        return response()->json([
            'status' => 'success',
            'message' => 'Competitions fetched successfully',
            'data' => [
                'items' => $items,
                'pagination' => [
                    'current_page' => $comps->currentPage(),
                    'total_pages' => $comps->lastPage(),
                    'total' => $comps->total(),
                ],
            ],
        ]);
    }

    public function myCompetitions(Request $request)
    {
        $perPage = (int) $request->query('rows', 12);
        $status = $request->query('status');
        $search = (string) $request->query('search', '');
        $userId = Auth::id();

        $query = Competition::query()
            ->whereHas('participants', function ($q) use ($userId) {
                $q->where('user_id', $userId)
                  ->whereIn('status', ['pending', 'accepted']);
            })
            ->orderByDesc('created_at');

        if ($status && in_array($status, ['draft', 'open', 'active', 'completed', 'cancelled'])) {
            $query->where('status', $status);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $comps = $query->paginate($perPage);
        $items = collect($comps->items())->map(fn($c) => $this->formatCompetitionAttributes($c));

        return response()->json([
            'status' => 'success',
            'message' => 'My competitions fetched successfully',
            'data' => [
                'items' => $items,
                'pagination' => [
                    'current_page' => $comps->currentPage(),
                    'total_pages' => $comps->lastPage(),
                    'total' => $comps->total(),
                ],
            ],
        ]);
    }

    public function join(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'competition_id' => 'required|integer|exists:competitions,id',
            'password' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $competition = Competition::findOrFail($request->competition_id);
            $userId = Auth::id();

            $existingParticipant = CompetitionParticipant::where('competition_id', $competition->id)
                ->where('user_id', $userId)
                ->first();

            if ($existingParticipant) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You are already a participant in this competition'
                ], 400);
            }

            if ($competition->is_private) {
                if (!$request->password) {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'Password is required for private competitions'
                    ], 400);
                }

                if (!$competition->password) {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'This private competition does not have a password set'
                    ], 400);
                }

                if (!Hash::check($request->password, $competition->password)) {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'Invalid password for private competition'
                    ], 400);
                }
            }

            $participant = CompetitionParticipant::create([
                'competition_id' => $competition->id,
                'user_id' => $userId,
                'status' => $competition->is_autoaccept ? 'accepted' : 'pending',
                'decided_at' => $competition->is_autoaccept ? now() : null,
            ]);

            if ($competition->is_autoaccept) {
                $this->createCompetitionHistory($competition, $userId);
            }

            return response()->json([
                'status' => 'success',
                'message' => 'Successfully applied to the competition',
                'data' => $participant
            ], 201);

        } catch (\Exception $e) {
            \Log::error('Join competition error: ' . $e->getMessage());
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to join competition',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function joinPrivate(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'password' => 'required|string|min:1|max:50',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $userId = Auth::id();

            $competitions = Competition::where('is_private', true)
                ->where('status', 'open')
                ->get();

            $competition = null;
            foreach ($competitions as $comp) {
                if ($comp->password && Hash::check($request->password, $comp->password)) {
                    $competition = $comp;
                    break;
                }
            }

            if (!$competition) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Invalid password or no open private competition found with this password'
                ], 400);
            }

            $existingParticipant = CompetitionParticipant::where('competition_id', $competition->id)
                ->where('user_id', $userId)
                ->first();

            if ($existingParticipant) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You are already a participant in this competition'
                ], 400);
            }

            $participant = CompetitionParticipant::create([
                'competition_id' => $competition->id,
                'user_id' => $userId,
                'status' => $competition->is_autoaccept ? 'accepted' : 'pending',
                'decided_at' => $competition->is_autoaccept ? now() : null,
            ]);

            if ($competition->is_autoaccept) {
                $this->createCompetitionHistory($competition, $userId);
            }

            return response()->json([
                'status' => 'success',
                'message' => 'Successfully applied to the private competition',
                'data' => [
                    'participant' => $participant,
                    'competition' => [
                        'id' => $competition->id,
                        'title' => $competition->title,
                        'description' => $competition->description
                    ]
                ]
            ], 201);

        } catch (\Exception $e) {
            \Log::error('Join private competition error: ' . $e->getMessage());
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to join private competition',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function show($id)
    {
        try {
            $competition = Competition::with(['problems'])->findOrFail($id);
            $userId = Auth::id();
            
            $participant = CompetitionParticipant::where('competition_id', $id)
                ->where('user_id', $userId)
                ->first();
            
            $isParticipant = $participant && in_array($participant->status, ['pending', 'accepted']);
            $participantStatus = $isParticipant ? $participant->status : null;
            
            $competition = $this->formatCompetitionAttributes($competition);
            
            $competition->is_participant = $isParticipant;
            $competition->participant_status = $participantStatus;
            
            return response()->json([
                'status' => 'success',
                'message' => 'Competition fetched successfully',
                'data' => $competition
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Competition not found',
                'error' => $e->getMessage()
            ], 404);
        }
    }

    public function participants(Request $request, $id)
    {
        $userId = Auth::id();
        
        $competition = Competition::findOrFail($id);
        $isParticipant = CompetitionParticipant::where('competition_id', $id)
            ->where('user_id', $userId)
            ->whereIn('status', ['pending', 'accepted'])
            ->exists();

        if (!$isParticipant && $competition->is_private) {
            return response()->json(['message' => 'Access denied'], 403);
        }

        $participants = CompetitionParticipant::where('competition_id', $id)
            ->where('status', 'accepted')
            ->with(['user:id,email', 'user.profile:user_id,first_name,last_name,username'])
            ->orderBy('created_at', 'asc')
            ->get()
            ->map(function ($participant) use ($id) {
                $history = CompetitionHistory::where('competition_id', $id)
                    ->where('user_id', $participant->user_id)
                    ->first();
                
                $profile = $participant->user->profile;
                $displayName = $profile ? 
                    ($profile->full_name ?: $profile->username ?: $participant->user->email) : 
                    $participant->user->email;
                
                return [
                    'id' => $participant->id,
                    'user' => [
                        'id' => $participant->user->id,
                        'email' => $participant->user->email,
                        'display_name' => $displayName,
                    ],
                    'status' => $participant->status,
                    'applied_at' => $participant->created_at,
                    'accepted_at' => $participant->decided_at,
                    'points' => $history ? $history->total_score : 0,
                    'duration' => $history ? $this->calculateDuration($history) : null,
                    'finished_at' => $history ? $history->finished_at : null,
                ];
            })
            ->sortBy('user.display_name')
            ->values();

        return response()->json([
            'status' => 'success',
            'data' => $participants
        ]);
    }

    public function myCertificates(Request $request)
    {
        $userId = Auth::id();
        $perPage = (int) $request->query('rows', 12);
        $search = (string) $request->query('search', '');

        $query = CompetitionParticipant::query()
            ->where('user_id', $userId)
            ->whereNotNull('certificate')
            ->where('certificate', '!=', '')
            ->whereHas('competition'); 

        if ($search !== '') {
            $query->whereHas('competition', function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%");
            });
        }

        $certificates = $query->with('competition')
            ->orderByDesc('updated_at')
            ->paginate($perPage);

        $items = collect($certificates->items())->map(function ($participant) {
            $comp = $participant->competition;
            
            $compDate = null;
            if ($comp->date) {
                if (is_object($comp->date) && method_exists($comp->date, 'format')) {
                    $compDate = $comp->date->format('Y-m-d');
                } else {
                    $parsedDate = strtotime($comp->date);
                    if ($parsedDate !== false) {
                        $compDate = date('Y-m-d', $parsedDate);
                    }
                }
            }

            $certUrl = str_starts_with($participant->certificate, 'http') 
                ? $participant->certificate 
                : asset('storage/' . $participant->certificate);

            return [
                'id' => $participant->id,
                'competition_title' => $comp->title,
                'competition_date' => $compDate,
                'certificate_url' => $certUrl,
                'received_at' => $participant->updated_at->format('Y-m-d'),
            ];
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Certificates fetched successfully',
            'data' => [
                'items' => $items,
                'pagination' => [
                    'current_page' => $certificates->currentPage(),
                    'total_pages' => $certificates->lastPage(),
                    'total' => $certificates->total(),
                ],
            ],
        ]);
    }

    public function userHistory(Request $request, $id)
    {
        try {
            $userId = Auth::id();
            
            $isParticipant = CompetitionParticipant::where('competition_id', $id)
                ->where('user_id', $userId)
                ->whereIn('status', ['pending', 'accepted'])
                ->exists();

            if (!$isParticipant) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You are not a participant in this competition'
                ], 403);
            }

            $history = CompetitionHistory::where('competition_id', $id)
                ->where('user_id', $userId)
                ->first();

            if (!$history) {
                return response()->json([
                    'status' => 'success',
                    'data' => [
                        'finished_at' => null,
                        'total_score' => 0,
                        'submission_count' => 0
                    ]
                ]);
            }

            return response()->json([
                'status' => 'success',
                'data' => [
                    'finished_at' => $history->finished_at,
                    'total_score' => $history->total_score,
                    'submission_count' => $history->submission_count,
                    'per_problem_scores' => $history->per_problem_scores,
                    'per_testcase_scores' => $history->per_testcase_scores
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch user history',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    private function calculateDuration($history)
    {
        if (!$history->finished_at) {
            return null;
        }

        $competition = $history->competition;
        $startTime = Carbon::createFromFormat(
            'Y-m-d H:i:s',
            $competition->date . ' ' . $competition->time,
            'Asia/Manila'
        );
        
        $endTime = Carbon::parse($history->finished_at, 'Asia/Manila');
        $duration = round($startTime->diffInMinutes($endTime));
        
        if ($duration <= 0) return '0m';
        if ($duration < 60) return $duration . 'm';
        
        $hours = floor($duration / 60);
        $minutes = $duration % 60;
        
        return $minutes === 0 ? $hours . 'h' : $hours . 'h ' . $minutes . 'm';
    }

    private function createCompetitionHistory($competition, $userId)
    {
        try {
            $competition = Competition::with(['problems.problem.testCases'])->find($competition->id);
            $perProblemScores = [];
            $perTestCaseScores = [];
            
            if ($competition && $competition->problems) {
                foreach ($competition->problems as $competitionProblem) {
                    $problemId = $competitionProblem->problem_id;
                    $perProblemScores[$problemId] = 0;
                    
                    $perTestCaseScores[$problemId] = [];
                    if ($competitionProblem->problem && $competitionProblem->problem->testCases) {
                        foreach ($competitionProblem->problem->testCases as $testCase) {
                            $perTestCaseScores[$problemId][$testCase->id] = 0;
                        }
                    }
                }
            }

            CompetitionHistory::updateOrCreate(
                ['competition_id' => $competition->id, 'user_id' => $userId],
                [
                    'submission_count' => 0,
                    'total_score' => 0,
                    'total_alt_attempts' => 0,
                    'per_problem_scores' => $perProblemScores,
                    'per_testcase_scores' => $perTestCaseScores,
                    'finished_at' => null,
                ]
            );

        } catch (\Exception $e) {
            \Log::error("Failed to create competition history for user {$userId} in competition {$competition->id}: " . $e->getMessage());
        }
    }

    private function formatCompetitionAttributes($competition)
    {
        if ($competition->poster) {
            $competition->poster_url = str_starts_with($competition->poster, 'http') 
                ? $competition->poster 
                : asset('storage/'.$competition->poster);
        } else {
            $competition->poster_url = null;
        }
        
        if ($competition->date) {
            if (is_object($competition->date) && method_exists($competition->date, 'format')) {
                $competition->date = $competition->date->format('Y-m-d');
            } else {
                $parsedDate = strtotime($competition->date);
                if ($parsedDate !== false) {
                    $competition->date = date('Y-m-d', $parsedDate);
                }
            }
        }
        
        if ($competition->time) {
            if (str_contains($competition->time, ' ')) {
                $competition->time = date('H:i', strtotime($competition->time));
            } else {
                $competition->time = substr($competition->time, 0, 5);
            }
        }

        return $competition;
    }
}