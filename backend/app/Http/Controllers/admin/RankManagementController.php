<?php

namespace App\Http\Controllers\admin;

use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use App\Models\Rank;
use App\Models\UserProfile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\File;

class RankManagementController extends Controller
{
    private function clearRankCaches()
    {
        $cacheKeys = Cache::get('cache_keys_ranks', []);
        foreach ($cacheKeys as $key) {
            Cache::forget($key);
        }
    }

    private function truncateOrderNumbers()
    {
        $ranks = Rank::orderByRank()->get();
        
        foreach ($ranks as $index => $rank) {
            $newOrder = $index + 1;
            if ($rank->order !== $newOrder) {
                $rank->update(['order' => $newOrder]);
            }
        }
    }

    private function handleIconUpload($file)
    {
        $iconPath = $file->store('rank-icons', 'public');
        
        try {
            $sourcePath = Storage::disk('public')->path($iconPath);
            $destinationPath = public_path('storage/' . $iconPath);
            
            File::ensureDirectoryExists(dirname($destinationPath));
            File::copy($sourcePath, $destinationPath);
        } catch (\Exception $e) {
            \Log::error('Failed to copy rank icon: ' . $e->getMessage());
        }

        return $iconPath;
    }

    private function deleteIcon($path)
    {
        if (!$path) return;

        Storage::disk('public')->delete($path);
        
        $publicPath = public_path('storage/' . $path);
        if (File::exists($publicPath)) {
            File::delete($publicPath);
        }
    }

    public function index(Request $request)
    {
        $page = $request->get('page', 1);
        $search = $request->get('search', '');
        $rows = $request->get('rows', 10);
        $sortBy = $request->get('sort_by', 'order');
        $sortDirection = $request->get('sort_direction', 'asc');
        $orderBy = $request->get('order_by', 'order');
        $orderDirection = $request->get('order_direction', 'asc');

        $cacheKey = "ranks_{$page}_{$rows}_{$sortBy}_{$sortDirection}_{$orderBy}_{$orderDirection}_{$search}";
        
        $cacheKeys = Cache::get('cache_keys_ranks', []);
        if (!in_array($cacheKey, $cacheKeys)) {
            $cacheKeys[] = $cacheKey;
            Cache::put('cache_keys_ranks', $cacheKeys, 3600);
        }

        $ranks = Cache::remember($cacheKey, 300, function () use ($search, $sortBy, $sortDirection, $orderBy, $orderDirection, $rows) {
            $query = Rank::withCount('leaderboards');

            if ($search) {
                $query->byTitle($search);
            }

            if ($orderBy === 'order') {
                $query = $orderDirection === 'desc' ? $query->orderByRankDesc() : $query->orderByRank();
            } else {
                $allowedOrderFields = ['id', 'title', 'icon', 'color', 'created_at'];
                if (in_array($orderBy, $allowedOrderFields)) {
                    $query->orderBy($orderBy, $orderDirection);
                } else {
                    $query->orderByRank();
                }
            }

            if ($sortBy && $sortBy !== $orderBy) {
                $allowedSortFields = ['id', 'title', 'order', 'icon', 'color', 'created_at'];
                if (in_array($sortBy, $allowedSortFields)) {
                    $query->orderBy($sortBy, $sortDirection);
                }
            }

            return $query->paginate($rows);
        });

        $ranks->getCollection()->transform(function ($rank) {
            $rank->user_count = $rank->leaderboards_count;
            return $rank;
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Ranks fetched successfully',
            'data' => [
                'ranks' => $ranks->items(),
                'pagination' => [
                    'current_page' => $ranks->currentPage(),
                    'total_pages' => $ranks->lastPage(),
                    'total' => $ranks->total(),
                    'per_page' => $ranks->perPage(),
                    'has_more_pages' => $ranks->hasMorePages()
                ]
            ]
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255|unique:ranks,title',
            'icon' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:2048',
            'color' => 'nullable|string|max:7|regex:/^#[0-9A-Fa-f]{6}$/',
        ]);

        $highestRank = Rank::highest(1)->first();
        $newOrder = $highestRank ? $highestRank->order + 1 : 1;

        $iconPath = null;
        if ($request->hasFile('icon')) {
            $iconPath = $this->handleIconUpload($request->file('icon'));
        }
        
        $rank = Rank::create([
            'title' => $validated['title'],
            'order' => $newOrder,
            'icon' => $iconPath, 
            'color' => $validated['color'] ?? '#4287f5',
        ]);

        $this->clearRankCaches();

        return response()->json([
            'status' => 'success',
            'message' => 'Rank created successfully',
            'data' => $rank
        ], 201);
    }

    public function show($id)
    {
        $rank = Rank::withCount('leaderboards')->findOrFail($id);
        $rank->user_count = $rank->leaderboards_count;

        return response()->json([
            'status' => 'success',
            'message' => 'Rank fetched successfully',
            'data' => $rank
        ]);
    }

    public function update(Request $request, $id)
    {
        $rank = Rank::findOrFail($id);

        $validated = $request->validate([
            'title' => 'required|string|max:255|unique:ranks,title,' . $id,
            'icon' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:2048',
            'color' => 'required|string|max:7|regex:/^#[0-9A-Fa-f]{6}$/',
        ]);

        $updateData = [
            'title' => $validated['title'],
            'color' => $validated['color'],
        ];

        if ($request->hasFile('icon')) {
            $this->deleteIcon($rank->icon);
            $updateData['icon'] = $this->handleIconUpload($request->file('icon'));
        }

        $rank->update($updateData);
        $this->clearRankCaches();

        return response()->json([
            'status' => 'success',
            'message' => 'Rank updated successfully',
            $rank->fresh()->load('leaderboards')
        ]);
    }

    public function destroy($id)
    {
        $rank = Rank::findOrFail($id);

        if (Rank::count() < 2) {
            return response()->json([
                'status' => 'error',
                'message' => 'Cannot delete rank. There must be at least 2 ranks in the system.'
            ], 422);
        }

        if (!$rank->isHighest()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Only the highest rank can be deleted'
            ], 422);
        }

        try {
            DB::beginTransaction();

            $usersWithRank = $rank->userProfiles()->get();
            $userCount = $usersWithRank->count();

            $nextRank = Rank::where('order', '<', $rank->order)
                            ->orderBy('order', 'desc')
                            ->first();

            if ($userCount > 0 && $nextRank) {
                foreach ($usersWithRank as $userProfile) {
                    $userProfile->leaderboard()->update(['rank_order' => $nextRank->order]);
                }
            }
            
            $this->deleteIcon($rank->icon);
            $rank->delete();
            $this->truncateOrderNumbers();

            DB::commit();
            $this->clearRankCaches();

            return response()->json([
                'status' => 'success',
                'message' => $userCount > 0 
                    ? "Rank deleted successfully. {$userCount} users moved to the next lower rank."
                    : "Rank deleted successfully."
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to delete rank: ' . $e->getMessage()
            ], 500);
        }
    }

    public function getRanks()
    {
        $ranks = Rank::orderByRank()->get(['id', 'title', 'order', 'icon', 'color']);
        
        return response()->json([
            'status' => 'success',
            'message' => 'Ranks fetched successfully',
            'data' => $ranks
        ]);
    }

    public function search(Request $request)
    {
        $search = $request->get('search', '');
        
        if (empty($search)) {
            return response()->json([
                'status' => 'success',
                'message' => 'Please provide a search term',
                'data' => []
            ]);
        }

        $ranks = Rank::byTitle($search)
                    ->orderByRank()
                    ->limit(10)
                    ->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Search results fetched successfully',
            'data' => $ranks
        ]);
    }

    public function byOrderRange(Request $request)
    {
        $minOrder = $request->get('min_order', 1);
        $maxOrder = $request->get('max_order', 100);
        
        $ranks = Rank::orderRange($minOrder, $maxOrder)
                    ->orderByRank()
                    ->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Ranks by order range fetched successfully',
            'data' => $ranks
        ]);
    }

    public function highest(Request $request)
    {
        $limit = $request->get('limit', 5);
        $ranks = Rank::highest($limit)->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Highest ranks fetched successfully',
            'data' => $ranks
        ]);
    }

    public function lowest(Request $request)
    {
        $limit = $request->get('limit', 5);
        $ranks = Rank::lowest($limit)->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Lowest ranks fetched successfully',
            'data' => $ranks
        ]);
    }

    public function reorder(Request $request)
    {
        $validated = $request->validate([
            'ranks' => 'required|array',
            'ranks.*.id' => 'required|integer|exists:ranks,id',
            'ranks.*.order' => 'required|integer|min:1',
        ]);

        try {
            DB::beginTransaction();

            foreach ($validated['ranks'] as $rankData) {
                Rank::where('id', $rankData['id'])
                    ->update(['order' => $rankData['order']]);
            }

            DB::commit();
            $this->clearRankCaches();

            return response()->json([
                'status' => 'success',
                'message' => 'Ranks reordered successfully'
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to reorder ranks'
            ], 500);
        }
    }

    public function export(Request $request)
    {
        $format = $request->get('format', 'json');
        
        $ranks = Rank::withCount('leaderboards')
                    ->orderBy('order', 'asc')
                    ->get();

        $ranks->transform(function ($rank) {
            $rank->user_count = $rank->leaderboards_count;
            return $rank;
        });

        if ($format === 'csv') {
            return response()->json([
                'status' => 'success',
                'message' => 'CSV export not implemented yet',
                'data' => $ranks
            ]);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Ranks exported successfully',
            'data' => $ranks
        ]);
    }
}