<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use App\Models\Leaderboard; // Added this import

class MatchQueue extends Model
{
    use HasFactory;

    protected $table = 'match_queues';

    protected $fillable = [
        'user_id',
        'status',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    // Status constants
    const STATUS_SEARCHING = 'searching';
    const STATUS_MATCHED = 'matched';
    const STATUS_CANCELLED = 'cancelled';

    /**
     * Get the user that owns the queue entry.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Scope to get active searches.
     */
    public function scopeSearching($query)
    {
        return $query->where('status', self::STATUS_SEARCHING);
    }

    /**
     * Scope to get matched entries.
     */
    public function scopeMatched($query)
    {
        return $query->where('status', self::STATUS_MATCHED);
    }

    /**
     * Scope to get cancelled entries.
     */
    public function scopeCancelled($query)
    {
        return $query->where('status', self::STATUS_CANCELLED);
    }

    /**
     * Check if the queue entry is active.
     */
    public function isActive(): bool
    {
        return $this->status === self::STATUS_SEARCHING;
    }

    /**
     * Check if the queue entry is matched.
     */
    public function isMatched(): bool
    {
        return $this->status === self::STATUS_MATCHED;
    }

    /**
     * Check if the queue entry is cancelled.
     */
    public function isCancelled(): bool
    {
        return $this->status === self::STATUS_CANCELLED;
    }

    /**
     * Find another user in the queue for matching, prioritizing by rank.
     */
    public static function findMatchForUser($userId)
    {
        // Get the searching user's rank order
        $userLeaderboard = Leaderboard::where('user_id', $userId)->first();
        // Default to rank 1 (lowest) if no leaderboard entry exists
        $userRankOrder = $userLeaderboard ? $userLeaderboard->rank_order : 1;

        // Find an opponent
        return self::where('match_queues.user_id', '!=', $userId)
            ->where('match_queues.status', self::STATUS_SEARCHING)
            // Join with leaderboards to get opponent's rank
            ->join('leaderboards', 'match_queues.user_id', '=', 'leaderboards.user_id')
            // We only need the MatchQueue model instance
            ->select('match_queues.*')
            // 1. Order by the absolute difference in rank (closest rank first)
            ->orderByRaw('ABS(leaderboards.rank_order - ?)', [$userRankOrder])
            // 2. For ties (same rank diff), use FIFO (longest wait time first)
            ->orderBy('match_queues.created_at', 'asc')
            ->lockForUpdate()
            ->first();
    }

    /**
     * Get user's current queue entry.
     */
    public static function getUserQueueEntry($userId)
    {
        return self::where('user_id', $userId)
            ->where('status', self::STATUS_SEARCHING)
            ->first();
    }

    /**
     * Update queue status for user.
     */
    public static function updateUserStatus($userId, $status)
    {
        return self::where('user_id', $userId)
            ->where('status', self::STATUS_SEARCHING)
            ->update(['status' => $status]);
    }

    /**
     * Update matched users status.
     */
    public static function updateMatchedUsersStatus($user1Id, $user2Id, $status)
    {
        self::where('user_id', $user1Id)
            ->where('status', self::STATUS_SEARCHING)
            ->update(['status' => $status]);

        self::where('user_id', $user2Id)
            ->where('status', self::STATUS_SEARCHING)
            ->update(['status' => $status]);
    }
}