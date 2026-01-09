<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CompetitionHistory extends Model
{
    use HasFactory;

    protected $fillable = [
        'competition_id',
        'user_id',
        'submission_count',
        'total_score',
        'total_alt_attempts',
        'per_problem_scores',
        'per_testcase_scores',
        'finished_at',
    ];

    protected $casts = [
        'submission_count' => 'integer',
        'total_score' => 'integer',
        'per_problem_scores' => 'array',
        'per_testcase_scores' => 'array',
        'finished_at' => 'string', // Store as string to preserve Manila timezone
    ];

    public function competition(): BelongsTo
    {
        return $this->belongsTo(Competition::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function submissions(): HasMany
    {
        return $this->hasMany(CompetitionSubmission::class, 'competition_history_id');
    }
}