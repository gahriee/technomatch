<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class MatchRequest extends Model
{
    use HasFactory;

    protected $table = 'match_requests';

    protected $fillable = [
        'player1_id',
        'player2_id',
        'status',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    // Status constants
    const STATUS_PENDING = 'pending';
    const STATUS_ACCEPTED = 'accepted';
    const STATUS_DECLINED = 'declined';
    const STATUS_EXPIRED = 'expired';

    /**
     * Get the first player (requester).
     */
    public function player1(): BelongsTo
    {
        return $this->belongsTo(User::class, 'player1_id');
    }

    /**
     * Get the second player (requested).
     */
    public function player2(): BelongsTo
    {
        return $this->belongsTo(User::class, 'player2_id');
    }

    /**
     * Get the match acceptances for this request.
     */
    public function acceptances(): HasMany
    {
        return $this->hasMany(MatchAcceptance::class);
    }

    /**
     * Get the lobby for this match request.
     */
    public function lobby(): HasOne
    {
        return $this->hasOne(Lobby::class);
    }

    /**
     * Scope to get pending requests.
     */
    public function scopePending($query)
    {
        return $query->where('status', self::STATUS_PENDING);
    }

    /**
     * Scope to get accepted requests.
     */
    public function scopeAccepted($query)
    {
        return $query->where('status', self::STATUS_ACCEPTED);
    }

    /**
     * Scope to get declined requests.
     */
    public function scopeDeclined($query)
    {
        return $query->where('status', self::STATUS_DECLINED);
    }

    /**
     * Scope to get expired requests.
     */
    public function scopeExpired($query)
    {
        return $query->where('status', self::STATUS_EXPIRED);
    }

    /**
     * Scope to get requests where user is player1.
     */
    public function scopeWherePlayer1($query, $userId)
    {
        return $query->where('player1_id', $userId);
    }

    /**
     * Scope to get requests where user is player2.
     */
    public function scopeWherePlayer2($query, $userId)
    {
        return $query->where('player2_id', $userId);
    }

    /**
     * Scope to get requests involving a specific user.
     */
    public function scopeInvolvingUser($query, $userId)
    {
        return $query->where(function ($q) use ($userId) {
            $q->where('player1_id', $userId)
              ->orWhere('player2_id', $userId);
        });
    }

    /**
     * Check if the request is pending.
     */
    public function isPending(): bool
    {
        return $this->status === self::STATUS_PENDING;
    }

    /**
     * Check if the request is accepted.
     */
    public function isAccepted(): bool
    {
        return $this->status === self::STATUS_ACCEPTED;
    }

    /**
     * Check if the request is declined.
     */
    public function isDeclined(): bool
    {
        return $this->status === self::STATUS_DECLINED;
    }

    /**
     * Check if the request is expired.
     */
    public function isExpired(): bool
    {
        return $this->status === self::STATUS_EXPIRED;
    }

    /**
     * Check if a user is involved in this request.
     */
    public function involvesUser($userId): bool
    {
        return $this->player1_id === $userId || $this->player2_id === $userId;
    }

    /**
     * Get the other player in the request.
     */
    public function getOtherPlayer($userId): ?User
    {
        if ($this->player1_id === $userId) {
            return $this->player2;
        } elseif ($this->player2_id === $userId) {
            return $this->player1;
        }
        
        return null;
    }

    /**
     * Get pending match request for user.
     */
    public static function getPendingRequestForUser($userId)
    {
        return self::where(function ($query) use ($userId) {
            $query->where('player1_id', $userId)
                  ->orWhere('player2_id', $userId);
        })
        ->where('status', self::STATUS_PENDING)
        ->with(['player1.profile', 'player2.profile'])
        ->first();
    }

    /**
     * Get match request by ID for specific user.
     */
    public static function getRequestForUser($requestId, $userId)
    {
        return self::where('id', $requestId)
            ->where('player2_id', $userId)
            ->where('status', self::STATUS_PENDING)
            ->first();
    }

    /**
     * Check if user has any pending match requests.
     */
    public static function hasPendingRequestForUser($userId): bool
    {
        return self::where(function ($query) use ($userId) {
            $query->where('player1_id', $userId)
                  ->orWhere('player2_id', $userId);
        })
        ->where('status', self::STATUS_PENDING)
        ->exists();
    }
}
