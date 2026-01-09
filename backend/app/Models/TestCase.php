<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class TestCase extends Model
{
    use HasFactory, SoftDeletes;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'problem_id',
        'input',
        'output',
        'is_hidden',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'is_hidden' => 'boolean',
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
     * Get the problem that owns the test case.
     */
    public function problem(): BelongsTo
    {
        return $this->belongsTo(Problem::class);
    }

    /**
     * Scope a query to only include visible test cases.
     */
    public function scopeVisible($query)
    {
        return $query->where('is_hidden', false);
    }

    /**
     * Scope a query to only include hidden test cases.
     */
    public function scopeHidden($query)
    {
        return $query->where('is_hidden', true);
    }

    /**
     * Scope a query to filter by problem.
     */
    public function scopeByProblem($query, $problemId)
    {
        return $query->where('problem_id', $problemId);
    }

    /**
     * Check if the test case is hidden.
     */
    public function isHidden(): bool
    {
        return $this->is_hidden;
    }

    /**
     * Check if the test case is visible.
     */
    public function isVisible(): bool
    {
        return !$this->is_hidden;
    }

    /**
     * Hide the test case.
     */
    public function hide(): bool
    {
        return $this->update(['is_hidden' => true]);
    }

    /**
     * Show the test case.
     */
    public function show(): bool
    {
        return $this->update(['is_hidden' => false]);
    }

    /**
     * Get the input as an array (if it's JSON).
     */
    public function getInputArrayAttribute()
    {
        return json_decode($this->input, true) ?? $this->input;
    }

    /**
     * Get the output as an array (if it's JSON).
     */
    public function getOutputArrayAttribute()
    {
        return json_decode($this->output, true) ?? $this->output;
    }

    /**
     * Set the input as JSON if it's an array.
     */
    public function setInputAttribute($value)
    {
        $this->attributes['input'] = is_array($value) ? json_encode($value) : $value;
    }

    /**
     * Set the output as JSON if it's an array.
     */
    public function setOutputAttribute($value)
    {
        $this->attributes['output'] = is_array($value) ? json_encode($value) : $value;
    }
}
