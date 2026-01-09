<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class MatchFound implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public array $payload;

    /**
     * Create a new event instance.
     */
    public function __construct(array $payload)
    {
        $this->payload = $payload;
    }

    public function broadcastOn(): array
    {
        // Broadcast to both users' individual channels using public channels
        $channels = [];
        
        // Add channels for both players
        if (isset($this->payload['players']) && is_array($this->payload['players'])) {
            foreach ($this->payload['players'] as $player) {
                if (isset($player['id'])) {
                    $channels[] = new Channel('user-matches.' . $player['id']);
                }
            }
        }
        
        // Fallback to general channel if no players found
        if (empty($channels)) {
            $channels[] = new Channel('user-matches');
        }
        
        return $channels;
    }

    public function broadcastAs(): string
    {
        return 'match-found';
    }

    public function broadcastWith(): array
    {
        return $this->payload;
    }
}


