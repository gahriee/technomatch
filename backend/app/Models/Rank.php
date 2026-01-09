<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

class Rank extends Model
{
	use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
	protected $fillable = [
		'title',
		'order',
		'icon',
		'color',
	];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
	protected $casts = [
		'order' => 'integer',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [];

    /**
     * Get the leaderboards that have this rank order.
     */
    public function leaderboards(): HasMany
    {
        return $this->hasMany(Leaderboard::class, 'rank_order', 'order');
    }

    /**
     * Get the user profiles that have this rank through leaderboards.
     */
    public function userProfiles(): HasManyThrough
    {
        return $this->hasManyThrough(UserProfile::class, Leaderboard::class, 'rank_order', 'user_id', 'order', 'user_id');
    }

    /**
     * Scope a query to filter by minimum order.
     */
    public function scopeMinOrder($query, $order)
    {
        return $query->where('order', '>=', $order);
    }

    /**
     * Scope a query to filter by maximum order.
     */
    public function scopeMaxOrder($query, $order)
    {
        return $query->where('order', '<=', $order);
    }

    /**
     * Scope a query to filter by order range.
     */
    public function scopeOrderRange($query, $minOrder, $maxOrder)
    {
        return $query->whereBetween('order', [$minOrder, $maxOrder]);
    }

    /**
     * Scope a query to filter by title.
     */
    public function scopeByTitle($query, $title)
    {
        return $query->where('title', 'like', "%{$title}%");
    }

    /**
     * Scope a query to order by order (ascending).
     */
    public function scopeOrderByRank($query)
    {
        return $query->orderBy('order', 'asc');
    }

    /**
     * Scope a query to order by order (descending).
     */
    public function scopeOrderByRankDesc($query)
    {
        return $query->orderBy('order', 'desc');
    }

    /**
     * Scope a query to get ranks above a certain order.
     */
    public function scopeAbove($query, $order)
    {
        return $query->where('order', '>', $order);
    }

    /**
     * Scope a query to get ranks below a certain order.
     */
    public function scopeBelow($query, $order)
    {
        return $query->where('order', '<', $order);
    }

    /**
     * Scope a query to get the highest ranks (highest order numbers).
     */
    public function scopeHighest($query, $limit = 5)
    {
        return $query->orderBy('order', 'desc')->limit($limit);
    }

    /**
     * Scope a query to get the lowest ranks (lowest order numbers).
     */
    public function scopeLowest($query, $limit = 5)
    {
        return $query->orderBy('order', 'asc')->limit($limit);
    }

    /**
     * Check if this is the highest rank.
     */
    public function isHighest(): bool
    {
        return $this->order === static::max('order');
    }

    /**
     * Check if this is the lowest rank.
     */
    public function isLowest(): bool
    {
        return $this->order === static::min('order');
    }

    /**
     * Check if this rank is above a given order.
     */
    public function isAbove(int $order): bool
    {
        return $this->order > $order;
    }

    /**
     * Check if this rank is below a given order.
     */
    public function isBelow(int $order): bool
    {
        return $this->order < $order;
    }

    /**
     * Check if this rank is at or above a given order.
     */
    public function isAtOrAbove(int $order): bool
    {
        return $this->order >= $order;
    }

    /**
     * Check if this rank is at or below a given order.
     */
    public function isAtOrBelow(int $order): bool
    {
        return $this->order <= $order;
    }

    /**
     * Get the next rank in order (higher order number = higher rank).
     */
    public function getNextRankAttribute(): ?self
    {
        return static::where('order', '>', $this->order)
                    ->orderBy('order', 'asc')
                    ->first();
    }

    /**
     * Get the previous rank in order (lower order number = lower rank).
     */
    public function getPreviousRankAttribute(): ?self
    {
        return static::where('order', '<', $this->order)
                    ->orderBy('order', 'desc')
                    ->first();
    }



    /**
     * Get the formatted order with leading zeros.
     */
    public function getOrderFormattedAttribute(): string
    {
        return str_pad($this->order, 2, '0', STR_PAD_LEFT);
    }

    /**
     * Get the points required to qualify for promotion match (always 100).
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
        return number_format($this->points_required_for_promotion) . ' points';
    }

    /**
     * Check if a user with given points can qualify for promotion match.
     */
    public function canQualifyForPromotion(int $userPoints): bool
    {
        return $userPoints >= $this->points_required_for_promotion;
    }

    /**
     * Get the points needed to qualify for promotion match.
     */
    public function getPointsNeededForPromotion(int $userPoints): int
    {
        $needed = $this->points_required_for_promotion - $userPoints;
        return max(0, $needed);
    }

    /**
     * Get the formatted points needed for promotion.
     */
    public function getPointsNeededFormattedAttribute(int $userPoints): string
    {
        $needed = $this->getPointsNeededForPromotion($userPoints);
        return number_format($needed) . ' points';
    }

    /**
     * Get the progress percentage towards promotion qualification (0-100%).
     */
    public function getPromotionProgressAttribute(int $userPoints): float
    {
        if ($this->isHighest()) {
            return 100.0; // Already at highest rank
        }
        
        $progress = min(100, ($userPoints / $this->points_required_for_promotion) * 100);
        return round($progress, 2);
    }

    /**
     * Get the formatted promotion progress.
     */
    public function getPromotionProgressFormattedAttribute(int $userPoints): string
    {
        $progress = $this->getPromotionProgressAttribute($userPoints);
        return number_format($progress, 1) . '%';
    }

    /**
     * Check if user is ready for promotion match.
     */
    public function isReadyForPromotion(int $userPoints): bool
    {
        return $this->canQualifyForPromotion($userPoints) && !$this->isHighest();
    }

    /**
     * Get the next rank that user can promote to.
     */
    public function getNextPromotionRankAttribute(): ?self
    {
        if ($this->isHighest()) {
            return null; // Already at highest rank
        }
        
        return static::where('order', '>', $this->order)
                    ->orderBy('order', 'asc')
                    ->first();
    }

    /**
     * Get the promotion match requirement description.
     */
    public function getPromotionRequirementAttribute(): string
    {
        if ($this->isHighest()) {
            return 'Maximum rank achieved';
        }
        
        return "Need {$this->points_required_formatted} to qualify for promotion match";
    }

    /**
     * Get the color with fallback to default.
     */
    public function getColorWithFallbackAttribute(): string
    {
        return $this->color ?: '#000000';
    }

    /**
     * Get the icon with fallback to default.
     */
    public function getIconWithFallbackAttribute(): string
    {
        return $this->icon ?: '🏆';
    }

    /**
     * Check if this rank has an icon.
     */
    public function hasIcon(): bool
    {
        return !empty($this->icon);
    }

    /**
     * Check if this rank has a custom color.
     */
    public function hasCustomColor(): bool
    {
        return !empty($this->color) && $this->color !== '#000000';
    }

    /**
     * Get the total users with this rank.
     */
    public function getTotalUsersAttribute(): int
    {
        return $this->leaderboards()->count();
    }

    /**
     * Get the rank position (1-based index).
     */
    public function getPositionAttribute(): int
    {
        return static::where('order', '>=', $this->order)->count();
    }

    /**
     * Get the rank position with suffix (1st, 2nd, 3rd, etc.).
     */
    public function getPositionWithSuffixAttribute(): string
    {
        $position = $this->position;
        $suffix = 'th';
        
        if ($position % 10 == 1 && $position % 100 != 11) {
            $suffix = 'st';
        } elseif ($position % 10 == 2 && $position % 100 != 12) {
            $suffix = 'nd';
        } elseif ($position % 10 == 3 && $position % 100 != 13) {
            $suffix = 'rd';
        }
        
        return $position . $suffix;
    }

    /**
     * Check if this rank is in the top N positions.
     */
    public function isInTop(int $position): bool
    {
        return $this->position <= $position;
    }

    /**
     * Check if this rank is in the top 10.
     */
    public function isInTopTen(): bool
    {
        return $this->isInTop(10);
    }

    /**
     * Check if this rank is in the top 5.
     */
    public function isInTopFive(): bool
    {
        return $this->isInTop(5);
    }

    /**
     * Get the rank difference from another rank.
     */
    public function getRankDifference(self $otherRank): int
    {
        return $this->order - $otherRank->order;
    }

    /**
     * Check if this rank is higher than another rank.
     */
    public function isHigherThan(self $otherRank): bool
    {
        return $this->order > $otherRank->order;
    }

    /**
     * Check if this rank is lower than another rank.
     */
    public function isLowerThan(self $otherRank): bool
    {
        return $this->order < $otherRank->order;
    }

    /**
     * Check if this rank is equal to another rank.
     */
    public function isEqualTo(self $otherRank): bool
    {
        return $this->order === $otherRank->order;
    }

    /**
     * Get a summary of the rank.
     */
    public function getRankSummaryAttribute(): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'order' => $this->order,
            'order_formatted' => $this->order_formatted,
            'icon' => $this->icon,
            'icon_with_fallback' => $this->icon_with_fallback,
            'color' => $this->color,
            'color_with_fallback' => $this->color_with_fallback,

            'points_required_for_promotion' => $this->points_required_for_promotion,
            'points_required_formatted' => $this->points_required_formatted,
            'promotion_requirement' => $this->promotion_requirement,
            'position' => $this->position,
            'position_with_suffix' => $this->position_with_suffix,
            'total_users' => $this->total_users,
            'is_highest' => $this->isHighest(),
            'is_lowest' => $this->isLowest(),
            'is_in_top_five' => $this->isInTopFive(),
            'is_in_top_ten' => $this->isInTopTen(),
            'has_icon' => $this->hasIcon(),
            'has_custom_color' => $this->hasCustomColor(),
            'next_rank' => $this->next_rank ? [
                'id' => $this->next_rank->id,
                'title' => $this->next_rank->title,
                'order' => $this->next_rank->order,
            ] : null,
            'previous_rank' => $this->previous_rank ? [
                'id' => $this->previous_rank->id,
                'title' => $this->previous_rank->title,
                'order' => $this->previous_rank->order,
            ] : null,
            'next_promotion_rank' => $this->next_promotion_rank ? [
                'id' => $this->next_promotion_rank->id,
                'title' => $this->next_promotion_rank->title,
                'order' => $this->next_promotion_rank->order,
            ] : null,
        ];
    }
} 