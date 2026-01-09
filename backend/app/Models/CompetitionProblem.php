<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CompetitionProblem extends Model
{
    use HasFactory;

    protected $fillable = [
        'competition_id',
        'problem_id',
        'difficulty',
        'problem_score',
        'testcase_score',
    ];

    protected $casts = [
        'problem_score' => 'float',
        'testcase_score' => 'float',
    ];

    public function competition(): BelongsTo
    {
        return $this->belongsTo(Competition::class);
    }

    public function problem(): BelongsTo
    {
        return $this->belongsTo(Problem::class);
    }
}


