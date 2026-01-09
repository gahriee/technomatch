<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class PlayerReady implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public array $payload;

    public function __construct(array $payload)
    {
        $this->payload = $payload;
    }

    public function broadcastOn(): array
    {
        $channels = [];
        if (isset($this->payload['players']) && is_array($this->payload['players'])) {
            foreach ($this->payload['players'] as $player) {
                if (isset($player['id'])) {
                    $channels[] = new Channel('user-matches.' . $player['id']);
                }
            }
        }
        if (empty($channels)) {
            $channels[] = new Channel('user-matches');
        }
        return $channels;
    }

    public function broadcastAs(): string
    {
        return 'player-ready';
    }

    public function broadcastWith(): array
    {
        return $this->payload;
    }
}


