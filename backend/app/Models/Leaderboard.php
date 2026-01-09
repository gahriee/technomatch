<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Leaderboard extends Model
{
    use HasFactory, SoftDeletes;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'user_id',
        'season_id',
        'rating',
        'points',
        'rank_order',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'user_id' => 'integer',
        'season_id' => 'integer',
        'rating' => 'integer',
        'points' => 'integer',
        'rank_order' => 'integer',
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
     * Get the season that owns the leaderboard entry.
     */
    public function season(): BelongsTo
    {
        return $this->belongsTo(Season::class);
    }

    /**
     * Get the user that owns the leaderboard entry.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the rank of the user by order.
     */
    public function rank(): BelongsTo
    {
        return $this->belongsTo(Rank::class, 'rank_order', 'order');
    }


    /**
     * Scope a query to filter by minimum rating.
     */
    public function scopeMinRating($query, $rating)
    {
        return $query->where('rating', '>=', $rating);
    }

    /**
     * Scope a query to filter by maximum rating.
     */
    public function scopeMaxRating($query, $rating)
    {
        return $query->where('rating', '<=', $rating);
    }

    /**
     * Scope a query to filter by rating range.
     */
    public function scopeRatingRange($query, $minRating, $maxRating)
    {
        return $query->whereBetween('rating', [$minRating, $maxRating]);
    }

    /**
     * Scope a query to filter by season.
     */
    public function scopeBySeason($query, $seasonId)
    {
        return $query->where('season_id', $seasonId);
    }

    /**
     * Scope a query to filter by user.
     */
    public function scopeByUser($query, $userId)
    {
        return $query->where('user_id', $userId);
    }

    /**
     * Scope a query to filter by active seasons only.
     */
    public function scopeActiveSeasons($query)
    {
        return $query->whereHas('season', function ($q) {
            $q->active();
        });
    }

    /**
     * Scope a query to filter by past seasons only.
     */
    public function scopePastSeasons($query)
    {
        return $query->whereHas('season', function ($q) {
            $q->past();
        });
    }

    /**
     * Scope a query to order by rating (highest first).
     */
    public function scopeOrderByRating($query)
    {
        return $query->orderBy('rating', 'desc');
    }

    /**
     * Scope a query to order by rating (lowest first).
     */
    public function scopeOrderByRatingAsc($query)
    {
        return $query->orderBy('rating', 'asc');
    }

    /**
     * Scope a query to get top performers.
     */
    public function scopeTopPerformers($query, $limit = 10)
    {
        return $query->orderBy('rating', 'desc')->limit($limit);
    }

    /**
     * Scope a query to get global leaderboard (no season).
     */
    public function scopeGlobal($query)
    {
        return $query->whereNull('season_id');
    }

    /**
     * Scope a query to get seasonal leaderboards.
     */
    public function scopeSeasonal($query)
    {
        return $query->whereNotNull('season_id');
    }

    /**
     * Check if this is a global leaderboard entry.
     */
    public function isGlobal(): bool
    {
        return $this->season_id === null;
    }

    /**
     * Check if this is a seasonal leaderboard entry.
     */
    public function isSeasonal(): bool
    {
        return $this->season_id !== null;
    }

    /**
     * Check if the user has a rating above a certain threshold.
     */
    public function hasRatingAbove(int $threshold): bool
    {
        return $this->rating > $threshold;
    }

    /**
     * Check if the user has a rating below a certain threshold.
     */
    public function hasRatingBelow(int $threshold): bool
    {
        return $this->rating < $threshold;
    }

    /**
     * Check if the user has a rating within a range.
     */
    public function hasRatingInRange(int $min, int $max): bool
    {
        return $this->rating >= $min && $this->rating <= $max;
    }



    /**
     * Get the formatted rating with commas.
     */
    public function getRatingFormattedAttribute(): string
    {
        return number_format($this->rating);
    }

    /**
     * Get the rank position in the leaderboard.
     */
    public function getRankAttribute(): int
    {
        if ($this->isGlobal()) {
            return static::global()->where('rating', '>', $this->rating)->count() + 1;
        }
        
        return static::bySeason($this->season_id)
                    ->where('rating', '>', $this->rating)
                    ->count() + 1;
    }

    /**
     * Get the rank position with suffix (1st, 2nd, 3rd, etc.).
     */
    public function getRankWithSuffixAttribute(): string
    {
        $rank = $this->rank;
        $suffix = 'th';
        
        if ($rank % 10 == 1 && $rank % 100 != 11) {
            $suffix = 'st';
        } elseif ($rank % 10 == 2 && $rank % 100 != 12) {
            $suffix = 'nd';
        } elseif ($rank % 10 == 3 && $rank % 100 != 13) {
            $suffix = 'rd';
        }
        
        return $rank . $suffix;
    }

    /**
     * Check if the user is in the top N positions.
     */
    public function isInTop(int $position): bool
    {
        return $this->rank <= $position;
    }

    /**
     * Check if the user is in the top 10.
     */
    public function isInTopTen(): bool
    {
        return $this->isInTop(10);
    }

    /**
     * Check if the user is in the top 100.
     */
    public function isInTopHundred(): bool
    {
        return $this->isInTop(100);
    }

    /**
     * Increment the rating by a given amount.
     */
    public function incrementRating(int $amount = 1): bool
    {
        return $this->update(['rating' => $this->rating + $amount]);
    }

    /**
     * Decrement the rating by a given amount.
     */
    public function decrementRating(int $amount = 1): bool
    {
        $newRating = max(0, $this->rating - $amount);
        return $this->update(['rating' => $newRating]);
    }

    /**
     * Set the rating to a specific value.
     */
    public function setRating(int $rating): bool
    {
        return $this->update(['rating' => max(0, $rating)]);
    }

    /**
     * Add points to the user's promotion progress.
     */
    public function addPoints(int $points = 1): bool
    {
        $newPoints = min(100, $this->points + $points);
        return $this->update(['points' => $newPoints]);
    }

    /**
     * Remove points from the user's promotion progress.
     */
    public function removePoints(int $points = 1): bool
    {
        $newPoints = max(0, $this->points - $points);
        return $this->update(['points' => $newPoints]);
    }

    /**
     * Set points to a specific value.
     */
    public function setPoints(int $points): bool
    {
        $newPoints = max(0, min(100, $points));
        return $this->update(['points' => $newPoints]);
    }

    /**
     * Reset points to 0 (after promotion or reset).
     */
    public function resetPoints(): bool
    {
        return $this->update(['points' => 0]);
    }

    /**
     * Get the rating change from a previous rating.
     */
    public function getRatingChange(int $previousRating): int
    {
        return $this->rating - $previousRating;
    }

    /**
     * Get the formatted rating change with +/- sign.
     */
    public function getRatingChangeFormatted(int $previousRating): string
    {
        $change = $this->getRatingChange($previousRating);
        if ($change > 0) {
            return '+' . number_format($change);
        }
        return number_format($change);
    }

    /**
     * Check if the rating improved from a previous rating.
     */
    public function hasImproved(int $previousRating): bool
    {
        return $this->rating > $previousRating;
    }

    /**
     * Check if the rating declined from a previous rating.
     */
    public function hasDeclined(int $previousRating): bool
    {
        return $this->rating < $previousRating;
    }

    /**
     * Get the percentage of users this user is better than.
     */
    public function getPercentileAttribute(): float
    {
        $totalUsers = $this->isGlobal() 
            ? static::global()->count() 
            : static::bySeason($this->season_id)->count();
        
        if ($totalUsers === 0) {
            return 0.0;
        }
        
        $betterThan = $this->isGlobal()
            ? static::global()->where('rating', '<', $this->rating)->count()
            : static::bySeason($this->season_id)->where('rating', '<', $this->rating)->count();
        
        return round(($betterThan / $totalUsers) * 100, 2);
    }

    /**
     * Get the points required for promotion to next rank.
     */
    public function getPointsRequiredForPromotionAttribute(): int
    {
        return 100;
    }

    /**
     * Get the formatted points required for promotion.
     */
    public function getPointsRequiredFormattedAttribute(): string
    {
        return $this->points_required_for_promotion . '/100';
    }

    /**
     * Check if user can qualify for promotion.
     */
    public function canQualifyForPromotion(): bool
    {
        return $this->points >= 100;
    }

    /**
     * Get the points needed for promotion.
     */
    public function getPointsNeededForPromotionAttribute(): int
    {
        return max(0, 100 - $this->points);
    }

    /**
     * Get the formatted points needed for promotion.
     */
    public function getPointsNeededFormattedAttribute(): string
    {
        return $this->points_needed_for_promotion . ' points needed';
    }

    /**
     * Get the promotion progress percentage.
     */
    public function getPromotionProgressAttribute(): float
    {
        return ($this->points / 100) * 100;
    }

    /**
     * Get the formatted promotion progress.
     */
    public function getPromotionProgressFormattedAttribute(): string
    {
        return round($this->promotion_progress, 1) . '%';
    }

    /**
     * Check if user is ready for promotion.
     */
    public function isReadyForPromotion(): bool
    {
        return $this->points >= 100;
    }

    /**
     * Get the next promotion rank.
     */
    public function getNextPromotionRankAttribute()
    {
        if (!$this->rank) return null;
        return $this->rank->nextRank;
    }

    /**
     * Get the promotion requirement description.
     */
    public function getPromotionRequirementAttribute(): string
    {
        if ($this->isReadyForPromotion()) {
            return 'Ready for promotion match!';
        }
        return $this->points_needed_formatted . ' to qualify for promotion';
    }

    /**
     * Get a summary of the leaderboard entry.
     */
    public function getLeaderboardSummaryAttribute(): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'season_id' => $this->season_id,
            'rating' => $this->rating,
            'rating_formatted' => $this->rating_formatted,
            'rating_level' => $this->rating_level,
            'rating_level_display' => $this->rating_level_display,
            'points' => $this->points,
            'points_required_for_promotion' => $this->points_required_for_promotion,
            'points_required_formatted' => $this->points_required_formatted,
            'can_qualify_for_promotion' => $this->canQualifyForPromotion(),
            'points_needed_for_promotion' => $this->points_needed_for_promotion,
            'points_needed_formatted' => $this->points_needed_formatted,
            'promotion_progress' => $this->promotion_progress,
            'promotion_progress_formatted' => $this->promotion_progress_formatted,
            'is_ready_for_promotion' => $this->isReadyForPromotion(),
            'next_promotion_rank' => $this->next_promotion_rank,
            'promotion_requirement' => $this->promotion_requirement,
            'rank' => $this->rank,
            'rank_with_suffix' => $this->rank_with_suffix,
            'percentile' => $this->percentile,
            'is_global' => $this->isGlobal(),
            'is_seasonal' => $this->isSeasonal(),
            'is_in_top_ten' => $this->isInTopTen(),
            'is_in_top_hundred' => $this->isInTopHundred(),
            'user' => $this->user ? [
                'id' => $this->user->id,
                'email' => $this->user->email,
                'display_name' => $this->user->display_name,
                'profile' => $this->user->profile ? [
                    'username' => $this->user->profile->username,
                    'full_name' => $this->user->profile->full_name,
                    'avatar_url' => $this->user->profile->avatar_url,
                ] : null,
            ] : null,
            'rank_info' => $this->rank ? [
                'id' => $this->rank->id,
                'title' => $this->rank->title,
                'order' => $this->rank->order,
                'color' => $this->rank->color,
                'icon' => $this->rank->icon,
            ] : null,
            'season' => $this->season ? [
                'id' => $this->season->id,
                'name' => $this->season->name,
                'status' => $this->season->status,
                'status_display' => $this->season->status_display,
            ] : null,
        ];
    }
}



