<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class MatchCancelled implements ShouldBroadcastNow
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
        
        // Broadcast to both players if players are specified
        if (isset($this->payload['players']) && is_array($this->payload['players'])) {
            foreach ($this->payload['players'] as $player) {
                if (isset($player['id'])) {
                    $channelName = 'user-matches.' . $player['id'];
                    $channels[] = new Channel($channelName);
                    \Log::info('MatchCancelled: Broadcasting to channel: ' . $channelName);
                }
            }
        }
        
        // If no specific players, broadcast to general channel
        if (empty($channels)) {
            $channels[] = new Channel('user-matches');
            \Log::info('MatchCancelled: Broadcasting to general channel: user-matches');
        }
        
        \Log::info('MatchCancelled: Broadcasting to ' . count($channels) . ' channels', [
            'payload' => $this->payload,
            'channels' => array_map(function($channel) {
                return $channel->name;
            }, $channels)
        ]);
        
        return $channels;
    }

    public function broadcastAs(): string
    {
        return 'match-cancelled';
    }

    public function broadcastWith(): array
    {
        return $this->payload;
    }
}


