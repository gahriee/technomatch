<?php

namespace App\Http\Controllers\admin;

use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Rank;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

class StaffManagementController extends Controller
{
    private function clearUserCaches()
    {
        $cacheKeys = Cache::get('cache_keys_users', []);
        foreach ($cacheKeys as $key) {
            Cache::forget($key);
        }
        Cache::forget('user_demographics');
        Cache::forget('staff_demographics');
    }

    private function generateAvatar($firstName, $lastName)
    {
        $seeds = ['Explorer', 'Coder', 'Ninja', 'Wizard', 'Pilot', 'Artist', 'Architect', 'Rocket', 'Phoenix', 'Nebula'];
        $randomSeed = $seeds[array_rand($seeds)];
        
        return "https://api.dicebear.com/7.x/avataaars/svg?seed=" . urlencode($randomSeed) . "&backgroundColor=b6e3f4,c0aede,ffdfbf,ffd5dc";
    }
    
    public function getRanks()
    {
        return response()->json([
            'status' => 'success',
            'message' => 'Ranks fetched successfully',
            'data' => Rank::orderBy('order', 'asc')->get(['id', 'title', 'order', 'icon', 'color'])
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email|unique:users,email',
            'password' => 'required|min:8',
            'role' => 'required|in:admin,professor', 
            'first_name' => 'required|string|max:255',
            'last_name' => 'required|string|max:255',
            'username' => 'required|string|unique:user_profiles,username',
            'gender' => 'required|in:male,female',
            'university' => 'required|in:valenzuela,quezon,antipolo,pampanga,nueva_ecija,laguna',
            'avatar' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg|max:2048'
        ]);

        $user = User::create([
            'email' => $validated['email'],
            'password' => bcrypt($validated['password']),
            'role' => $validated['role'],
            'status' => 'active',
            'email_verified_at' => now(),
            'registration_status' => 'completed'
        ]);

        $avatarPath = null;
        if (isset($validated['avatar'])) {
            $avatarPath = $validated['avatar']->store('avatars', 'public');
            try {
                $dest = public_path('storage/' . $avatarPath);
                File::ensureDirectoryExists(dirname($dest));
                File::copy(Storage::disk('public')->path($avatarPath), $dest);
            } catch (\Exception $e) {
                \Log::error('Avatar copy failed: ' . $e->getMessage());
            }
        } else {
            $avatarPath = $this->generateAvatar($validated['first_name'], $validated['last_name']);
        }

        $user->profile()->create([
            'first_name' => $validated['first_name'],
            'last_name' => $validated['last_name'],
            'username' => $validated['username'],
            'gender' => $validated['gender'],
            'university' => $validated['university'],
            'avatar' => $avatarPath
        ]);

        $user->leaderboard()->create([
            'rating' => 1000,
            'points' => 0,
            'rank_order' => 1
        ]);

        $this->clearUserCaches();

        return response()->json([
            'status' => 'success',
            'message' => 'Staff created successfully',
            'data' => $user->load(['profile', 'leaderboard'])
        ], 201);
    }

    public function show($id)
    {
        $user = User::with(['profile', 'leaderboard.rank'])
            ->whereIn('role', ['admin', 'professor'])
            ->findOrFail($id);

        return response()->json([
            'status' => 'success',
            'message' => 'Staff fetched successfully',
            'data' => $user
        ]);
    }

    public function update(Request $request, $id)
    {
        $user = User::whereIn('role', ['admin', 'professor'])->findOrFail($id);

        $validated = $request->validate([
            'email' => 'required|email|unique:users,email,' . $id,
            'role' => 'required|in:admin,professor,student',
            'status' => 'in:active,archived',
            'first_name' => 'required|string|max:255',
            'last_name' => 'required|string|max:255',
            'username' => 'required|string|unique:user_profiles,username,' . $user->profile->id,
            'gender' => 'required|in:male,female',
            'university' => 'required|in:valenzuela,quezon,antipolo,pampanga,nueva_ecija,laguna',
            'avatar' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg|max:2048'
        ]);

        DB::transaction(function () use ($user, $validated, $request) {
            $user->update($request->only(['email', 'role', 'status']));

            if (isset($validated['avatar'])) {
                if ($user->profile->avatar && !preg_match("/^https?:\/\//i", $user->profile->avatar)) {
                    Storage::disk('public')->delete($user->profile->avatar);
                    $oldPublicPath = public_path('storage/' . $user->profile->avatar);
                    if (File::exists($oldPublicPath)) File::delete($oldPublicPath);
                }
                
                $avatarPath = $validated['avatar']->store('avatars', 'public');
                
                try {
                    $dest = public_path('storage/' . $avatarPath);
                    File::ensureDirectoryExists(dirname($dest));
                    File::copy(Storage::disk('public')->path($avatarPath), $dest);
                } catch (\Exception $e) {
                    \Log::error('Avatar update copy failed: ' . $e->getMessage());
                }

                $user->profile->avatar = $avatarPath;
            }

            $user->profile->update($request->only(['first_name', 'last_name', 'username', 'gender', 'university']));

            if (!$user->leaderboard) {
                $user->leaderboard()->create(['rating' => 1000, 'points' => 0, 'rank_order' => 1]);
            }
        });

        $this->clearUserCaches();

        return response()->json([
            'status' => 'success',
            'message' => 'Staff updated successfully',
            'data' => $user->load(['profile', 'leaderboard'])
        ]);
    }

    public function activate($id)
    {
        $user = User::whereIn('role', ['admin', 'professor'])->findOrFail($id);
        $user->update(['status' => 'active']);
        $this->clearUserCaches();
        return response()->json(['status' => 'success', 'message' => 'Staff activated successfully', 'data' => $user]);
    }

    public function archive($id)
    {
        $user = User::whereIn('role', ['admin', 'professor'])->findOrFail($id);
        $user->update(['status' => 'archived']);
        $this->clearUserCaches();
        return response()->json(['status' => 'success', 'message' => 'Staff archived successfully', 'data' => $user]);
    }

    public function destroy($id)
    {
        $user = User::whereIn('role', ['admin', 'professor'])->findOrFail($id);
        
        if ($user->profile && $user->profile->avatar && !preg_match("/^https?:\/\//i", $user->profile->avatar)) {
            Storage::disk('public')->delete($user->profile->avatar);
            $publicPath = public_path('storage/' . $user->profile->avatar);
            if (File::exists($publicPath)) File::delete($publicPath);
        }
        
        $user->delete();
        $this->clearUserCaches();
        return response()->json(['status' => 'success', 'message' => 'Staff deleted successfully']);
    }

    public function index(Request $request)
    {
        $perPage = $request->query('rows', 10);
        $role = $request->query('role', []);
        $status = $request->query('status', []);
        $search = $request->query('search', '');
        $sortBy = $request->query('sort_by', 'id');
        $sortDirection = $request->query('sort_direction', 'asc');

        $cacheKey = 'users_' . md5(json_encode([
            'perPage' => $perPage,
            'role' => $role,
            'status' => $status,
            'search' => $search,
            'sortBy' => $sortBy,
            'sortDirection' => $sortDirection,
            'page' => $request->query('page', 1),
            'auth_id' => auth()->id(),
            'scope' => 'staff'
        ]));

        $cacheKeys = Cache::get('cache_keys_users', []);
        if (!in_array($cacheKey, $cacheKeys)) {
            $cacheKeys[] = $cacheKey;
            Cache::put('cache_keys_users', $cacheKeys, 60 * 24);
        }

        return Cache::remember($cacheKey, 300, function () use ($request, $perPage, $role, $status, $search, $sortBy, $sortDirection) {
            $query = User::with(['profile', 'leaderboard', 'dashboardStats'])
                ->select('users.*')
                ->where('users.id', '!=', auth()->id())
                ->whereIn('role', ['admin', 'professor'])
                ->when(!empty($role), fn($q) => $q->whereIn('role', $role))
                ->when(!empty($status), fn($q) => $q->whereIn('status', $status))
                ->when($search, function ($q) use ($search) {
                    $q->where(function ($sub) use ($search) {
                        $sub->where('email', 'like', "%{$search}%")
                            ->orWhereHas('profile', function ($p) use ($search) {
                                $p->where('first_name', 'like', "%{$search}%")
                                  ->orWhere('last_name', 'like', "%{$search}%")
                                  ->orWhere('username', 'like', "%{$search}%");
                            });
                    });
                });

            if ($sortBy === 'name') {
                $query->join('user_profiles', 'users.id', '=', 'user_profiles.user_id')
                    ->orderBy('user_profiles.first_name', $sortDirection)
                    ->orderBy('user_profiles.last_name', $sortDirection);
            } else {
                $query->orderBy($sortBy, $sortDirection);
            }

            $users = $query->paginate($perPage);

            return response()->json([
                'status' => 'success',
                'message' => 'Staff fetched successfully',
                'data' => [
                    'users' => $users->items(),
                    'pagination' => [
                        'current_page' => $users->currentPage(),
                        'total_pages' => $users->lastPage(),
                        'total' => $users->total()
                    ],
                ],
            ]);
        });
    }

    public function demographics()
    {
        return Cache::remember('staff_demographics', 300, function () {
            $counts = User::selectRaw("
                COUNT(CASE WHEN role = 'admin' THEN 1 END) as admins,
                COUNT(CASE WHEN role = 'professor' THEN 1 END) as professors,
                COUNT(CASE WHEN role IN ('admin', 'professor') AND status = 'active' THEN 1 END) as active,
                COUNT(CASE WHEN role IN ('admin', 'professor') AND status = 'archived' THEN 1 END) as archived
            ")->first();

            return response()->json([
                'status' => 'success',
                'message' => 'Demographics fetched successfully',
                'data' => [
                    'total_users' => $counts->admins + $counts->professors,
                    'total_admins' => $counts->admins,
                    'total_professors' => $counts->professors,
                    'total_active' => $counts->active,
                    'total_archived' => $counts->archived,
                ],
            ]);
        });
    }
}