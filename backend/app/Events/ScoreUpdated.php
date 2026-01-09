<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ScoreUpdated implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public $lobbyId;
    public $userId;
    public $totalScore;
    public $perProblemScores;

    /**
     * Create a new event instance.
     */
    public function __construct($lobbyId, $userId, $totalScore, $perProblemScores)
    {
        $this->lobbyId = $lobbyId;
        $this->userId = $userId;
        $this->totalScore = $totalScore;
        $this->perProblemScores = $perProblemScores;
    }

    /**
     * Get the channels the event should broadcast on.
     */
    public function broadcastOn(): array
    {
        return [
            new Channel('lobby.' . $this->lobbyId),
        ];
    }

    /**
     * The event's broadcast name.
     */
    public function broadcastAs(): string
    {
        return 'score-updated';
    }

    /**
     * Get the data to broadcast.
     */
    public function broadcastWith(): array
    {
        $data = [
            'lobby_id' => $this->lobbyId,
            'user_id' => $this->userId,
            'total_score' => $this->totalScore,
            'per_problem_scores' => $this->perProblemScores,
        ];
        
        \Log::info('ScoreUpdated::broadcastWith - Broadcasting data', [
            'channel' => 'lobby.' . $this->lobbyId,
            'event' => 'score-updated',
            'data' => $data
        ]);
        
        return $data;
    }
}
