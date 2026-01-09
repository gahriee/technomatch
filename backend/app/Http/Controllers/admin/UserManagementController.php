<?php

namespace App\Http\Controllers\admin;

use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Rank;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use PhpOffice\PhpSpreadsheet\IOFactory;
use Illuminate\Support\Facades\File; 

class UserManagementController extends Controller
{
    private function clearUserCaches()
    {
        $cacheKeys = Cache::get('cache_keys_users', []);
        foreach ($cacheKeys as $key) {
            Cache::forget($key);
        }
        Cache::forget('user_demographics');
        Cache::forget('student_demographics');
    }

    private function getRankOrderFromTitle($rankTitle)
    {
        $rank = Rank::where('title', $rankTitle)->first();
        return $rank ? $rank->order : null;
    }

    public function getRanks()
    {
        $ranks = Rank::orderBy('order', 'asc')->get(['id', 'title', 'order', 'icon', 'color']);
        
        return response()->json([
            'status' => 'success',
            'message' => 'Ranks fetched successfully',
            'data' => $ranks
        ]);
    }
    
    public function store(Request $request)
    {
        $campusList = 'valenzuela,quezon,antipolo,pampanga,nueva_ecija,laguna';
        
        $validated = $request->validate([
            'email' => 'required|email|unique:users,email',
            'password' => 'required|min:8',
            'first_name' => 'required|string|max:255',
            'last_name' => 'required|string|max:255',
            'username' => 'required|string|unique:user_profiles,username',
            'gender' => 'required|in:male,female',
            'bio' => 'nullable|string',
            'university' => 'nullable|in:' . $campusList,
            'rank' => 'required|string',
            'points' => 'required|integer|min:0|max:100',
            'avatar' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg|max:2048' 
        ]);
        
        $user = User::create([
            'email' => $validated['email'],
            'password' => bcrypt('OLFU-ANT-' . strtoupper($validated['last_name'])),
            'role' => 'student',
            'status' => 'active',
            'email_verified_at' => now(),
            'registration_status' => 'completed'
        ]);
        
        $avatarPath = null;
        if (isset($validated['avatar'])) {
            $avatarPath = $validated['avatar']->store('avatars', 'public');

            try {
                $sourcePath = Storage::disk('public')->path($avatarPath);
                $destinationPath = public_path('storage/' . $avatarPath);
                
                File::ensureDirectoryExists(dirname($destinationPath));
                File::copy($sourcePath, $destinationPath);
            } catch (\Exception $copyError) {
                \Log::error('Failed to copy avatar to public directory: ' . $copyError->getMessage());
            }

        } else {
            $avatarPath = $this->generateAvatar($validated['first_name'], $validated['last_name']);
        }

        $user->profile()->create([
            'first_name' => $validated['first_name'],
            'last_name' => $validated['last_name'],
            'username' => $validated['username'],
            'gender' => $validated['gender'],
            'bio' => $validated['bio'] ?? null,
            'university' => $validated['university'] ?? null,
            'avatar' => $avatarPath
        ]);

        $rankOrder = $this->getRankOrderFromTitle($validated['rank']);
        
        $user->leaderboard()->create([
            'rating' => 1000,
            'points' => $validated['points'],
            'rank_order' => $rankOrder
        ]);

        $user->dashboardStats()->create([
            'problems_solved' => 0,
            'solved_this_week' => 0,
            'win_rate' => 0.00,
            'win_rate_change' => 0.00,
            'ranked_wins' => 0,
            'ranked_losses' => 0,
            'ranked_matches' => 0,
            'br_firsts' => 0,
            'br_seconds' => 0,
            'br_thirds' => 0,
            'br_matches' => 0,
        ]);
        
        $this->clearUserCaches();
        
        return response()->json([
            'status' => 'success',
            'message' => 'User created successfully',
            'data' => $user->load(['profile', 'leaderboard', 'dashboardStats'])
        ], 201);
    }
    
    public function show($id)
    {
        $user = User::with(['profile', 'leaderboard.rank'])->findOrFail($id);
        
        return response()->json([
            'status' => 'success',
            'message' => 'User fetched successfully',
            'data' => $user
        ]);
    }

    public function update(Request $request, $id)
    {
        $user = User::findOrFail($id);
        $campusList = 'valenzuela,quezon,antipolo,pampanga,nueva_ecija,laguna';
        
        $validated = $request->validate([
            'email' => 'required|email|unique:users,email,' . $id,
            'status' => 'in:active,archived',
            'first_name' => 'required|string|max:255',
            'last_name' => 'required|string|max:255',
            'username' => 'nullable|string|unique:user_profiles,username,' . $user->profile->id,
            'gender' => 'nullable|in:male,female',
            'bio' => 'nullable|string',
            'university' => 'nullable|in:' . $campusList,
            'rank' => 'required|string',
            'points' => 'required|integer|min:0|max:100',
            'avatar' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg|max:2048',
            'role' => 'required|in:admin,professor,student', 
        ]);
        
        \DB::transaction(function () use ($user, $validated) {
            if (isset($validated['email'])) $user->email = $validated['email'];
            
            if (isset($validated['role'])) {
                $user->role = $validated['role'];
            }
            
            if (isset($validated['status'])) $user->status = $validated['status'];
            
            $user->save();
            
            if (isset($validated['avatar'])) {
                if ($user->profile->avatar) {
                    if (!preg_match("/^https?:\/\//i", $user->profile->avatar)) {
                        Storage::disk('public')->delete($user->profile->avatar);
                        
                        $oldPublicPath = public_path('storage/' . $user->profile->avatar);
                        if (File::exists($oldPublicPath)) {
                            File::delete($oldPublicPath);
                        }
                    }
                }
                
                $avatarPath = $validated['avatar']->store('avatars', 'public');
                
                try {
                    $sourcePath = Storage::disk('public')->path($avatarPath);
                    $destinationPath = public_path('storage/' . $avatarPath);
                    
                    File::ensureDirectoryExists(dirname($destinationPath));
                    File::copy($sourcePath, $destinationPath);
                } catch (\Exception $copyError) {
                    \Log::error('Failed to copy updated avatar to public directory: ' . $copyError->getMessage());
                }

                $user->profile->avatar = $avatarPath;
            }

          
            if (array_key_exists('first_name', $validated)) $user->profile->first_name = $validated['first_name'];
            if (array_key_exists('last_name', $validated)) $user->profile->last_name = $validated['last_name'];
            if (array_key_exists('username', $validated)) $user->profile->username = $validated['username'];
            if (array_key_exists('gender', $validated)) $user->profile->gender = $validated['gender'];
            if (array_key_exists('bio', $validated)) $user->profile->bio = $validated['bio'];
            if (array_key_exists('university', $validated)) $user->profile->university = $validated['university'];
            
            $user->profile->save();

            if ($user->leaderboard) {
                if (isset($validated['points'])) {
                    $user->leaderboard->points = $validated['points'];
                }
                if (isset($validated['rank'])) {
                    $user->leaderboard->rank_order = $this->getRankOrderFromTitle($validated['rank']);
                }
                $user->leaderboard->save();
            }

            if (!$user->dashboardStats) {
                $user->dashboardStats()->create([
                    'problems_solved' => 0,
                    'solved_this_week' => 0,
                    'win_rate' => 0.00,
                    'win_rate_change' => 0.00,
                    'ranked_wins' => 0,
                    'ranked_losses' => 0,
                    'ranked_matches' => 0,
                    'br_firsts' => 0,
                    'br_seconds' => 0,
                    'br_thirds' => 0,
                    'br_matches' => 0,
                ]);
            }
        });
        
        $this->clearUserCaches();
        
        return response()->json([
            'status' => 'success',
            'message' => 'User updated successfully',
            'data' => $user->load(['profile', 'leaderboard', 'dashboardStats'])
        ]);
    }

    public function activate($id)
    {
        $user = User::findOrFail($id);
        $user->update(['status' => 'active']);
        $this->clearUserCaches();
        
        return response()->json([
            'status' => 'success',
            'message' => 'User activated successfully',
            'data' => $user
        ]);
    }

    public function archive($id)
    {
        $user = User::findOrFail($id);
        $user->update(['status' => 'archived']);
        $this->clearUserCaches();
        
        return response()->json([
            'status' => 'success',
            'message' => 'User archived successfully',
            'data' => $user
        ]);
    }

    public function destroy($id)
    {
        $user = User::findOrFail($id);

        if ($user->profile && $user->profile->avatar) {
            if (!preg_match("/^https?:\/\//i", $user->profile->avatar)) {
                Storage::disk('public')->delete($user->profile->avatar);
                
                $oldPublicPath = public_path('storage/' . $user->profile->avatar);
                if (File::exists($oldPublicPath)) {
                    File::delete($oldPublicPath);
                }
            }
        }
        
        $user->delete();
        $this->clearUserCaches();
        
        return response()->json([
            'status' => 'success',
            'message' => 'User deleted successfully'
        ]);
    }
    
    public function index(Request $request)
    {
        $perPage = $request->query('rows', 10);
        $status = $request->query('status', []);
        $search = $request->query('search', '');
        $sortBy = $request->query('sort_by', 'id');
        $sortDirection = $request->query('sort_direction', 'asc');
        
        $cacheKey = 'users_' . md5(json_encode([
            'perPage' => $perPage,
            'status' => $status,
            'search' => $search,
            'sortBy' => $sortBy,
            'sortDirection' => $sortDirection,
            'page' => $request->query('page', 1),
            'auth_id' => auth()->id(),
            'scope' => 'students'
        ]));
        
        $cacheKeys = Cache::get('cache_keys_users', []);
        if (!in_array($cacheKey, $cacheKeys)) {
            $cacheKeys[] = $cacheKey;
            Cache::put('cache_keys_users', $cacheKeys, 60 * 24);
        }
        
        return Cache::remember($cacheKey, 300, function () use ($request, $perPage, $status, $search, $sortBy, $sortDirection) {
            $query = User::with(['profile', 'leaderboard', 'dashboardStats'])->select('users.*');

            $query->where('users.id', '!=', auth()->id());
            $query->where('role', 'student');

            if (!empty($status)) {
                $query->whereIn('status', $status);
            }

            if ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('email', 'like', "%{$search}%")
                    ->orWhereHas('profile', function ($q2) use ($search) {
                        $q2->where('first_name', 'like', "%{$search}%")
                            ->orWhere('last_name', 'like', "%{$search}%")
                            ->orWhere('username', 'like', "%{$search}%");
                    });
                });
            }

            if ($sortBy) {
                if ($sortBy === 'name') {
                    $query->join('user_profiles', 'users.id', '=', 'user_profiles.user_id')
                        ->orderBy('user_profiles.first_name', $sortDirection)
                        ->orderBy('user_profiles.last_name', $sortDirection);
                } else {
                    $query->orderBy($sortBy, $sortDirection);
                }
            }

            $users = $query->paginate($perPage);

            return response()->json([
                'status' => 'success',
                'message' => 'Users fetched successfully',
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
        return Cache::remember('student_demographics', 300, function () {
            $totalStudents = User::where('role', 'student')->count();
            $totalActive = User::where('role', 'student')->where('status', 'active')->count();
            $totalArchived = User::where('role', 'student')->where('status', 'archived')->count();

            return response()->json([
                'status' => 'success',
                'message' => 'Demographics fetched successfully',
                'data' => [
                    'total_students' => $totalStudents,
                    'total_active' => $totalActive,
                    'total_archived' => $totalArchived,
                ],
            ]);
        });
    }

    public function import(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'file' => 'required|file|mimes:xlsx,xls,csv|max:10240' 
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid file. Please upload a valid Excel file (.xlsx, .xls) or CSV file.',
                'errors' => $validator->errors()
            ], 400);
        }

        try {
            $file = $request->file('file');
            $spreadsheet = IOFactory::load($file->getPathname());
            $worksheet = $spreadsheet->getActiveSheet();
            $rows = $worksheet->toArray();

            if (count($rows) < 2) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Excel file must contain at least a header row and one data row.'
                ], 400);
            }

            $headers = array_map('strtolower', array_map('trim', $rows[0]));
            $requiredColumns = ['email', 'first_name', 'last_name'];
            
            $missingColumns = array_diff($requiredColumns, $headers);
            if (!empty($missingColumns)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Missing required columns: ' . implode(', ', $missingColumns)
                ], 400);
            }

            $columnMap = array_flip($headers);
            $importedCount = 0;

            $existingEmails = User::pluck('email')->toArray();
            $existingUsernames = DB::table('user_profiles')->whereNotNull('username')->pluck('username')->toArray();
            $existingRanks = Rank::pluck('title')->toArray();
            $validCampuses = ['valenzuela', 'quezon', 'antipolo', 'pampanga', 'nueva_ecija', 'laguna'];

            $validationErrors = [];
            $dataRows = [];
            
            for ($i = 1; $i < count($rows); $i++) {
                $row = $rows[$i];
                
                if (empty(array_filter($row))) {
                    continue;
                }

                $email = trim($row[$columnMap['email']] ?? '');
                $firstName = trim($row[$columnMap['first_name']] ?? '');
                $lastName = trim($row[$columnMap['last_name']] ?? '');
                $username = isset($columnMap['username']) ? trim($row[$columnMap['username']] ?? '') : '';
                $gender = isset($columnMap['gender']) ? strtolower(trim($row[$columnMap['gender']] ?? '')) : '';
                $bio = isset($columnMap['bio']) ? trim($row[$columnMap['bio']] ?? '') : '';
                $university = isset($columnMap['university']) ? strtolower(trim($row[$columnMap['university']] ?? '')) : ''; 
                $rankTitle = isset($columnMap['rank']) ? trim($row[$columnMap['rank']] ?? '') : '';
                $points = isset($columnMap['points']) ? (int)($row[$columnMap['points']] ?? 0) : 0;

                if (empty($email) || empty($firstName) || empty($lastName)) {
                    $validationErrors[] = "Row " . ($i + 1) . ": Missing required fields (email, first_name, last_name)";
                    continue;
                }

                if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                    $validationErrors[] = "Row " . ($i + 1) . ": Invalid email format";
                    continue;
                }

                if (in_array($email, $existingEmails)) {
                    $validationErrors[] = "Row " . ($i + 1) . ": Email '$email' already exists";
                    continue;
                }

                if (!empty($username) && in_array($username, $existingUsernames)) {
                    $validationErrors[] = "Row " . ($i + 1) . ": Username '$username' already exists";
                    continue;
                }

                if (!empty($gender) && !in_array($gender, ['male', 'female'])) {
                    $validationErrors[] = "Row " . ($i + 1) . ": Gender must be 'male' or 'female'";
                    continue;
                }
                
                if (!empty($university) && !in_array($university, $validCampuses)) {
                    $validationErrors[] = "Row " . ($i + 1) . ": University/Campus '$university' is invalid. Valid options: " . implode(', ', $validCampuses);
                    continue;
                }

                if (!empty($rankTitle) && !in_array($rankTitle, $existingRanks)) {
                    $validationErrors[] = "Row " . ($i + 1) . ": Rank '$rankTitle' does not exist in the system";
                    continue;
                }

                if ($points < 0 || $points > 100) {
                    $validationErrors[] = "Row " . ($i + 1) . ": Points must be between 0 and 100";
                    continue;
                }

                $existingEmails[] = $email;
                if (!empty($username)) {
                    $existingUsernames[] = $username;
                }

                $dataRows[] = [
                    'email' => $email,
                    'firstName' => $firstName,
                    'lastName' => $lastName,
                    'username' => $username,
                    'gender' => $gender,
                    'bio' => $bio,
                    'university' => $university,
                    'rankTitle' => $rankTitle,
                    'points' => $points,
                ];
            }

            if (!empty($validationErrors)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Import validation failed',
                    'data' => [
                        'errors' => $validationErrors,
                        'total_rows' => count($rows) - 1,
                        'valid_rows' => count($dataRows),
                        'invalid_rows' => count($validationErrors)
                    ]
                ], 400);
            }

            if (empty($dataRows)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'No valid data rows found to import'
                ], 400);
            }

            DB::beginTransaction();

            try {
                foreach ($dataRows as $rowData) {
                    $email = $rowData['email'];
                    $firstName = $rowData['firstName'];
                    $lastName = $rowData['lastName'];
                    $username = $rowData['username'];
                    $gender = $rowData['gender'];
                    $bio = $rowData['bio'];
                    $university = $rowData['university'];
                    $rankTitle = $rowData['rankTitle'];
                    $points = $rowData['points'];

                    if (empty($rankTitle)) {
                        $rank = Rank::orderBy('order', 'asc')->first(); 
                        $rankOrder = $rank ? $rank->order : null;
                    } else {
                        $rank = Rank::where('title', $rankTitle)->first();
                        $rankOrder = $rank ? $rank->order : null;
                    }

                    if ($points <= 0 || $points > 100) {
                        $points = 0; 
                    }

                    $user = User::create([
                        'email' => $email,
                        'password' => bcrypt('OLFU-ANT-' . strtoupper($lastName)), 
                        'role' => 'student',
                        'status' => 'active',
                        'email_verified_at' => now(),
                        'registration_status' => 'completed'
                    ]);

                    $avatarPath = $this->generateAvatar($firstName, $lastName); 

                    $user->profile()->create([
                        'first_name' => $firstName,
                        'last_name' => $lastName,
                        'username' => $username ?: null,
                        'gender' => $gender ?: null,
                        'bio' => $bio ?: null,
                        'university' => $university ?: null,
                        'avatar' => $avatarPath,
                    ]);

                    $user->leaderboard()->create([
                        'rating' => 1000, 
                        'points' => $points,
                        'rank_order' => $rankOrder
                    ]);

                    $user->dashboardStats()->create([
                        'problems_solved' => 0,
                        'solved_this_week' => 0,
                        'win_rate' => 0.00,
                        'win_rate_change' => 0.00,
                        'ranked_wins' => 0,
                        'ranked_losses' => 0,
                        'ranked_matches' => 0,
                        'br_firsts' => 0,
                        'br_seconds' => 0,
                        'br_thirds' => 0,
                        'br_matches' => 0,
                    ]);

                    $importedCount++;
                }

                DB::commit();
                
                $this->clearUserCaches();

                return response()->json([
                    'status' => 'success',
                    'message' => 'Import completed successfully',
                    'data' => [
                        'imported_count' => $importedCount,
                        'total_rows' => count($dataRows)
                    ]
                ]);

            } catch (\Exception $e) {
                DB::rollback();
                return response()->json([
                    'status' => 'error',
                    'message' => 'Import failed: ' . $e->getMessage()
                ], 500);
            }

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to process Excel file: ' . $e->getMessage()
            ], 500);
        }
    }

    private function generateAvatar($firstName, $lastName)
    {
        $seeds = ['Explorer', 'Coder', 'Ninja', 'Wizard', 'Pilot', 'Artist', 'Architect', 'Rocket', 'Phoenix', 'Nebula'];
        $randomSeed = $seeds[array_rand($seeds)];
        
        $dicebearUrl = "https://api.dicebear.com/7.x/avataaars/svg?seed=" . urlencode($randomSeed) . "&backgroundColor=b6e3f4,c0aede,ffdfbf,ffd5dc";
        
        return $dicebearUrl;
    }

    public function downloadTemplate()
    {
        try {
            $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
            $sheet = $spreadsheet->getActiveSheet();
            
            $headers = [
                'email', 'first_name', 'last_name'
            ];
            
            $sheet->fromArray($headers, null, 'A1');
            
            $sampleData = [
                ['john.doe@example.com', 'John', 'Doe'],
                ['jane.smith@example.com', 'Jane', 'Smith'],
                ['mike.johnson@example.com', 'Mike', 'Johnson']
            ];
            
            $sheet->fromArray($sampleData, null, 'A2');
            
            $headerStyle = [
                'font' => ['bold' => true],
                'fill' => [
                    'fillType' => \PhpOffice\PhpSpreadsheet\Style\Fill::FILL_SOLID,
                    'startColor' => ['rgb' => 'E3F2FD']
                ]
            ];
            $sheet->getStyle('A1:I1')->applyFromArray($headerStyle);
            
            foreach (range('A', 'I') as $column) {
                $sheet->getColumnDimension($column)->setAutoSize(true);
            }
            
            $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
            
            $filename = 'user_import_template.xlsx';
            
            return response()->streamDownload(function () use ($writer) {
                $writer->save('php://output');
            }, $filename, [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'Content-Disposition' => 'attachment; filename="' . $filename . '"'
            ]);
            
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to generate template: ' . $e->getMessage()
            ], 500);
        }
    }
}