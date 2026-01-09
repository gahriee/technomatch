<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\MatchQueue;
use App\Models\MatchRequest;
use App\Models\Lobby;
use Carbon\Carbon;

class CleanupQuickMatch extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'quickmatch:cleanup';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Clean up abandoned quick match queue entries and expired match requests';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Starting QuickMatch cleanup...');

        $cleaned = 0;

        // Use a single "now" timestamp in Manila for consistency
        $now = Carbon::now('Asia/Manila');

        // -------------------------------
        // 1. Clean up queue entries older than 30 minutes
        // -------------------------------
        $expiredQueueEntries = MatchQueue::where('created_at', '<', $now->copy()->subMinutes(30))->get();
        foreach ($expiredQueueEntries as $entry) {
            $this->line("Removing expired queue entry for user {$entry->user_id}");
            $entry->delete();
            $cleaned++;
        }

        // -------------------------------
        // 2. Clean up match requests older than 10 minutes
        // -------------------------------
        $expiredMatchRequests = MatchRequest::where('created_at', '<', $now->copy()->subMinutes(10))
            ->where('status', 'pending')
            ->get();
        foreach ($expiredMatchRequests as $request) {
            $this->line("Removing expired match request {$request->id}");
            $request->delete();
            $cleaned++;
        }

        // -------------------------------
        // 3. Clean up abandoned lobbies older than 1 hour
        // -------------------------------
        $expiredLobbies = Lobby::where('created_at', '<', $now->copy()->subHour())
            ->where('status', 'waiting')
            ->get();
        foreach ($expiredLobbies as $lobby) {
            $this->line("Removing abandoned lobby {$lobby->id}");
            $lobby->delete();
            $cleaned++;
        }

        // -------------------------------
        // 4. Clean up expired lobbies older than 24 hours (final cleanup)
        // -------------------------------
        $oldExpiredLobbies = Lobby::where('status', Lobby::STATUS_EXPIRED)
            ->where('updated_at', '<', $now->copy()->subDay())
            ->get();
        foreach ($oldExpiredLobbies as $lobby) {
            $this->line("Removing old expired lobby {$lobby->id}");
            $lobby->delete();
            $cleaned++;
        }

        $this->info("QuickMatch cleanup completed. Removed {$cleaned} expired entries.");

        return 0;
    }
}
