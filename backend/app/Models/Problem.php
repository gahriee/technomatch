<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\User;
use App\Models\UserProfile;

class Problem extends Model
{
    use HasFactory, SoftDeletes;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'title',
        'description',
        'difficulty',
        'constraints',
        'tags',
        'status',
        'user_id',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'constraints' => 'array',
        'tags' => 'array',
        'difficulty' => 'string',
        'status' => 'string',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'deleted_at',
    ];

    /**
     * Get the user who created the problem.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the user profile directly for the problem creator.
     */
    public function userProfile(): BelongsTo
    {
        return $this->belongsTo(UserProfile::class, 'user_id', 'user_id');
    }

    /**
     * Get the test cases for the problem.
     */
    public function testCases(): HasMany
    {
        return $this->hasMany(TestCase::class);
    }

    /**
     * Ranked problem rows referencing this problem.
     */
    public function rankedProblems(): HasMany
    {
        return $this->hasMany(RankedProblem::class, 'problem_id');
    }

    /**
     * Ranked submissions referencing this problem.
     */
    public function rankedSubmissions(): HasMany
    {
        return $this->hasMany(RankedSubmission::class, 'problem_id');
    }


    /**
     * Scope a query to only include active problems.
     */
    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    /**
     * Scope a query to only include archived problems.
     */
    public function scopeArchived($query)
    {
        return $query->where('status', 'archived');
    }

    /**
     * Scope a query to filter by difficulty.
     */
    public function scopeByDifficulty($query, $difficulty)
    {
        return $query->where('difficulty', $difficulty);
    }

    /**
     * Scope a query to search in title and description.
     */
    public function scopeSearch($query, $search)
    {
        return $query->where(function ($q) use ($search) {
            $q->where('title', 'like', "%{$search}%")
              ->orWhere('description', 'like', "%{$search}%");
        });
    }

    /**
     * Get the total number of active problems.
     */
    public static function getTotalActiveCount(): int
    {
        return static::where('status', 'active')->count();
    }

    /**
     * Get problems solved by a specific user.
     */
    public function solvedByUser(int $userId): bool
    {
        return UserProblemProgress::where('user_id', $userId)
            ->where('problem_id', $this->id)
            ->where('status', 'Solved')
            ->exists();
    }

    /**
     * Get problems attempted by a specific user.
     */
    public function attemptedByUser(int $userId): bool
    {
        return UserProblemProgress::where('user_id', $userId)
            ->where('problem_id', $this->id)
            ->whereIn('status', ['Solved', 'Attempted'])
            ->exists();
    }

    /**
     * Get the user's progress for this problem.
     */
    public function getUserProgress(int $userId): ?UserProblemProgress
    {
        return UserProblemProgress::where('user_id', $userId)
            ->where('problem_id', $this->id)
            ->first();
    }

    /**
     * Get the completion rate for this problem across all users.
     */
    public function getCompletionRate(): float
    {
        $totalUsers = User::where('role', 'student')->count();
        if ($totalUsers === 0) {
            return 0.0;
        }

        $solvedCount = UserProblemProgress::where('problem_id', $this->id)
            ->where('status', 'Solved')
            ->count();

        return round(($solvedCount / $totalUsers) * 100, 2);
    }

}
