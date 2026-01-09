<?php

namespace App\Http\Controllers\professor;

use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use App\Models\Competition;
use App\Models\CompetitionHistory;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\File;
use Barryvdh\DomPDF\Facade\Pdf;

class CompetitionParticipantsController extends Controller
{
    public function getCompetition($id)
    {
        try {
            $competition = Competition::findOrFail($id);
            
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

            $participants = $query->orderByDesc('created_at')->get()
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
                            'profile' => $profile,
                            'display_name' => $displayName,
                        ],
                        'status' => $participant->status,
                        'applied_at' => $participant->created_at,
                        'accepted_at' => $participant->decided_at,
                        'certificate' => $participant->certificate,
                        'points' => $history ? $history->total_score : 0,
                        'duration' => $history ? $this->calculateDuration($history) : null,
                        'finished_at' => $history ? $history->finished_at : null,
                    ];
                });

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

    public function acceptParticipant($competitionId, $participantId)
    {
        $validator = Validator::make(['competition_id' => $competitionId, 'participant_id' => $participantId], [
            'competition_id' => 'required|integer|exists:competitions,id',
            'participant_id' => 'required|integer|exists:competition_participants,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'type' => 'validation',
                'message' => 'Invalid participant or competition ID.',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $competition = Competition::findOrFail($competitionId);
            $participant = $competition->participants()->findOrFail($participantId);

            if ($participant->status !== 'pending') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only pending participants can be accepted.',
                    'type' => 'logic'
                ], 400);
            }

            DB::transaction(function () use ($participant, $competitionId) {
                $competition = Competition::with(['problems.problem.testCases'])->find($competitionId);
                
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

                $existingHistory = CompetitionHistory::where('competition_id', $competitionId)
                    ->where('user_id', $participant->user_id)
                    ->first();

                if ($existingHistory) {
                    $existingHistory->update([
                        'submission_count' => 0,
                        'total_score' => 0,
                        'total_alt_attempts' => 0,
                        'per_problem_scores' => $perProblemScores,
                        'per_testcase_scores' => $perTestCaseScores,
                        'finished_at' => null,
                    ]);
                } else {
                    CompetitionHistory::create([
                        'competition_id' => $competitionId,
                        'user_id' => $participant->user_id,
                        'submission_count' => 0,
                        'total_score' => 0,
                        'total_alt_attempts' => 0,
                        'per_problem_scores' => $perProblemScores,
                        'per_testcase_scores' => $perTestCaseScores,
                        'finished_at' => null,
                    ]);
                }

                $participant->update([
                    'status' => 'accepted',
                    'decided_at' => now()
                ]);
            });

            return response()->json([
                'status' => 'success',
                'message' => 'Participant accepted successfully.',
                'data' => $participant
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Participant record not found.',
                'type' => 'not_found'
            ], 404);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to accept participant. Please try again later.',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function declineParticipant($competitionId, $participantId)
    {
        $validator = Validator::make(['competition_id' => $competitionId, 'participant_id' => $participantId], [
            'competition_id' => 'required|integer|exists:competitions,id',
            'participant_id' => 'required|integer|exists:competition_participants,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'type' => 'validation',
                'message' => 'Invalid data provided.',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $competition = Competition::findOrFail($competitionId);
            $participant = $competition->participants()->findOrFail($participantId);

            if ($participant->status !== 'pending') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only pending participants can be declined.',
                    'type' => 'logic'
                ], 400);
            }

            $participant->update([
                'status' => 'declined',
                'decided_at' => now()
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Participant declined successfully.',
                'data' => $participant
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to decline participant.',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function removeParticipant($competitionId, $participantId)
    {
        $validator = Validator::make(['competition_id' => $competitionId, 'participant_id' => $participantId], [
            'competition_id' => 'required|integer|exists:competitions,id',
            'participant_id' => 'required|integer|exists:competition_participants,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'type' => 'validation',
                'message' => 'Invalid data provided.',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $competition = Competition::findOrFail($competitionId);
            $participant = $competition->participants()->findOrFail($participantId);

            if ($participant->status !== 'accepted') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only accepted participants can be removed.',
                    'type' => 'logic'
                ], 400);
            }

            $participant->update([
                'status' => 'removed',
                'decided_at' => now()
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Participant removed successfully.',
                'data' => $participant
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to remove participant',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function uploadCertificate(Request $request, $competitionId, $participantId)
    {
        $validator = Validator::make($request->all(), [
            'certificate' => 'required|file|mimes:pdf|max:5120',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid file. Must be a PDF under 5MB.',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $competition = Competition::findOrFail($competitionId);
            $participant = $competition->participants()->findOrFail($participantId);

            if ($participant->status !== 'accepted') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Certificate can only be uploaded for accepted participants.',
                ], 400);
            }

            if ($request->hasFile('certificate')) {
                if ($participant->certificate) {
                    Storage::disk('public')->delete($participant->certificate);
                    
                    $oldPublicPath = public_path('storage/' . $participant->certificate);
                    if (File::exists($oldPublicPath)) {
                        File::delete($oldPublicPath);
                    }
                }

                $file = $request->file('certificate');
                $certificatePath = $file->store('certificates', 'public');

                try {
                    $sourcePath = Storage::disk('public')->path($certificatePath);
                    $destinationPath = public_path('storage/' . $certificatePath);
                    
                    File::ensureDirectoryExists(dirname($destinationPath));
                    File::copy($sourcePath, $destinationPath);
                } catch (\Exception $copyError) {
                    Log::error('Failed to copy certificate to public directory: ' . $copyError->getMessage());
                }
                $participant->update([
                    'certificate' => $certificatePath
                ]);
            }

            return response()->json([
                'status' => 'success',
                'message' => 'Certificate saved successfully',
                'data' => $participant
            ]);

        } catch (\Exception $e) {
            Log::error("Certificate Upload Error: " . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to save certificate',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function removeCertificate($competitionId, $participantId)
    {
        try {
            $competition = Competition::findOrFail($competitionId);
            $participant = $competition->participants()->findOrFail($participantId);

            if ($participant->certificate) {
                Storage::disk('public')->delete($participant->certificate);
                
                $publicPath = public_path('storage/' . $participant->certificate);
                if (File::exists($publicPath)) {
                    File::delete($publicPath);
                }

                $participant->update([
                    'certificate' => null
                ]);
            }

            return response()->json([
                'status' => 'success',
                'message' => 'Certificate removed successfully',
                'data' => $participant
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to remove certificate',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function getPendingParticipants(Request $request, $id)
    {
        try {
            $competition = Competition::findOrFail($id);
            $search = (string) $request->query('search', '');

            $query = $competition->participants()
                ->where('status', 'pending')
                ->with(['user.profile']);

            if ($search !== '') {
                $query->whereHas('user', function ($q) use ($search) {
                    $q->where('email', 'like', "%{$search}%")
                      ->orWhereHas('profile', function ($profileQuery) use ($search) {
                          $profileQuery->where('first_name', 'like', "%{$search}%")
                                     ->orWhere('last_name', 'like', "%{$search}%");
                      });
                });
            }

            $participants = $query->orderByDesc('created_at')->get()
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
                            'profile' => $profile,
                            'display_name' => $displayName,
                        ],
                        'status' => $participant->status,
                        'applied_at' => $participant->created_at,
                        'accepted_at' => $participant->decided_at,
                        'points' => $history ? $history->total_score : 0,
                        'duration' => $history ? $this->calculateDuration($history) : null,
                        'finished_at' => $history ? $history->finished_at : null,
                    ];
                });

            return response()->json([
                'status' => 'success',
                'message' => 'Pending participants fetched successfully',
                'data' => [
                    'items' => $participants,
                ],
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch pending participants',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function getAcceptedParticipants(Request $request, $id)
    {
        try {
            $competition = Competition::findOrFail($id);
            $search = (string) $request->query('search', '');

            $query = $competition->participants()
                ->where('status', 'accepted')
                ->with(['user.profile']);

            if ($search !== '') {
                $query->whereHas('user', function ($q) use ($search) {
                    $q->where('email', 'like', "%{$search}%")
                      ->orWhereHas('profile', function ($profileQuery) use ($search) {
                          $profileQuery->where('first_name', 'like', "%{$search}%")
                                     ->orWhere('last_name', 'like', "%{$search}%");
                      });
                });
            }

            $participants = $query->orderByDesc('created_at')->get()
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
                            'profile' => $profile,
                            'display_name' => $displayName,
                        ],
                        'status' => $participant->status,
                        'applied_at' => $participant->created_at,
                        'accepted_at' => $participant->decided_at,
                        'points' => $history ? $history->total_score : 0,
                        'duration' => $history ? $this->calculateDuration($history) : null,
                        'finished_at' => $history ? $history->finished_at : null,
                    ];
                });

            return response()->json([
                'status' => 'success',
                'message' => 'Accepted participants fetched successfully',
                'data' => [
                    'items' => $participants,
                ],
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch accepted participants',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function exportParticipantsPdf($competitionId)
    {
        try {
            $competition = Competition::findOrFail($competitionId);
            $participants = $competition->participants()
                ->where('status', 'accepted')
                ->with('user.profile')
                ->get()
                ->map(function ($participant) use ($competitionId) {
                    $history = CompetitionHistory::where('competition_id', $competitionId)
                        ->where('user_id', $participant->user_id)
                        ->first();
                    
                    $profile = $participant->user->profile;
                    $displayName = $profile ? 
                        ($profile->full_name ?: $profile->username ?: $participant->user->email) : 
                        $participant->user->email;

                    return [
                        'name' => $displayName,
                        'email' => $participant->user->email,
                        'points' => $history ? $history->total_score : 0,
                        'duration' => $history ? $this->calculateDuration($history) : 'Not started',
                    ];
                })
                ->sortByDesc('points')
                ->values();

            $pdf = Pdf::loadView('exports.participants-list', [
                'competition' => $competition,
                'participants' => $participants
            ]);

            return $pdf->download("participants_list_{$competition->title}.pdf");

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to export PDF',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    private function calculateDuration($history)
    {
        if (!$history->finished_at) return null;

        $competition = $history->competition;
        $startTime = \Carbon\Carbon::createFromFormat(
            'Y-m-d H:i:s',
            $competition->date->format('Y-m-d') . ' ' . $competition->time,
            'Asia/Manila'
        );
        
        $endTime = \Carbon\Carbon::parse($history->finished_at, 'Asia/Manila');
        $duration = round($startTime->diffInMinutes($endTime));
        
        if ($duration <= 0) return '0m';
        if ($duration < 60) return $duration . 'm';
        
        $hours = floor($duration / 60);
        $minutes = $duration % 60;
        return $minutes === 0 ? $hours . 'h' : $hours . 'h ' . $minutes . 'm';
    }
}