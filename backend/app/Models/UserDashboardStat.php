<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserDashboardStat extends Model
{
    use HasFactory, SoftDeletes;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'user_id',
        'problems_solved',
        'solved_this_week',
        'win_rate',
        'win_rate_change',
        'ranked_wins',
        'ranked_losses',
        'ranked_draws',
        'ranked_matches',
        'br_winrate',
        'br_winrate_change',
        'br_firsts',
        'br_seconds',
        'br_thirds',
        'br_matches',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'user_id' => 'integer',
        'problems_solved' => 'integer',
        'solved_this_week' => 'integer',
        'win_rate' => 'decimal:2',
        'win_rate_change' => 'decimal:2',
        'ranked_wins' => 'integer',
        'ranked_losses' => 'integer',
        'ranked_draws' => 'integer',
        'ranked_matches' => 'integer',
        'br_winrate' => 'decimal:2',
        'br_winrate_change' => 'decimal:2',
        'br_firsts' => 'integer',
        'br_seconds' => 'integer',
        'br_thirds' => 'integer',
        'br_matches' => 'integer',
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
     * Get the user that owns the dashboard stats.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Scope a query to filter by minimum problems solved.
     */
    public function scopeMinProblemsSolved($query, $count)
    {
        return $query->where('problems_solved', '>=', $count);
    }

    /**
     * Scope a query to filter by minimum win rate.
     */
    public function scopeMinWinRate($query, $rate)
    {
        return $query->where('win_rate', '>=', $rate);
    }

    /**
     * Scope a query to filter by win rate range.
     */
    public function scopeWinRateRange($query, $minRate, $maxRate)
    {
        return $query->whereBetween('win_rate', [$minRate, $maxRate]);
    }

    /**
     * Scope a query to filter by minimum ranked matches.
     */
    public function scopeMinRankedMatches($query, $count)
    {
        return $query->where('ranked_matches', '>=', $count);
    }

    /**
     * Scope a query to filter by minimum battle royale matches.
     */
    public function scopeMinBrMatches($query, $count)
    {
        return $query->where('br_matches', '>=', $count);
    }

    /**
     * Scope a query to order by problems solved (highest first).
     */
    public function scopeOrderByProblemsSolved($query)
    {
        return $query->orderBy('problems_solved', 'desc');
    }

    /**
     * Scope a query to order by win rate (highest first).
     */
    public function scopeOrderByWinRate($query)
    {
        return $query->orderBy('win_rate', 'desc');
    }

    /**
     * Scope a query to order by ranked wins (highest first).
     */
    public function scopeOrderByRankedWins($query)
    {
        return $query->orderBy('ranked_wins', 'desc');
    }

    /**
     * Scope a query to order by battle royale wins (highest first).
     */
    public function scopeOrderByBrWins($query)
    {
        return $query->orderBy('br_firsts', 'desc');
    }

    /**
     * Get the total ranked matches.
     */
    public function getTotalRankedMatchesAttribute(): int
    {
        return $this->ranked_wins + $this->ranked_losses + $this->ranked_draws;
    }

    /**
     * Get the total battle royale matches.
     */
    public function getTotalBrMatchesAttribute(): int
    {
        return $this->br_firsts + $this->br_seconds + $this->br_thirds;
    }

    /**
     * Get the total matches (ranked + battle royale).
     */
    public function getTotalMatchesAttribute(): int
    {
        return $this->total_ranked_matches + $this->total_br_matches;
    }

    /**
     * Get the total wins (ranked + battle royale firsts).
     */
    public function getTotalWinsAttribute(): int
    {
        return $this->ranked_wins + $this->br_firsts;
    }

    /**
     * Get the overall win rate percentage.
     */
    public function getOverallWinRateAttribute(): float
    {
        $totalMatches = $this->total_matches;
        if ($totalMatches === 0) {
            return 0.0;
        }
        return round(($this->total_wins / $totalMatches) * 100, 2);
    }

    /**
     * Get the win rate change as a formatted string.
     */
    public function getWinRateChangeFormattedAttribute(): string
    {
        if ($this->win_rate_change > 0) {
            return '+' . number_format($this->win_rate_change, 2);
        }
        return number_format($this->win_rate_change, 2);
    }

    /**
     * Get the win rate as a formatted percentage.
     */
    public function getWinRateFormattedAttribute(): string
    {
        return number_format($this->win_rate, 2) . '%';
    }

    /**
     * Check if the user has any solved problems.
     */
    public function hasSolvedProblems(): bool
    {
        return $this->problems_solved > 0;
    }

    /**
     * Check if the user has solved problems this week.
     */
    public function hasSolvedThisWeek(): bool
    {
        return $this->solved_this_week > 0;
    }

    /**
     * Check if the user has played ranked matches.
     */
    public function hasPlayedRanked(): bool
    {
        return $this->ranked_matches > 0;
    }

    /**
     * Check if the user has played battle royale matches.
     */
    public function hasPlayedBattleRoyale(): bool
    {
        return $this->br_matches > 0;
    }

    /**
     * Check if the user has any wins.
     */
    public function hasWins(): bool
    {
        return $this->total_wins > 0;
    }

    /**
     * Check if the user has ranked wins.
     */
    public function hasRankedWins(): bool
    {
        return $this->ranked_wins > 0;
    }

    /**
     * Check if the user has battle royale wins.
     */
    public function hasBrWins(): bool
    {
        return $this->br_firsts > 0;
    }

    /**
     * Get the user's performance level based on win rate.
     */
    public function getPerformanceLevelAttribute(): string
    {
        if ($this->win_rate >= 80) return 'excellent';
        if ($this->win_rate >= 60) return 'good';
        if ($this->win_rate >= 40) return 'average';
        if ($this->win_rate >= 20) return 'below_average';
        return 'poor';
    }

    /**
     * Get the performance level display name.
     */
    public function getPerformanceLevelDisplayAttribute(): string
    {
        $levels = [
            'excellent' => 'Excellent',
            'good' => 'Good',
            'average' => 'Average',
            'below_average' => 'Below Average',
            'poor' => 'Poor',
        ];
        
        return $levels[$this->performance_level] ?? 'Unknown';
    }

    /**
     * Increment problems solved count.
     */
    public function incrementProblemsSolved(int $count = 1): bool
    {
        return $this->update([
            'problems_solved' => $this->problems_solved + $count,
            'solved_this_week' => $this->solved_this_week + $count,
        ]);
    }

    /**
     * Add a ranked win.
     */
    public function addRankedWin(): bool
    {
        return $this->update([
            'ranked_wins' => $this->ranked_wins + 1,
            'ranked_matches' => $this->ranked_matches + 1,
        ]);
    }

    /**
     * Add a ranked loss.
     */
    public function addRankedLoss(): bool
    {
        return $this->update([
            'ranked_losses' => $this->ranked_losses + 1,
            'ranked_matches' => $this->ranked_matches + 1,
        ]);
    }

    /**
     * Add a ranked draw.
     */
    public function addRankedDraw(): bool
    {
        return $this->update([
            'ranked_draws' => $this->ranked_draws + 1,
            'ranked_matches' => $this->ranked_matches + 1,
        ]);
    }

    /**
     * Add a battle royale first place.
     */
    public function addBrFirst(): bool
    {
        return $this->update([
            'br_firsts' => $this->br_firsts + 1,
            'br_matches' => $this->br_matches + 1,
        ]);
    }

    /**
     * Add a battle royale second place.
     */
    public function addBrSecond(): bool
    {
        return $this->update([
            'br_seconds' => $this->br_seconds + 1,
            'br_matches' => $this->br_matches + 1,
        ]);
    }

    /**
     * Add a battle royale third place.
     */
    public function addBrThird(): bool
    {
        return $this->update([
            'br_thirds' => $this->br_thirds + 1,
            'br_matches' => $this->br_matches + 1,
        ]);
    }

    /**
     * Update win rate and calculate change.
     */
    public function updateWinRate(float $newWinRate): bool
    {
        $oldWinRate = $this->win_rate;
        $change = $newWinRate - $oldWinRate;
        
        return $this->update([
            'win_rate' => $newWinRate,
            'win_rate_change' => $change,
        ]);
    }

    /**
     * Reset weekly solved problems.
     */
    public function resetWeeklySolved(): bool
    {
        return $this->update(['solved_this_week' => 0]);
    }

    /**
     * Get a summary of the user's stats.
     */
    public function getStatsSummaryAttribute(): array
    {
        return [
            'total_problems_solved' => $this->problems_solved,
            'solved_this_week' => $this->solved_this_week,
            'total_matches' => $this->total_matches,
            'total_wins' => $this->total_wins,
            'overall_win_rate' => $this->overall_win_rate,
            'win_rate_formatted' => $this->win_rate_formatted,
            'win_rate_change_formatted' => $this->win_rate_change_formatted,
            'performance_level' => $this->performance_level,
            'performance_level_display' => $this->performance_level_display,
            'ranked_stats' => [
                'wins' => $this->ranked_wins,
                'losses' => $this->ranked_losses,
                'draws' => $this->ranked_draws,
                'matches' => $this->ranked_matches,
                'win_rate' => $this->ranked_matches > 0 ? round(($this->ranked_wins / $this->ranked_matches) * 100, 2) : 0,
            ],
            'battle_royale_stats' => [
                'firsts' => $this->br_firsts,
                'seconds' => $this->br_seconds,
                'thirds' => $this->br_thirds,
                'matches' => $this->br_matches,
                'win_rate' => $this->br_matches > 0 ? round(($this->br_firsts / $this->br_matches) * 100, 2) : 0,
            ],
        ];
    }
}



