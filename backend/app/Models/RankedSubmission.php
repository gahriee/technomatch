<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RankedSubmission extends Model
{
    use HasFactory;

    /**
     * The table associated with the model.
     */
    protected $table = 'ranked_submissions';

    /**
     * The attributes that are mass assignable.
     */
    protected $fillable = [
        'user_id',
        'lobby_id',
        'problem_id',
        'language_id',
        'ranked_history_id',
        'source_code',
        'stdout',
        'stderr',
        'status',
        'execution_time',
        'memory_used',
        'score',
        'test_case_results',
    ];

    /**
     * The attributes that should be cast.
     */
    protected $casts = [
        'language_id' => 'integer',
        'execution_time' => 'float',
        'memory_used' => 'integer',
        'score' => 'integer',
        'test_case_results' => 'array',
    ];

    /**
     * Get the user that owns the submission.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the lobby for this submission.
     */
    public function lobby(): BelongsTo
    {
        return $this->belongsTo(Lobby::class);
    }

    /**
     * Get the problem for this submission.
     */
    public function problem(): BelongsTo
    {
        return $this->belongsTo(Problem::class);
    }

    /**
     * Get the ranked history linked to this submission.
     */
    public function rankedHistory(): BelongsTo
    {
        return $this->belongsTo(RankedHistory::class);
    }
}


