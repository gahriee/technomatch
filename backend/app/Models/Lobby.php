<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;
use App\Models\RankedSubmission;


class Lobby extends Model
{
    use HasFactory;

    protected $table = 'lobbies';

    protected $fillable = [
        'match_request_id',
        'player1_id',
        'player2_id',
        'status',
        'start_time',
        'end_time',
        'player1_response',
        'player2_response',
    ];

    protected $casts = [
        'start_time' => 'datetime',
        'end_time' => 'datetime',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    // Status constants
    const STATUS_WAITING = 'waiting';
    const STATUS_CANCELLED = 'cancelled';
    const STATUS_EXPIRED = 'expired';
    const STATUS_READY = 'started';
    const STATUS_FINISHED = 'finished';

    /**
     * Get the match request that owns the lobby.
     */
    public function matchRequest(): BelongsTo
    {
        return $this->belongsTo(MatchRequest::class);
    }

    /**
     * Get the first player in the lobby.
     */
    public function player1(): BelongsTo
    {
        return $this->belongsTo(User::class, 'player1_id');
    }

    /**
     * Get the second player in the lobby.
     */
    public function player2(): BelongsTo
    {
        return $this->belongsTo(User::class, 'player2_id');
    }

    /**
     * Scope to get waiting lobbies.
     */
    public function scopeWaiting($query)
    {
        return $query->where('status', self::STATUS_WAITING);
    }

    /**
     * Scope to get cancelled lobbies.
     */
    public function scopeCancelled($query)
    {
        return $query->where('status', self::STATUS_CANCELLED);
    }

    /**
     * Scope to get expired lobbies.
     */
    public function scopeExpired($query)
    {
        return $query->where('status', self::STATUS_EXPIRED);
    }

    /**
     * Scope to get ready lobbies.
     */
    public function scopeReady($query)
    {
        return $query->where('status', self::STATUS_READY);
    }

    /**
     * Scope to get active lobbies (waiting or ready).
     */
    public function scopeActive($query)
    {
        return $query->whereIn('status', [self::STATUS_WAITING, self::STATUS_READY]);
    }

    /**
     * Scope to get lobbies where user is player1.
     */
    public function scopeWherePlayer1($query, $userId)
    {
        return $query->where('player1_id', $userId);
    }

    /**
     * Scope to get lobbies where user is player2.
     */
    public function scopeWherePlayer2($query, $userId)
    {
        return $query->where('player2_id', $userId);
    }

    /**
     * Scope to get lobbies involving a specific user.
     */
    public function scopeInvolvingUser($query, $userId)
    {
        return $query->where(function ($q) use ($userId) {
            $q->where('player1_id', $userId)
              ->orWhere('player2_id', $userId);
        });
    }

    /**
     * Scope to get lobbies that have started.
     */
    public function scopeStarted($query)
    {
        return $query->whereNotNull('start_time');
    }

    /**
     * Scope to get lobbies that have ended.
     */
    public function scopeEnded($query)
    {
        return $query->whereNotNull('end_time');
    }

    /**
     * Check if the lobby is waiting.
     */
    public function isWaiting(): bool
    {
        return $this->status === self::STATUS_WAITING;
    }

    /**
     * Check if the lobby is cancelled.
     */
    public function isCancelled(): bool
    {
        return $this->status === self::STATUS_CANCELLED;
    }

    /**
     * Check if the lobby is expired.
     */
    public function isExpired(): bool
    {
        return $this->status === self::STATUS_EXPIRED;
    }

    /**
     * Check if the lobby is ready.
     */
    public function isReady(): bool
    {
        return $this->status === self::STATUS_READY;
    }

    /**
     * Check if the lobby is active (waiting or ready).
     */
    public function isActive(): bool
    {
        return in_array($this->status, [self::STATUS_WAITING, self::STATUS_READY]);
    }

    /**
     * Check if a user is in this lobby.
     */
    public function hasUser($userId): bool
    {
        return $this->player1_id === $userId || $this->player2_id === $userId;
    }

    /**
     * Get the other player in the lobby.
     */
    public function getOtherPlayer($userId): ?User
    {
        if ($this->player1_id === $userId) {
            return $this->player2;
        } elseif ($this->player2_id === $userId) {
            return $this->player1;
        }
        
        return null;
    }

    /**
     * Check if the lobby has started.
     */
    public function hasStarted(): bool
    {
        return !is_null($this->start_time);
    }

    /**
     * Check if the lobby has ended.
     */
    public function hasEnded(): bool
    {
        return !is_null($this->end_time);
    }

    /**
     * Get the duration of the lobby.
     */
    public function getDuration(): ?int
    {
        if ($this->start_time && $this->end_time) {
            return $this->start_time->diffInSeconds($this->end_time);
        }
        
        return null;
    }

    /**
     * Start the lobby.
     */
    public function start(): bool
    {
        return $this->update([
            'status' => self::STATUS_READY,
            'start_time' => now(),
        ]);
    }

    /**
     * End the lobby.
     */
    public function end(): bool
    {
        return $this->update([
            'status' => self::STATUS_CANCELLED,
            'end_time' => now(),
        ]);
    }

    /**
     * Cancel the lobby.
     */
    public function cancel(): bool
    {
        return $this->update([
            'status' => self::STATUS_CANCELLED,
            'end_time' => now(),
        ]);
    }

    /**
     * Expire the lobby.
     */
    public function expire(): bool
    {
        return $this->update([
            'status' => self::STATUS_EXPIRED,
            'end_time' => now(),
        ]);
    }

    /**
     * Set response for a user: 'accepted' | 'declined' | 'pending'.
     */
    public function setResponse(int $userId, string $response): bool
    {
        if ($this->player1_id === $userId) {
            return $this->update(['player1_response' => $response]);
        }
        if ($this->player2_id === $userId) {
            return $this->update(['player2_response' => $response]);
        }
        return false;
    }

    /**
     * Get response for a user.
     */
    public function getResponse(int $userId): ?string
    {
        if ($this->player1_id === $userId) {
            return $this->player1_response;
        }
        if ($this->player2_id === $userId) {
            return $this->player2_response;
        }
        return null;
    }

    /**
     * Utility helpers for acceptance state.
     */
    public function bothAccepted(): bool
    {
        return $this->player1_response === 'accepted' && $this->player2_response === 'accepted';
    }

    public function anyAccepted(): bool
    {
        return in_array('accepted', [$this->player1_response, $this->player2_response], true);
    }

    public function noneResponded(): bool
    {
        return $this->player1_response === 'pending' && $this->player2_response === 'pending';
    }

    public function otherUserId(int $userId): ?int
    {
        if ($this->player1_id === $userId) return $this->player2_id;
        if ($this->player2_id === $userId) return $this->player1_id;
        return null;
    }

    /**
     * Get active lobby for user.
     */
    public static function getActiveLobbyForUser($userId)
    {
        return self::where(function ($query) use ($userId) {
            $query->where('player1_id', $userId)
                  ->orWhere('player2_id', $userId);
        })
        ->whereIn('status', [self::STATUS_WAITING, self::STATUS_READY])
        ->with(['player1.profile', 'player2.profile', 'matchRequest'])
        ->first();
    }

    /**
     * Check if user has any active lobbies.
     */
    public static function hasActiveLobbyForUser($userId): bool
    {
        return self::where(function ($query) use ($userId) {
            $query->where('player1_id', $userId)
                  ->orWhere('player2_id', $userId);
        })
        ->whereIn('status', [self::STATUS_WAITING, self::STATUS_READY])
        ->exists();
    }

    /**
     * Get lobby by ID for user.
     */
    public static function getLobbyForUser($lobbyId, $userId)
    {
        return self::where('id', $lobbyId)
            ->where(function ($query) use ($userId) {
                $query->where('player1_id', $userId)
                      ->orWhere('player2_id', $userId);
            })
            ->first();
    }

    /**
     * Get match history for user.
     */
    public static function getMatchHistoryForUser($userId, $perPage = 10, $page = 1)
    {
        return self::where(function ($query) use ($userId) {
            $query->where('player1_id', $userId)
                  ->orWhere('player2_id', $userId);
        })
        ->where('status', self::STATUS_READY)
        ->with(['player1.profile', 'player2.profile'])
        ->orderBy('created_at', 'desc')
        ->paginate($perPage, ['*'], 'page', $page);
    }

    /**
     * Ranked problems associated with this lobby.
     */
    public function rankedProblems(): HasMany
    {
        return $this->hasMany(RankedProblem::class, 'lobby_id');
    }

    /**
     * Ranked histories for players in this lobby.
     */
    public function rankedHistories(): HasMany
    {
        return $this->hasMany(RankedHistory::class, 'lobby_id');
    }

    /**
     * Ranked submissions associated with this lobby.
     */
    public function rankedSubmissions(): HasMany
    {
        return $this->hasMany(RankedSubmission::class, 'lobby_id');
    }

    /**
     * Initialize ranked match: pick 3 problems (easy/medium/hard) avoiding last 10 used by both players,
     * create ranked_problems rows and initialize ranked_histories for both players.
     */
    public function initializeRankedMatch(): void
    {
        DB::transaction(function () {
            // Collect last 10 problems used by each player
            $recentPlayer1 = $this->getRecentProblemIdsForUser($this->player1_id, 10);
            $recentPlayer2 = $this->getRecentProblemIdsForUser($this->player2_id, 10);
            $avoidIds = array_unique(array_merge($recentPlayer1, $recentPlayer2));

            // Picker for each difficulty with fallback broadening
            $pickForDifficulty = function (string $difficulty) use ($avoidIds) {
                // Primary: avoid recent
                $query = Problem::active()->where('difficulty', $difficulty)
                    ->whereNotIn('id', $avoidIds);
                $problem = (clone $query)->inRandomOrder()->first();
                if ($problem) return $problem;

                // Fallback 1: allow recent from other user only (already merged, so skip)
                // Fallback 2: any active with matching difficulty
                return Problem::active()->where('difficulty', $difficulty)
                    ->inRandomOrder()->first();
            };

            $easy = $pickForDifficulty('easy');
            $medium = $pickForDifficulty('medium');
            $hard = $pickForDifficulty('hard');

            // Ensure we have distinct problems; if duplicates occur due to tiny pool, re-pick allowing duplicates across difficulties only if necessary
            $selected = collect([$easy, $medium, $hard])->filter();
            if ($selected->count() < 3) {
                // Try fill missing by ignoring difficulty constraint entirely as a last resort
                $needed = 3 - $selected->count();
                $existingIds = $selected->pluck('id')->all();
                $fill = Problem::active()->whereNotIn('id', $existingIds)
                    ->whereNotIn('id', $avoidIds)
                    ->inRandomOrder()->limit($needed)->get();
                $selected = $selected->merge($fill);
            }

            // Persist ranked_problems by intended difficulty if available; otherwise assign based on actual problem difficulty
            $entries = [];
            $map = [
                ['p' => $easy, 'd' => 'easy'],
                ['p' => $medium, 'd' => 'medium'],
                ['p' => $hard, 'd' => 'hard'],
            ];
            foreach ($map as $item) {
                if ($item['p']) {
                    $entries[] = ['problem' => $item['p'], 'difficulty' => $item['d']];
                }
            }
            // If any missing, backfill from $selected remainder
            if (count($entries) < 3) {
                $usedIds = array_map(fn($e) => $e['problem']->id, $entries);
                foreach ($selected as $prob) {
                    if (count($entries) >= 3) break;
                    if (!in_array($prob->id, $usedIds, true)) {
                        $entries[] = ['problem' => $prob, 'difficulty' => $prob->difficulty];
                        $usedIds[] = $prob->id;
                    }
                }
            }

            // Insert/update ranked_problems with computed testcase scores
            foreach ($entries as $e) {
                // Calculate testcase score: 10 points / number of test cases
                $testCaseCount = $e['problem']->testCases()->count();
                $testcaseScore = $testCaseCount > 0 ? round(10 / $testCaseCount, 2) : 0;
                
                DB::table('ranked_problems')->updateOrInsert(
                    ['lobby_id' => $this->id, 'problem_id' => $e['problem']->id],
                    [
                        'difficulty' => $e['difficulty'],
                        'testcase_score' => $testcaseScore,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]
                );
            }

            // Initialize ranked_histories for both players
            foreach ([$this->player1_id, $this->player2_id] as $uid) {
                // Initialize per_problem_scores with all problems set to 0
                $perProblemScores = [];
                $perTestCaseScores = [];
                
                foreach ($entries as $entry) {
                    $problemId = $entry['problem']->id;
                    $perProblemScores[$problemId] = 0;
                    
                    // Initialize test case scores for this problem
                    $testCaseCount = $entry['problem']->testCases()->count();
                    $testCaseScores = [];
                    for ($i = 1; $i <= $testCaseCount; $i++) {
                        $testCaseScores[$i] = 0;
                    }
                    $perTestCaseScores[$problemId] = $testCaseScores;
                }
                
                DB::table('ranked_histories')->updateOrInsert(
                    ['lobby_id' => $this->id, 'user_id' => $uid],
                    [
                        'points_change' => 0,
                        'submission_count' => 0,
                        'total_score' => 0,
                        'per_problem_scores' => json_encode($perProblemScores),
                        'per_testcase_scores' => json_encode($perTestCaseScores),
                        'finished_at' => null,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]
                );
            }

            // Start lobby if not started and set end time (1 hour from start)
            if (!$this->hasStarted()) {
                $startTime = now();
                $endTime = $startTime->copy()->addHour(); // 1 hour duration
                
                $this->update([
                    'status' => self::STATUS_READY, 
                    'start_time' => $startTime,
                    'end_time' => $endTime
                ]);
            }
        });
    }

    /**
     * Get recent problem IDs used by a user in the last N ranked matches.
     */
    protected function getRecentProblemIdsForUser(int $userId, int $limit = 10): array
    {
        $recentLobbyIds = self::query()
            ->involvingUser($userId)
            ->where('status', self::STATUS_READY)
            ->orderByDesc('created_at')
            ->limit($limit)
            ->pluck('id')
            ->all();

        if (empty($recentLobbyIds)) return [];

        return DB::table('ranked_problems')
            ->whereIn('lobby_id', $recentLobbyIds)
            ->pluck('problem_id')
            ->unique()
            ->values()
            ->all();
    }

}
