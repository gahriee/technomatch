<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use App\Models\Problem;

class UserProfile extends Model
{
    use HasFactory, SoftDeletes;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'user_id',
        'first_name',
        'last_name',
        'username',
        'gender',
        'avatar',
        'bio',
        'university',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'gender' => 'string',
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
     * Get the user that owns the profile.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the problems created by this user.
     */
    public function problems(): HasMany
    {
        return $this->hasMany(Problem::class, 'user_id');
    }

    /**
     * Scope a query to filter by gender.
     */
    public function scopeByGender($query, $gender)
    {
        return $query->where('gender', $gender);
    }

    /**
     * Scope a query to filter by university.
     */
    public function scopeByUniversity($query, $university)
    {
        return $query->where('university', 'like', "%{$university}%");
    }

    /**
     * Scope a query to search in profile fields.
     */
    public function scopeSearch($query, $search)
    {
        return $query->where(function ($q) use ($search) {
            $q->where('first_name', 'like', "%{$search}%")
              ->orWhere('last_name', 'like', "%{$search}%")
              ->orWhere('username', 'like', "%{$search}%")
              ->orWhere('bio', 'like', "%{$search}%")
              ->orWhere('university', 'like', "%{$search}%");
        });
    }

    /**
     * Scope a query to order by name (alphabetical).
     */
    public function scopeOrderByName($query)
    {
        return $query->orderBy('first_name')->orderBy('last_name');
    }

    /**
     * Get the gender options.
     */
    public static function getGenderOptions(): array
    {
        return ['male', 'female'];
    }

    /**
     * Check if the profile is male.
     */
    public function isMale(): bool
    {
        return $this->gender === 'male';
    }

    /**
     * Check if the profile is female.
     */
    public function isFemale(): bool
    {
        return $this->gender === 'female';
    }

    /**
     * Get the user's full name.
     */
    public function getFullNameAttribute(): string
    {
        return trim($this->first_name . ' ' . $this->last_name);
    }

    /**
     * Get the user's display name (full name or username).
     */
    public function getDisplayNameAttribute(): string
    {
        return $this->full_name ?: $this->username;
    }

    /**
     * Get the user's initials.
     */
    public function getInitialsAttribute(): string
    {
        $firstInitial = substr($this->first_name, 0, 1);
        $lastInitial = substr($this->last_name, 0, 1);
        return strtoupper($firstInitial . $lastInitial);
    }

    /**
     * Get the avatar URL or default avatar.
     */
    public function getAvatarUrlAttribute(): string
    {
        if ($this->avatar && !empty($this->avatar)) {
            return asset('storage/' . $this->avatar);
        }
        return asset('images/default-avatar.png');
    }

    /**
     * Check if the user has an avatar.
     */
    public function hasAvatar(): bool
    {
        return !empty($this->avatar);
    }

    /**
     * Check if the user has a bio.
     */
    public function hasBio(): bool
    {
        return !empty(trim($this->bio));
    }

    /**
     * Get a truncated bio.
     */
    public function getTruncatedBioAttribute(int $length = 100): string
    {
        if (strlen($this->bio) <= $length) {
            return $this->bio;
        }
        return substr($this->bio, 0, $length) . '...';
    }
}
