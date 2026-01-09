<?php

namespace App\Http\Controllers\professor;

use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use App\Models\Problem;
use App\Models\TestCase;
use Illuminate\Support\Facades\Cache;

class ProblemManagement extends Controller
{
    private function clearProblemCaches()
    {
        $cacheKeys = Cache::get('cache_keys_problems', []);
        foreach ($cacheKeys as $key) {
            Cache::forget($key);
        }
        Cache::forget('problem_demographics');
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255|unique:problems,title',
            'description' => 'required|string',
            'difficulty' => 'required|in:easy,medium,hard',
            'constraints' => 'nullable|array',
            'tags' => 'nullable|array',
            'status' => 'required|in:active,archived',
            'testCases' => 'required|array|min:1',
            'testCases.*.input' => 'required|string',
            'testCases.*.output' => 'required|string',
            'testCases.*.isHidden' => 'boolean'
        ]);

        $problem = Problem::create(
            collect($validated)
                ->except('testCases')
                ->merge(['user_id' => auth()->id()])
                ->toArray()
        );

        $testCasesData = collect($validated['testCases'])->map(function ($case) {
            return [
                'input' => $case['input'],
                'output' => $case['output'],
                'is_hidden' => $case['isHidden'] ?? false
            ];
        })->toArray();

        $problem->testCases()->createMany($testCasesData);

        $this->clearProblemCaches();

        return response()->json([
            'status' => 'success',
            'message' => 'Problem created successfully',
            'data' => $problem->load('testCases')
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $problem = Problem::findOrFail($id);

        $validated = $request->validate([
            'title' => 'string|max:255|unique:problems,title,' . $id,
            'description' => 'string',
            'difficulty' => 'in:easy,medium,hard',
            'constraints' => 'nullable|array',
            'tags' => 'nullable|array',
            'status' => 'in:active,archived',
            'testCases' => 'nullable|array|min:1',
            'testCases.*.input' => 'required_with:testCases|string',
            'testCases.*.output' => 'required_with:testCases|string',
            'testCases.*.isHidden' => 'boolean'
        ]);

        $problem->update(collect($validated)->except('testCases')->toArray());

        if (isset($validated['testCases'])) {
            $problem->testCases()->delete();

            $testCasesData = collect($validated['testCases'])->map(function ($case) {
                return [
                    'input' => $case['input'],
                    'output' => $case['output'],
                    'is_hidden' => $case['isHidden'] ?? false
                ];
            })->toArray();

            $problem->testCases()->createMany($testCasesData);
        }

        $this->clearProblemCaches();

        return response()->json([
            'status' => 'success',
            'message' => 'Problem updated successfully',
            'data' => $problem->load('testCases')
        ]);
    }

    public function destroy($id)
    {
        Problem::findOrFail($id)->delete();
        $this->clearProblemCaches();

        return response()->json([
            'status' => 'success',
            'message' => 'Problem deleted successfully'
        ]);
    }

    public function index(Request $request)
    {
        $perPage = $request->query('rows', 10);
        $difficulty = (array) $request->query('difficulty', []);
        $status = (array) $request->query('status', []);
        $search = $request->query('search', '');
        $sortBy = $request->query('sort_by', 'id');
        $sortDirection = $request->query('sort_direction', 'asc');

        $cacheKey = 'problems_' . md5(json_encode([
            'perPage' => $perPage,
            'difficulty' => $difficulty,
            'status' => $status,
            'search' => $search,
            'sortBy' => $sortBy,
            'sortDirection' => $sortDirection,
            'page' => $request->query('page', 1)
        ]));

        $cacheKeys = Cache::get('cache_keys_problems', []);
        if (!in_array($cacheKey, $cacheKeys)) {
            $cacheKeys[] = $cacheKey;
            Cache::put('cache_keys_problems', $cacheKeys, 1440);
        }

        return Cache::remember($cacheKey, 300, function () use ($perPage, $difficulty, $status, $search, $sortBy, $sortDirection) {
            $query = Problem::with(['testCases', 'userProfile'])->select('problems.*');

            if (!empty($difficulty)) {
                $query->whereIn('difficulty', $difficulty);
            }

            if (!empty($status)) {
                $query->whereIn('status', $status);
            }

            if ($search) {
                $query->search($search);
            }

            if ($sortBy) {
                $query->orderBy($sortBy, $sortDirection);
            }

            $problems = $query->paginate($perPage);

            return response()->json([
                'status' => 'success',
                'message' => 'Problems fetched successfully',
                'data' => $problems->items(),
                'meta' => [
                    'pagination' => [
                        'current_page' => $problems->currentPage(),
                        'total_pages' => $problems->lastPage(),
                        'total' => $problems->total()
                    ],
                ],
            ]);
        });
    }

    public function demographics()
    {
        return Cache::remember('problem_demographics', 300, function () {
            return response()->json([
                'status' => 'success',
                'message' => 'Demographics fetched successfully',
                'data' => [
                    'total_problems' => Problem::count(),
                    'total_easy' => Problem::where('difficulty', 'easy')->count(),
                    'total_medium' => Problem::where('difficulty', 'medium')->count(),
                    'total_hard' => Problem::where('difficulty', 'hard')->count(),
                    'total_active' => Problem::where('status', 'active')->count(),
                    'total_inactive' => Problem::where('status', 'archived')->count(),
                ],
            ]);
        });
    }

    public function show($id)
    {
        return response()->json([
            'status' => 'success',
            'message' => 'Problem fetched successfully',
            'data' => Problem::with('testCases')->findOrFail($id)
        ]);
    }

    public function activate($id)
    {
        $problem = Problem::findOrFail($id);
        $problem->update(['status' => 'active']);
        $this->clearProblemCaches();

        return response()->json([
            'status' => 'success',
            'message' => 'Problem activated successfully',
            'data' => $problem
        ]);
    }

    public function archive($id)
    {
        $problem = Problem::findOrFail($id);
        $problem->update(['status' => 'archived']);
        $this->clearProblemCaches();

        return response()->json([
            'status' => 'success',
            'message' => 'Problem archived successfully',
            'data' => $problem
        ]);
    }
}