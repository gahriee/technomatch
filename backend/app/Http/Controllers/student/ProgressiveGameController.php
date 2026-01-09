<?php

namespace App\Http\Controllers\student;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\Problem;
use App\Models\ProgressiveSubmission;
use App\Models\UserProblemProgress;

class ProgressiveGameController extends Controller
{
    public function show($id)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $problem = Problem::where('id', $id)
            ->where('status', 'active')
            ->with(['testCases' => fn($q) => $q->visible()->select(['id','problem_id','input','output','is_hidden'])])
            ->first();

        if (!$problem) {
            return response()->json(['message' => 'Problem not found'], 404);
        }

        return response()->json(['data' => $problem]);
    }

    public function latest($problemId)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $latest = ProgressiveSubmission::byUser($user->id)
            ->byProblem($problemId)
            ->latest()
            ->first();

        return response()->json($latest ?: []);
    }

    public function store(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $validated = $request->validate([
            'problem_id'     => 'required|exists:problems,id',
            'language_id'    => 'required|integer',
            'source_code'    => 'required|string',
            'status'         => 'nullable|string',
            'stdout'         => 'nullable|string',
            'stderr'         => 'nullable|string',
            'execution_time' => 'nullable|numeric',
            'memory_used'    => 'nullable|integer',
        ]);

        $progress = UserProblemProgress::firstOrCreate(
            ['user_id' => $user->id, 'problem_id' => $validated['problem_id']],
            ['status' => 'Attempted']
        );

        if ($progress->status === 'Solved') {
            return response()->json(['message' => 'Problem already solved', 'data' => null], 200);
        }

        $submission = ProgressiveSubmission::create([
            'user_id'        => $user->id,
            'problem_id'     => $validated['problem_id'],
            'language_id'    => $validated['language_id'],
            'source_code'    => $validated['source_code'],
            'status'         => $validated['status'] ?? 'Saved',
            'stdout'         => $validated['stdout'] ?? null,
            'stderr'         => $validated['stderr'] ?? null,
            'execution_time' => $validated['execution_time'] ?? null,
            'memory_used'    => $validated['memory_used'] ?? null,
        ]);

        if ($submission->status === 'Accepted') {
            $progress->update(['status' => 'Solved']);
        } elseif ($progress->status !== 'Solved') {
            $progress->update(['status' => 'Attempted']);
        }

        return response()->json(['data' => $submission], 201);
    }
}