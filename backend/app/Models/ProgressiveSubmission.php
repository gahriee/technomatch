<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ProgressiveSubmission extends Model
{
    use HasFactory;

    /**
     * The table associated with the model.
     */
    protected $table = 'progressive_submissions';

    /**
     * The attributes that are mass assignable.
     */
    protected $fillable = [
        'user_id',
        'problem_id',
        'language_id',
        'source_code',
        'stdout',
        'stderr',
        'status',
        'execution_time',
        'memory_used',
    ];

    /**
     * The attributes that should be cast.
     */
    protected $casts = [
        'language_id' => 'integer',
        'execution_time' => 'float',
        'memory_used' => 'integer',
    ];

    /**
     * Scope: filter by user id
     */
    public function scopeByUser($query, $userId)
    {
        return $query->where('user_id', $userId);
    }

    /**
     * Scope: filter by problem id
     */
    public function scopeByProblem($query, $problemId)
    {
        return $query->where('problem_id', $problemId);
    }

    /**
     * Get the user that owns the submission.
     */
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the problem associated with the submission.
     */
    public function problem()
    {
        return $this->belongsTo(Problem::class);
    }

    /**
     * Calculate success rate for a specific problem and user
     */
    public static function calculateSuccessRate($userId, $problemId)
    {
        $totalSubmissions = self::where('user_id', $userId)
            ->where('problem_id', $problemId)
            ->count();

        if ($totalSubmissions === 0) {
            return 0;
        }

        $acceptedSubmissions = self::where('user_id', $userId)
            ->where('problem_id', $problemId)
            ->where('status', 'Accepted')
            ->count();

        return round(($acceptedSubmissions / $totalSubmissions) * 100, 1);
    }

    /**
     * Get total submissions count for a specific problem and user
     */
    public static function getTotalSubmissions($userId, $problemId)
    {
        return self::where('user_id', $userId)
            ->where('problem_id', $problemId)
            ->count();
    }
}


