<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Lobby;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class TimeoutLobbies extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'lobbies:timeout';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Timeout lobbies that have passed their end_time';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Starting lobby timeout check...');

        try {
            // Use Manila time for consistency
            $now = Carbon::now('Asia/Manila');
            $timeoutCount = 0;

            // Find lobbies that should be timed out
            $lobbiesToTimeout = Lobby::whereIn('status', [Lobby::STATUS_WAITING, Lobby::STATUS_READY])
                ->whereNotNull('end_time')
                ->where('end_time', '<=', $now)
                ->get();

            foreach ($lobbiesToTimeout as $lobby) {
                DB::transaction(function () use ($lobby, &$timeoutCount, $now) {
                    $originalStatus = $lobby->status;
                    $originalEndTime = $lobby->end_time;

                    // Update lobby status to expired and set end_time to now
                    $lobby->update([
                        'status' => Lobby::STATUS_EXPIRED,
                        'end_time' => $now
                    ]);

                    $timeoutCount++;

                    Log::info('Lobby auto-expired', [
                        'lobby_id' => $lobby->id,
                        'player1_id' => $lobby->player1_id,
                        'player2_id' => $lobby->player2_id,
                        'original_end_time' => $originalEndTime,
                        'timeout_time' => $now->toISOString(),
                        'status_before' => $originalStatus,
                        'status_after' => Lobby::STATUS_EXPIRED
                    ]);

                    // TODO: Trigger broadcasting events if needed
                    // broadcast(new LobbyExpired($lobby));
                });
            }

            $this->info("Timed out {$timeoutCount} lobbies.");

            if ($timeoutCount > 0) {
                Log::info('Lobby timeout check completed', [
                    'timeout_count' => $timeoutCount,
                    'timestamp' => $now->toISOString()
                ]);
            }

        } catch (\Exception $e) {
            $this->error('Error timing out lobbies: ' . $e->getMessage());
            Log::error('Lobby timeout check failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return 1;
        }

        return 0;
    }
}
