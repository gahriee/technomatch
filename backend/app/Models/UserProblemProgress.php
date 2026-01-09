<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class UserProblemProgress extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'problem_id',
        'status',
    ];

    /**
     * The user that owns this progress row.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * The problem this progress refers to.
     */
    public function problem(): BelongsTo
    {
        return $this->belongsTo(Problem::class);
    }

    /**
     * Scope to get only solved problems for a user.
     */
    public function scopeSolved($query)
    {
        return $query->where('status', 'Solved');
    }

    /**
     * Scope to get only attempted problems for a user.
     */
    public function scopeAttempted($query)
    {
        return $query->where('status', 'Attempted');
    }

    /**
     * Scope to get problems not attempted by a user.
     */
    public function scopeNotAttempted($query)
    {
        return $query->where('status', 'Not Attempted');
    }

    /**
     * Check if the problem is solved.
     */
    public function isSolved(): bool
    {
        return $this->status === 'Solved';
    }

    /**
     * Check if the problem has been attempted.
     */
    public function isAttempted(): bool
    {
        return $this->status === 'Attempted';
    }

    /**
     * Mark the problem as solved.
     */
    public function markAsSolved(): bool
    {
        return $this->update(['status' => 'Solved']);
    }

    /**
     * Mark the problem as attempted.
     */
    public function markAsAttempted(): bool
    {
        return $this->update(['status' => 'Attempted']);
    }

    /**
     * Get the total number of solved problems for a user.
     */
    public static function getSolvedCount(int $userId): int
    {
        return static::where('user_id', $userId)
            ->where('status', 'Solved')
            ->count();
    }

    /**
     * Get the total number of attempted problems for a user.
     */
    public static function getAttemptedCount(int $userId): int
    {
        return static::where('user_id', $userId)
            ->where('status', 'Attempted')
            ->count();
    }

    /**
     * Get problems solved this week for a user.
     */
    public static function getSolvedThisWeek(int $userId): int
    {
        $startOfWeek = now()->startOfWeek();
        return static::where('user_id', $userId)
            ->where('status', 'Solved')
            ->where('updated_at', '>=', $startOfWeek)
            ->count();
    }
}


