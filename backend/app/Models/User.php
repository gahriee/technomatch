<?php

namespace App\Models;

use Laravel\Sanctum\HasApiTokens;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use App\Models\Leaderboard;
use App\Models\Rank;
use App\Models\UserDashboardStat;
use App\Models\MatchQueue;
use App\Models\MatchRequest;
use App\Models\MatchAcceptance;
use App\Models\Lobby;
use App\Models\RankedHistory;
use App\Models\RankedSubmission;
use App\Models\ProgressiveSubmission;
use App\Models\CompetitionSubmission;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'email',
        'password',
        'role',
        'status',
        'registration_status',
        'email_verified_at',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
        'role' => 'string',
        'status' => 'string',
        'registration_status' => 'string',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
        'deleted_at',
    ];

    /**
     * Get the user's profile.
     */
    public function profile(): HasOne
    {
        return $this->hasOne(UserProfile::class);
    }

    /**
     * Get the user's leaderboard entry.
     */
    public function leaderboard(): HasOne
    {
        return $this->hasOne(Leaderboard::class);
    }

    /**
     * Get the user's dashboard stats.
     */
    public function dashboardStats(): HasOne
    {
        return $this->hasOne(UserDashboardStat::class);
    }

    /**
     * Get the user's verification codes.
     */
    public function verificationCodes(): HasMany
    {
        return $this->hasMany(VerificationCode::class);
    }

    /**
     * Get the problems created by the user.
     */
    public function problems(): HasMany
    {
        return $this->hasMany(Problem::class, 'user_id');
    }

    /**
     * Get the user's match queue entries.
     */
    public function matchQueue(): HasMany
    {
        return $this->hasMany(MatchQueue::class);
    }

    /**
     * Get match requests where user is player1.
     */
    public function matchRequestsAsPlayer1(): HasMany
    {
        return $this->hasMany(MatchRequest::class, 'player1_id');
    }

    /**
     * Get match requests where user is player2.
     */
    public function matchRequestsAsPlayer2(): HasMany
    {
        return $this->hasMany(MatchRequest::class, 'player2_id');
    }

    /**
     * Get all match requests involving the user.
     */
    public function matchRequests()
    {
        return MatchRequest::where('player1_id', $this->id)
                          ->orWhere('player2_id', $this->id);
    }

    /**
     * Get the user's match acceptances.
     */
    public function matchAcceptances(): HasMany
    {
        return $this->hasMany(MatchAcceptance::class);
    }

    /**
     * Get lobbies where user is player1.
     */
    public function lobbiesAsPlayer1(): HasMany
    {
        return $this->hasMany(Lobby::class, 'player1_id');
    }

    /**
     * Get lobbies where user is player2.
     */
    public function lobbiesAsPlayer2(): HasMany
    {
        return $this->hasMany(Lobby::class, 'player2_id');
    }

    /**
     * Get all lobbies involving the user.
     */
    public function lobbies()
    {
        return Lobby::where('player1_id', $this->id)
                   ->orWhere('player2_id', $this->id);
    }

    /**
     * Ranked histories for this user.
     */
    public function rankedHistories(): HasMany
    {
        return $this->hasMany(RankedHistory::class, 'user_id');
    }

    /**
     * Progressive submissions for this user.
     */
    public function progressiveSubmissions(): HasMany
    {
        return $this->hasMany(ProgressiveSubmission::class, 'user_id');
    }

    /**
     * Competition submissions for this user.
     */
    public function competitionSubmissions(): HasMany
    {
        return $this->hasMany(CompetitionSubmission::class, 'user_id');
    }

    /**
     * Ranked submissions for this user.
     */
    public function rankedSubmissions(): HasMany
    {
        return $this->hasMany(RankedSubmission::class, 'user_id');
    }

    /**
     * Scope a query to only include active users.
     */
    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    /**
     * Scope a query to only include archived users.
     */
    public function scopeArchived($query)
    {
        return $query->where('status', 'archived');
    }

    /**
     * Scope a query to filter by role.
     */
    public function scopeByRole($query, $role)
    {
        return $query->where('role', $role);
    }

    /**
     * Scope a query to filter by registration status.
     */
    public function scopeByRegistrationStatus($query, $status)
    {
        return $query->where('registration_status', $status);
    }

    /**
     * Scope a query to search in email and profile fields.
     */
    public function scopeSearch($query, $search)
    {
        return $query->where(function ($q) use ($search) {
            $q->where('email', 'like', "%{$search}%")
              ->orWhereHas('profile', function ($profileQuery) use ($search) {
                  $profileQuery->where('first_name', 'like', "%{$search}%")
                               ->orWhere('last_name', 'like', "%{$search}%")
                               ->orWhere('username', 'like', "%{$search}%");
              });
        });
    }

    /**
     * Scope a query to only include users with completed registration.
     */
    public function scopeCompletedRegistration($query)
    {
        return $query->where('registration_status', 'completed');
    }

    /**
     * Scope a query to only include users with pending registration.
     */
    public function scopePendingRegistration($query)
    {
        return $query->where('registration_status', 'pending');
    }

    /**
     * Get the role options.
     */
    public static function getRoleOptions(): array
    {
        return ['admin', 'professor', 'student'];
    }

    /**
     * Get the status options.
     */
    public static function getStatusOptions(): array
    {
        return ['active', 'archived'];
    }

    /**
     * Get the registration status options.
     */
    public static function getRegistrationStatusOptions(): array
    {
        return ['credential', 'information', 'verification', 'completed'];
    }



    /**
     * Check if the user is an admin.
     */
    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    /**
     * Check if the user is a professor.
     */
    public function isProfessor(): bool
    {
        return $this->role === 'professor';
    }

    /**
     * Check if the user is a student.
     */
    public function isStudent(): bool
    {
        return $this->role === 'student';
    }

    /**
     * Check if the user is active.
     */
    public function isActive(): bool
    {
        return $this->status === 'active';
    }

    /**
     * Check if the user has completed registration.
     */
    public function hasCompletedRegistration(): bool
    {
        return $this->registration_status === 'completed';
    }

    /**
     * Check if the user has pending registration.
     */
    public function hasPendingRegistration(): bool
    {
        return $this->registration_status === 'pending';
    }

    /**
     * Check if the user's email is verified.
     */
    public function hasVerifiedEmail(): bool
    {
        return !is_null($this->email_verified_at);
    }

    /**
     * Mark the user's email as verified.
     */
    public function markEmailAsVerified(): bool
    {
        return $this->update(['email_verified_at' => now()]);
    }

    /**
     * Activate the user.
     */
    public function activate(): bool
    {
        return $this->update(['status' => 'active']);
    }

    /**
     * Archive the user.
     */
    public function archive(): bool
    {
        return $this->update(['status' => 'archived']);
    }

    /**
     * Complete the user's registration.
     */
    public function completeRegistration(): bool
    {
        return $this->update(['registration_status' => 'completed']);
    }

    /**
     * Get the user's full name.
     */
    public function getFullNameAttribute(): string
    {
        return $this->profile ? trim($this->profile->first_name . ' ' . $this->profile->last_name) : $this->email;
    }

    /**
     * Get the user's display name (full name or email).
     */
    public function getDisplayNameAttribute(): string
    {
        return $this->full_name !== $this->email ? $this->full_name : $this->email;
    }

    /**
     * Check if the user can access admin features.
     */
    public function canAccessAdmin(): bool
    {
        return $this->isAdmin() && $this->isActive() && $this->hasCompletedRegistration();
    }

    /**
     * Check if the user can access professor features.
     */
    public function canAccessProfessor(): bool
    {
        return ($this->isProfessor() || $this->isAdmin()) && $this->isActive() && $this->hasCompletedRegistration();
    }

    /**
     * Check if the user can access student features.
     */
    public function canAccessStudent(): bool
    {
        return $this->isActive() && $this->hasCompletedRegistration();
    }
}
