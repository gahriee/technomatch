<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CompetitionSubmission extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'competition_id',
        'problem_id',
        'language_id',
        'competition_history_id',
        'source_code',
        'stdout',
        'stderr',
        'status',
        'execution_time',
        'memory_used',
        'score',
        'test_case_results',
    ];

    protected $casts = [
        'language_id' => 'integer',
        'execution_time' => 'float',
        'memory_used' => 'integer',
        'score' => 'integer',
        'test_case_results' => 'array',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function competition(): BelongsTo
    {
        return $this->belongsTo(Competition::class);
    }

    public function problem(): BelongsTo
    {
        return $this->belongsTo(Problem::class);
    }

    public function history(): BelongsTo
    {
        return $this->belongsTo(CompetitionHistory::class, 'competition_history_id');
    }
}


