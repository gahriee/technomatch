<?php

namespace App\Http\Controllers\student;

use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Auth;
use App\Models\Problem;
use App\Models\UserProblemProgress;
use App\Models\ProgressiveSubmission;

class ProgressiveController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthenticated'], 401);
        }

        $query = Problem::select([
                'problems.id',
                'problems.title',
                'problems.difficulty',
                'problems.tags',
                'problems.created_at',
            ])
            ->where('problems.status', 'active')
            ->when($request->query('search'), fn($q, $s) => $q->search($s))
            ->when($request->query('difficulty'), fn($q, $d) => $q->whereIn('problems.difficulty', $d))
            ->when($request->query('tags'), function ($q, $tags) {
                foreach ($tags as $tag) $q->whereJsonContains('problems.tags', $tag);
            })
            ->leftJoin('user_problem_progress', function ($join) use ($user) {
                $join->on('problems.id', '=', 'user_problem_progress.problem_id')
                     ->where('user_problem_progress.user_id', '=', $user->id);
            })
            ->addSelect(['user_problem_progress.status as progress_status'])
            ->when($request->query('progress_status'), function ($q, $statuses) {
                $q->where(function ($subQ) use ($statuses) {
                    foreach ($statuses as $status) {
                        $status === 'Not Attempted' 
                            ? $subQ->orWhereNull('user_problem_progress.status') 
                            : $subQ->orWhere('user_problem_progress.status', $status);
                    }
                });
            });

        $sortMap = [
            'id' => 'problems.id',
            'title' => 'problems.title',
            'difficulty' => 'problems.difficulty',
            'progress_status' => 'user_problem_progress.status',
            'created_at' => 'problems.created_at',
        ];

        $column = $sortMap[$request->query('sort_by')] ?? 'problems.id';
        $direction = $request->query('sort_direction') === 'asc' ? 'asc' : 'desc';

        $problems = $query->orderBy($column, $direction)
            ->paginate((int) $request->query('rows', 10));

        $problems->getCollection()->transform(function ($problem) use ($user) {
            $problem->submission_count = ProgressiveSubmission::getTotalSubmissions($user->id, $problem->id);
            $problem->success_rate = ProgressiveSubmission::calculateSuccessRate($user->id, $problem->id);
            return $problem;
        });

        return response()->json([
            'status' => 'success',
            'data' => $problems->items(),
            'meta' => [
                'pagination' => [
                    'current_page' => $problems->currentPage(),
                    'total_pages' => $problems->lastPage(),
                    'total' => $problems->total(),
                ],
            ],
        ]);
    }

    public function progress(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $total = Problem::where('status', 'active')->count();
        
        $agg = UserProblemProgress::where('user_id', $user->id)
            ->selectRaw('
                SUM(CASE WHEN status = "Solved" THEN 1 ELSE 0 END) as solved,
                SUM(CASE WHEN status = "Attempted" THEN 1 ELSE 0 END) as attempted
            ')
            ->first();

        $solved = (int) ($agg->solved ?? 0);
        $attempted = (int) ($agg->attempted ?? 0);

        return response()->json(['progress' => [
            'solved' => $solved,
            'attempted' => $attempted,
            'not_attempted' => max(0, $total - ($solved + $attempted)),
            'total' => $total,
        ]]);
    }
}