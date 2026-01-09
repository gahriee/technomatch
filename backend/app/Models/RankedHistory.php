<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class RankedHistory extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'lobby_id',
        'user_id',
        'submission_count',
        'total_score',
        'total_alt_attempts',
        'per_problem_scores',
        'per_testcase_scores',
        'finished_at',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'submission_count' => 'integer',
        'total_score' => 'integer',
        'per_problem_scores' => 'array',
        'per_testcase_scores' => 'array',
        'finished_at' => 'datetime',
    ];

    /**
     * Get the lobby associated with this ranked history.
     */
    public function lobby(): BelongsTo
    {
        return $this->belongsTo(Lobby::class);
    }

    /**
     * Get the user associated with this ranked history.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Submissions contributing to this ranked history.
     */
    public function submissions(): HasMany
    {
        return $this->hasMany(RankedSubmission::class, 'ranked_history_id');
    }
}


