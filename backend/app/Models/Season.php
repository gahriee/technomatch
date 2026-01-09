<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Carbon\Carbon;

class Season extends Model
{
    use HasFactory, SoftDeletes;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'name',
        'starts_at',
        'ends_at',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'starts_at' => 'datetime',
        'ends_at' => 'datetime',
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
     * Get the leaderboards for this season.
     */
    public function leaderboards(): HasMany
    {
        return $this->hasMany(Leaderboard::class);
    }

    /**
     * Get the top leaderboards for this season.
     */
    public function topLeaderboards(int $limit = 10): HasMany
    {
        return $this->leaderboards()->orderBy('rating', 'desc')->limit($limit);
    }

    /**
     * Scope a query to filter by active seasons.
     */
    public function scopeActive($query)
    {
        $now = Carbon::now();
        return $query->where('starts_at', '<=', $now)
                    ->where(function ($q) use ($now) {
                        $q->whereNull('ends_at')
                          ->orWhere('ends_at', '>', $now);
                    });
    }

    /**
     * Scope a query to filter by upcoming seasons.
     */
    public function scopeUpcoming($query)
    {
        return $query->where('starts_at', '>', Carbon::now());
    }

    /**
     * Scope a query to filter by past seasons.
     */
    public function scopePast($query)
    {
        return $query->where('ends_at', '<', Carbon::now());
    }

    /**
     * Scope a query to filter by season name.
     */
    public function scopeByName($query, $name)
    {
        return $query->where('name', 'like', "%{$name}%");
    }

    /**
     * Scope a query to order by start date (newest first).
     */
    public function scopeOrderByStartDate($query)
    {
        return $query->orderBy('starts_at', 'desc');
    }

    /**
     * Scope a query to order by end date (newest first).
     */
    public function scopeOrderByEndDate($query)
    {
        return $query->orderBy('ends_at', 'desc');
    }

    /**
     * Check if the season is currently active.
     */
    public function isActive(): bool
    {
        $now = Carbon::now();
        return $this->starts_at <= $now && 
               ($this->ends_at === null || $this->ends_at > $now);
    }

    /**
     * Check if the season is upcoming.
     */
    public function isUpcoming(): bool
    {
        return $this->starts_at > Carbon::now();
    }

    /**
     * Check if the season is past.
     */
    public function isPast(): bool
    {
        return $this->ends_at !== null && $this->ends_at < Carbon::now();
    }

    /**
     * Check if the season has ended.
     */
    public function hasEnded(): bool
    {
        return $this->ends_at !== null && $this->ends_at < Carbon::now();
    }

    /**
     * Check if the season has started.
     */
    public function hasStarted(): bool
    {
        return $this->starts_at <= Carbon::now();
    }

    /**
     * Get the season duration in days.
     */
    public function getDurationDaysAttribute(): ?int
    {
        if (!$this->starts_at || !$this->ends_at) {
            return null;
        }
        return $this->starts_at->diffInDays($this->ends_at);
    }

    /**
     * Get the days remaining until the season ends.
     */
    public function getDaysRemainingAttribute(): ?int
    {
        if (!$this->ends_at || $this->hasEnded()) {
            return null;
        }
        return Carbon::now()->diffInDays($this->ends_at, false);
    }

    /**
     * Get the days since the season started.
     */
    public function getDaysSinceStartAttribute(): ?int
    {
        if (!$this->starts_at) {
            return null;
        }
        return $this->starts_at->diffInDays(Carbon::now());
    }

    /**
     * Get the season progress percentage.
     */
    public function getProgressPercentageAttribute(): ?float
    {
        if (!$this->starts_at || !$this->ends_at || $this->isUpcoming()) {
            return null;
        }
        
        if ($this->hasEnded()) {
            return 100.0;
        }

        $totalDuration = $this->starts_at->diffInSeconds($this->ends_at);
        $elapsed = $this->starts_at->diffInSeconds(Carbon::now());
        
        return round(($elapsed / $totalDuration) * 100, 2);
    }

    /**
     * Get the formatted start date.
     */
    public function getStartDateFormattedAttribute(): string
    {
        return $this->starts_at ? $this->starts_at->format('M j, Y') : 'TBD';
    }

    /**
     * Get the formatted end date.
     */
    public function getEndDateFormattedAttribute(): string
    {
        return $this->ends_at ? $this->ends_at->format('M j, Y') : 'Ongoing';
    }

    /**
     * Get the season status.
     */
    public function getStatusAttribute(): string
    {
        if ($this->isUpcoming()) return 'upcoming';
        if ($this->isActive()) return 'active';
        if ($this->hasEnded()) return 'ended';
        return 'unknown';
    }

    /**
     * Get the season status display name.
     */
    public function getStatusDisplayAttribute(): string
    {
        $statuses = [
            'upcoming' => 'Upcoming',
            'active' => 'Active',
            'ended' => 'Ended',
            'unknown' => 'Unknown',
        ];
        
        return $statuses[$this->status] ?? 'Unknown';
    }

    /**
     * Get the total participants in this season.
     */
    public function getTotalParticipantsAttribute(): int
    {
        return $this->leaderboards()->count();
    }

    /**
     * Get the average rating for this season.
     */
    public function getAverageRatingAttribute(): float
    {
        return $this->leaderboards()->avg('rating') ?? 0.0;
    }

    /**
     * Get the highest rating for this season.
     */
    public function getHighestRatingAttribute(): int
    {
        return $this->leaderboards()->max('rating') ?? 0;
    }

    /**
     * Get the lowest rating for this season.
     */
    public function getLowestRatingAttribute(): int
    {
        return $this->leaderboards()->min('rating') ?? 0;
    }

    /**
     * Start the season.
     */
    public function start(): bool
    {
        return $this->update(['starts_at' => Carbon::now()]);
    }

    /**
     * End the season.
     */
    public function end(): bool
    {
        return $this->update(['ends_at' => Carbon::now()]);
    }

    /**
     * Extend the season by a given number of days.
     */
    public function extend(int $days): bool
    {
        $newEndDate = $this->ends_at ? $this->ends_at->addDays($days) : Carbon::now()->addDays($days);
        return $this->update(['ends_at' => $newEndDate]);
    }

    /**
     * Get a summary of the season.
     */
    public function getSeasonSummaryAttribute(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'status' => $this->status,
            'status_display' => $this->status_display,
            'starts_at' => $this->starts_at?->toISOString(),
            'ends_at' => $this->ends_at?->toISOString(),
            'start_date_formatted' => $this->start_date_formatted,
            'end_date_formatted' => $this->end_date_formatted,
            'duration_days' => $this->duration_days,
            'days_remaining' => $this->days_remaining,
            'days_since_start' => $this->days_since_start,
            'progress_percentage' => $this->progress_percentage,
            'total_participants' => $this->total_participants,
            'average_rating' => $this->average_rating,
            'highest_rating' => $this->highest_rating,
            'lowest_rating' => $this->lowest_rating,
            'is_active' => $this->isActive(),
            'is_upcoming' => $this->isUpcoming(),
            'has_ended' => $this->hasEnded(),
        ];
    }
}



