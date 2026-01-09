<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Competition extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'description',
        'poster',
        'status',
        'language_id',
        'is_private',
        'is_autoaccept',
        'date',
        'time',
        'no_problems',
        'total_score',
        'duration',
        'ended_at',
        'password',
    ];

    protected $casts = [
        'date' => 'date',
        'is_private' => 'boolean',
        'is_autoaccept' => 'boolean',
        'ended_at' => 'datetime', 
    ];

    /**
     * Competition status constants - Simplified
     */
    const STATUS_DRAFT = 'draft';
    const STATUS_OPEN = 'open';
    const STATUS_ACTIVE = 'active';
    const STATUS_COMPLETED = 'completed';
    const STATUS_CANCELLED = 'cancelled';

    /**
     * Get all available status values
     */
    public static function getStatusValues(): array
    {
        return [
            self::STATUS_DRAFT,
            self::STATUS_OPEN,
            self::STATUS_ACTIVE,
            self::STATUS_COMPLETED,
            self::STATUS_CANCELLED,
        ];
    }

    /**
     * Get status display name
     */
    public function getStatusDisplayAttribute(): string
    {
        return match($this->status) {
            self::STATUS_DRAFT => 'Draft',
            self::STATUS_OPEN => 'Open for Registration',
            self::STATUS_ACTIVE => 'Active',
            self::STATUS_COMPLETED => 'Completed',
            self::STATUS_CANCELLED => 'Cancelled',
            default => 'Unknown',
        };
    }

    /**
     * Scopes for different competition statuses - Simplified
     */
    public function scopeDraft($query)
    {
        return $query->where('status', self::STATUS_DRAFT);
    }

    public function scopeOpen($query)
    {
        return $query->where('status', self::STATUS_OPEN);
    }

    public function scopeActive($query)
    {
        return $query->where('status', self::STATUS_ACTIVE);
    }

    public function scopeCompleted($query)
    {
        return $query->where('status', self::STATUS_COMPLETED);
    }

    public function scopeCancelled($query)
    {
        return $query->where('status', self::STATUS_CANCELLED);
    }

    public function scopePublic($query)
    {
        return $query->where('is_private', false);
    }

    public function scopePrivate($query)
    {
        return $query->where('is_private', true);
    }

    /**
     * Status check methods - Simplified
     */
    public function isDraft(): bool
    {
        return $this->status === self::STATUS_DRAFT;
    }

    public function isOpen(): bool
    {
        return $this->status === self::STATUS_OPEN;
    }

    public function isActive(): bool
    {
        return $this->status === self::STATUS_ACTIVE;
    }

    public function isCompleted(): bool
    {
        return $this->status === self::STATUS_COMPLETED;
    }

    public function isCancelled(): bool
    {
        return $this->status === self::STATUS_CANCELLED;
    }

    public function canRegister(): bool
    {
        return $this->status === self::STATUS_OPEN;
    }

    public function canStart(): bool
    {
        return $this->status === self::STATUS_OPEN;
    }

    public function canComplete(): bool
    {
        return $this->status === self::STATUS_ACTIVE;
    }

    public function canCancel(): bool
    {
        return !in_array($this->status, [self::STATUS_COMPLETED, self::STATUS_CANCELLED]);
    }

    public function hasEnded(): bool
    {
        return $this->ended_at !== null;
    }

    /**
     * Compute and set the ended_at timestamp based on date, time, and duration
     * All times are in Manila timezone
     */
    public function computeEndedAt(): ?\Carbon\Carbon
    {
        if (!$this->date || !$this->time || !$this->duration) {
            return null;
        }

        try {
            $startDateTime = \Carbon\Carbon::createFromFormat(
                'Y-m-d H:i:s',
                $this->date->format('Y-m-d') . ' ' . $this->time,
                'Asia/Manila'
            );
            
            return $startDateTime->addMinutes($this->duration);
        } catch (\Exception $e) {
            \Log::warning('Failed to compute ended_at for competition', [
                'competition_id' => $this->id,
                'date' => $this->date,
                'time' => $this->time,
                'duration' => $this->duration,
                'timezone' => 'Asia/Manila',
                'error' => $e->getMessage()
            ]);
            
            return null;
        }
    }

    /**
     * Get the competition start datetime in Manila timezone
     */
    public function getStartDateTime(): ?\Carbon\Carbon
    {
        if (!$this->date || !$this->time) {
            return null;
        }

        try {
            return \Carbon\Carbon::createFromFormat(
                'Y-m-d H:i:s',
                $this->date->format('Y-m-d') . ' ' . $this->time,
                'Asia/Manila'
            );
        } catch (\Exception $e) {
            \Log::warning('Failed to get start datetime for competition', [
                'competition_id' => $this->id,
                'date' => $this->date,
                'time' => $this->time,
                'timezone' => 'Asia/Manila',
                'error' => $e->getMessage()
            ]);
            
            return null;
        }
    }

    /**
     * Status transition methods - Simplified
     */
    public function openRegistration(): bool
    {
        if ($this->status === self::STATUS_DRAFT) {
            return $this->update(['status' => self::STATUS_OPEN]);
        }
        return false;
    }

    public function startCompetition(): bool
    {
        if ($this->status === self::STATUS_OPEN) {
            // Use current Manila time + duration
            $endedAt = now('Asia/Manila')->addMinutes($this->duration);
            return $this->update([
                'status' => self::STATUS_ACTIVE,
                'ended_at' => $endedAt->format('Y-m-d H:i:s') // Save as string to avoid UTC conversion
            ]);
        }
        return false;
    }

    public function completeCompetition(): bool
    {
        if ($this->status === self::STATUS_ACTIVE) {
            return $this->update([
                'status' => self::STATUS_COMPLETED,
                'ended_at' => now()
            ]);
        }
        return false;
    }

    public function cancelCompetition(): bool
    {
        if ($this->canCancel()) {
            return $this->update(['status' => self::STATUS_CANCELLED]);
        }
        return false;
    }

    public function participants(): HasMany
    {
        return $this->hasMany(CompetitionParticipant::class);
    }

    public function problems(): HasMany
    {
        return $this->hasMany(CompetitionProblem::class);
    }

    public function histories(): HasMany
    {
        return $this->hasMany(CompetitionHistory::class);
    }

    public function submissions(): HasMany
    {
        return $this->hasMany(CompetitionSubmission::class);
    }
}


