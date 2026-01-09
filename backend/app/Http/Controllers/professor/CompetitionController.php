<?php

namespace App\Http\Controllers\professor;

use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use App\Models\Competition;
use App\Models\Problem;
use App\Models\CompetitionHistory;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\File;
use Carbon\Carbon;

class CompetitionController extends Controller
{
    public function index(Request $request)
    {
        $perPage = (int) $request->query('rows', 12);
        $status = $request->query('status');
        $search = (string) $request->query('search', '');

        $query = Competition::query()->orderByDesc('created_at');

        if ($status) {
            $query->where('status', $status);
        }
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $comps = $query->paginate($perPage);

        if ($comps->count() === 0) {
            return response()->json([
                'status' => 'success',
                'message' => 'Competitions fetched successfully',
                'data' => [
                    'items' => [],
                    'pagination' => [
                        'current_page' => 1,
                        'total_pages' => 1,
                        'total' => 0,
                    ],
                ],
            ]);
        }

        $items = collect($comps->items())->map(function ($c) {
            $c->poster_url = $c->poster ? (str_starts_with($c->poster, 'http') ? $c->poster : asset('storage/'.$c->poster)) : null;
            
            if ($c->date) {
                $c->date = is_a($c->date, Carbon::class) ? $c->date->format('Y-m-d') : date('Y-m-d', strtotime($c->date));
            }
            
            if ($c->time) {
                $c->time = date('H:i', strtotime($c->time));
            }
            
            return $c;
        });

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

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'status' => 'required|in:draft,open,active,completed,cancelled',
            'language_id' => 'required|integer',
            'is_private' => 'required|in:0,1,true,false',
            'is_autoaccept' => 'nullable|in:0,1,true,false',
            'password' => 'required_if:is_private,1,true|string|size:6',
            'date' => 'required|date',
            'time' => 'required|date_format:H:i',
            'duration' => 'required|integer|min:1',
            'total_score' => 'nullable|integer|min:1',
            'poster' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:2048',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'type' => 'validation',
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $competition = new Competition();
            $competition->title = $request->title;
            $competition->description = $request->description;
            $competition->status = $request->status;
            $competition->language_id = $request->language_id;
            $competition->is_private = filter_var($request->is_private, FILTER_VALIDATE_BOOLEAN);
            $competition->is_autoaccept = filter_var($request->is_autoaccept, FILTER_VALIDATE_BOOLEAN);
            $competition->date = $request->date;
            $competition->time = $request->time;
            $competition->duration = $request->duration;
            $competition->total_score = $request->total_score;
            
            if ($competition->is_private && $request->has('password')) {
                $competition->password = Hash::make($request->password);
            }
            
            $startDateTime = Carbon::createFromFormat('Y-m-d H:i', $request->date . ' ' . $request->time, 'Asia/Manila');
            $competition->ended_at = $startDateTime->copy()->addMinutes((int)$request->duration)->format('Y-m-d H:i:s');

            if ($request->hasFile('poster')) {
                $posterPath = $request->file('poster')->store('competitions', 'public');
                $competition->poster = $posterPath;

                try {
                    $sourcePath = Storage::disk('public')->path($posterPath);
                    $destinationPath = public_path('storage/' . $posterPath);
                    File::ensureDirectoryExists(dirname($destinationPath));
                    File::copy($sourcePath, $destinationPath);
                } catch (\Exception $copyError) {
                    \Log::error('Poster copy failed: ' . $copyError->getMessage());
                }
            }

            $competition->no_problems = count($request->problems ?? []);
            $competition->save();

            if ($request->has('problems') && is_array($request->problems) && count($request->problems) > 0) {
                $scorePerProblem = $competition->total_score / count($request->problems);
                foreach ($request->problems as $problemId) {
                    $competition->problems()->create([
                        'problem_id' => $problemId,
                        'difficulty' => 'medium',
                        'problem_score' => $scorePerProblem,
                        'testcase_score' => $scorePerProblem / 3,
                    ]);
                }
            }

            return response()->json([
                'status' => 'success',
                'message' => 'Competition created successfully',
                'data' => $competition
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to create competition',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function getProblems(Request $request)
    {
        try {
            $perPage = (int) $request->query('rows', 50);
            $search = (string) $request->query('search', '');
            $difficulty = $request->query('difficulty');

            $query = Problem::with(['testCases'])->where('status', 'active')->orderByDesc('created_at');

            if ($search !== '') {
                $query->where(function ($q) use ($search) {
                    $q->where('title', 'like', "%{$search}%")
                      ->orWhere('description', 'like', "%{$search}%");
                });
            }

            if ($difficulty) {
                $query->where('difficulty', $difficulty);
            }

            $problems = $query->paginate($perPage);

            $items = collect($problems->items())->map(function ($problem) {
                if (empty($problem->tags) || (is_array($problem->tags) && count($problem->tags) === 0)) {
                    $problem->tags = ['No Tags'];
                }
                
                $problem->testCases = $problem->testCases->filter(function ($testCase) {
                    return !$testCase->is_hidden;
                })->map(function ($testCase) {
                    return (object) [
                        'id' => $testCase->id,
                        'input' => $testCase->input,
                        'output' => $testCase->output,
                        'is_hidden' => $testCase->is_hidden
                    ];
                })->values();
                
                return $problem;
            });

            return response()->json([
                'status' => 'success',
                'message' => 'Problems fetched successfully',
                'data' => [
                    'items' => $items,
                    'pagination' => [
                        'current_page' => $problems->currentPage(),
                        'total_pages' => $problems->lastPage(),
                        'total' => $problems->total(),
                    ],
                ],
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch problems',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function show($id)
    {
        try {
            $competition = Competition::with(['problems'])->findOrFail($id);
            
            if ($competition->poster) {
                $competition->poster_url = str_starts_with($competition->poster, 'http') 
                    ? $competition->poster 
                    : asset('storage/'.$competition->poster);
            }
            
            if ($competition->date) {
                $competition->date = is_a($competition->date, Carbon::class) 
                    ? $competition->date->format('Y-m-d') 
                    : date('Y-m-d', strtotime(str_contains($competition->date, 'T') ? explode('T', $competition->date)[0] : $competition->date));
            }
            
            if ($competition->time) {
                $competition->time = date('H:i', strtotime($competition->time));
            }
            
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

    public function update(Request $request, $id)
    {
        try {
            $competition = Competition::findOrFail($id);
            
            $validator = Validator::make($request->all(), [
                'title' => 'required|string|max:255',
                'description' => 'nullable|string',
                'status' => 'required|in:draft,open,active,completed,cancelled',
                'language_id' => 'required|integer',
                'is_private' => 'required|in:0,1,true,false',
                'is_autoaccept' => 'nullable|in:0,1,true,false',
                'password' => 'required_if:is_private,1,true|nullable|string|size:6',
                'date' => 'required|date',
                'time' => 'required|date_format:H:i',
                'duration' => 'required|integer|min:1',
                'total_score' => 'nullable|integer|min:1',
                'poster' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:2048',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => 'error',
                    'type' => 'validation',
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $updateData = $request->only([
                'title', 'description', 'status', 'date', 'time', 'duration', 'language_id', 'total_score'
            ]);
            
            if ($request->has('is_private')) {
                $updateData['is_private'] = filter_var($request->is_private, FILTER_VALIDATE_BOOLEAN);
            }
            
            if ($request->has('is_autoaccept')) {
                $updateData['is_autoaccept'] = filter_var($request->is_autoaccept, FILTER_VALIDATE_BOOLEAN);
            }
            
            if (isset($updateData['is_private'])) {
                if ($updateData['is_private']) {
                    if ($request->filled('password')) {
                        $updateData['password'] = Hash::make($request->password);
                    }
                } else {
                    $updateData['password'] = null;
                }
            }
            
            if ($request->hasAny(['date', 'time', 'duration'])) {
                $date = $request->date ?? $competition->date;
                $time = $request->time ?? $competition->time;
                $duration = $request->duration ?? $competition->duration;
                
                $startDateTime = Carbon::createFromFormat('Y-m-d H:i', $date . ' ' . $time, 'Asia/Manila');
                $updateData['ended_at'] = $startDateTime->copy()->addMinutes((int)$duration)->format('Y-m-d H:i:s');
            }
            
            $competition->update($updateData);

            if ($request->hasFile('poster')) {
                if ($competition->poster) {
                    if (Storage::disk('public')->exists($competition->poster)) {
                        Storage::disk('public')->delete($competition->poster);
                    }
                    $oldPublicPath = public_path('storage/' . $competition->poster);
                    if (File::exists($oldPublicPath)) {
                        File::delete($oldPublicPath);
                    }
                }
                
                $posterPath = $request->file('poster')->store('competitions', 'public');
                $competition->poster = $posterPath;
                $competition->save();

                try {
                    $sourcePath = Storage::disk('public')->path($posterPath);
                    $destinationPath = public_path('storage/' . $posterPath);
                    File::ensureDirectoryExists(dirname($destinationPath));
                    File::copy($sourcePath, $destinationPath);
                } catch (\Exception $copyError) {
                    \Log::error('Poster copy failed: ' . $copyError->getMessage());
                }
            }

            if ($request->has('problems') && is_array($request->problems)) {
                $competition->problems()->delete();
                $competition->no_problems = count($request->problems);
                $competition->save();
                
                if ($competition->no_problems > 0) {
                    $scorePerProblem = $competition->total_score / $competition->no_problems;
                    foreach ($request->problems as $problemId) {
                        $competition->problems()->create([
                            'problem_id' => $problemId,
                            'difficulty' => 'medium',
                            'problem_score' => $scorePerProblem,
                            'testcase_score' => $scorePerProblem / 3,
                        ]);
                    }
                }
            }

            $competition->load(['problems']);

            return response()->json([
                'status' => 'success',
                'message' => 'Competition updated successfully',
                'data' => $competition
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update competition',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function getParticipants(Request $request, $id)
    {
        try {
            $competition = Competition::findOrFail($id);
            $search = (string) $request->query('search', '');
            $status = $request->query('status');

            $query = $competition->participants()->with(['user.profile']);

            if ($search !== '') {
                $query->whereHas('user', function ($q) use ($search) {
                    $q->where('email', 'like', "%{$search}%")
                      ->orWhereHas('profile', function ($profileQuery) use ($search) {
                          $profileQuery->where('first_name', 'like', "%{$search}%")
                                     ->orWhere('last_name', 'like', "%{$search}%");
                      });
                });
            }

            if ($status) {
                $query->where('status', $status);
            }

            $participants = $query->orderByDesc('created_at')->get();

            return response()->json([
                'status' => 'success',
                'message' => 'Participants fetched successfully',
                'data' => [
                    'items' => $participants,
                ],
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch participants',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function updateParticipant(Request $request, $competitionId, $participantId, $action)
    {
        try {
            $competition = Competition::findOrFail($competitionId);
            $participant = $competition->participants()->findOrFail($participantId);

            if (!in_array($action, ['accept', 'decline', 'remove'])) {
                return response()->json(['status' => 'error', 'message' => 'Invalid action'], 400);
            }

            $statusMap = [
                'accept' => 'accepted',
                'decline' => 'declined',
                'remove' => 'removed'
            ];

            if ($action === 'accept') {
                if ($participant->status !== 'pending') {
                    return response()->json(['status' => 'error', 'message' => 'Only pending participants can be accepted'], 400);
                }

                DB::transaction(function () use ($participant, $competitionId) {
                    $competition = Competition::with(['problems.problem.testCases'])->find($competitionId);
                    
                    $perProblemScores = [];
                    $perTestCaseScores = [];
                    
                    if ($competition && $competition->problems) {
                        foreach ($competition->problems as $cp) {
                            $perProblemScores[$cp->problem_id] = 0;
                            $perTestCaseScores[$cp->problem_id] = [];
                            if ($cp->problem && $cp->problem->testCases) {
                                foreach ($cp->problem->testCases as $tc) {
                                    $perTestCaseScores[$cp->problem_id][$tc->id] = 0;
                                }
                            }
                        }
                    }

                    $historyData = [
                        'submission_count' => 0,
                        'total_score' => 0,
                        'total_alt_attempts' => 0,
                        'per_problem_scores' => $perProblemScores,
                        'per_testcase_scores' => $perTestCaseScores,
                        'finished_at' => null,
                    ];

                    CompetitionHistory::updateOrCreate(
                        ['competition_id' => $competitionId, 'user_id' => $participant->user_id],
                        $historyData
                    );

                    $participant->update([
                        'status' => 'accepted',
                        'decided_at' => now()
                    ]);
                });
            } else {
                $participant->update([
                    'status' => $statusMap[$action],
                    'decided_at' => now()
                ]);
            }

            return response()->json([
                'status' => 'success',
                'message' => "Participant {$action}ed successfully",
                'data' => $participant
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => "Failed to {$action} participant",
                'error' => $e->getMessage()
            ], 500);
        }
    }
}