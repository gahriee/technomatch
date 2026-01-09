<?php

namespace App\Http\Controllers\admin;

use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use App\Models\Season;

class SeasonManagementController extends Controller
{
    public function index(Request $request)
    {
        $perPage = (int) $request->query('rows', 10);
        $search = $request->query('search', '');
        $status = $request->query('status', []);
        $sortBy = $request->query('sort_by', 'starts_at');
        $sortDirection = $request->query('sort_direction', 'desc');

        $query = Season::query();

        if ($search) {
            $query->where('name', 'like', "%{$search}%");
        }

        if (!empty($status)) {
            $query->where(function ($q) use ($status) {
                foreach ($status as $s) {
                    if ($s === 'active') {
                        $q->orWhere(function ($q2) {
                            $q2->where('starts_at', '<=', now())
                               ->where(function ($q3) {
                                   $q3->whereNull('ends_at')
                                      ->orWhere('ends_at', '>', now());
                               });
                        });
                    } elseif ($s === 'upcoming') {
                        $q->orWhere('starts_at', '>', now());
                    } elseif ($s === 'ended') {
                        $q->orWhereNotNull('ends_at')->where('ends_at', '<', now());
                    }
                }
            });
        }

        if ($sortBy) {
            $query->orderBy($sortBy, $sortDirection);
        }

        $seasons = $query->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'message' => 'Seasons fetched successfully',
            'data' => [
                'seasons' => $seasons->items(),
                'pagination' => [
                    'current_page' => $seasons->currentPage(),
                    'total_pages' => $seasons->lastPage(),
                    'total' => $seasons->total(),
                ],
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'starts_at' => 'required|date',
            'ends_at' => 'nullable|date|after:starts_at',
        ]);

        $season = Season::create($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Season created successfully',
            'data' => $season,
        ], 201);
    }

    public function show($id)
    {
        $season = Season::findOrFail($id);

        return response()->json([
            'status' => 'success',
            'message' => 'Season fetched successfully',
            'data' => $season,
        ]);
    }

    public function update(Request $request, $id)
    {
        $season = Season::findOrFail($id);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'starts_at' => 'required|date',
            'ends_at' => 'nullable|date|after:starts_at',
        ]);

        $season->update($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Season updated successfully',
            'data' => $season,
        ]);
    }

    public function destroy($id)
    {
        $season = Season::findOrFail($id);
        $season->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Season deleted successfully',
        ]);
    }
}


