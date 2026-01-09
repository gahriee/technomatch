<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Competition;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class UpdateCompetitionStatus extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'competitions:update-status';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Update competition statuses based on their scheduled times and durations';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        date_default_timezone_set('Asia/Manila');

        $this->info('Starting competition status updates...');
        $now = Carbon::now('Asia/Manila');

        $started = 0;
        $completed = 0;
        $fixed = 0;

        $cronLogFile = __DIR__ . '/cron_execution.log';

        try {
            // -------------------------------
            // Start competitions (open -> active)
            // -------------------------------
            Competition::where('status', 'open')
                ->whereNotNull('date')
                ->whereNotNull('time')
                ->chunk(100, function ($competitions) use ($now, &$started) {
                    foreach ($competitions as $competition) {
                        $competitionDateTime = $this->getCompetitionDateTime($competition);

                        if (!$competitionDateTime) {
                            Log::warning('Invalid competition datetime', ['competition_id' => $competition->id]);
                            continue;
                        }

                        if ($now->greaterThanOrEqualTo($competitionDateTime)) {
                            DB::transaction(function () use ($competition, $now, &$started) {
                                $endedAt = $now->copy()->addMinutes($competition->duration);

                                $competition->update([
                                    'status' => 'active',
                                    'ended_at' => $endedAt
                                ]);

                                $started++;

                                Log::info('Competition auto-started', [
                                    'competition_id' => $competition->id,
                                    'title' => $competition->title,
                                    'scheduled_time' => $competition->date . ' ' . $competition->time,
                                    'actual_start_time_manila' => $now->toDateTimeString(),
                                    'ended_at_manila' => $endedAt->toDateTimeString(),
                                    'duration_minutes' => $competition->duration
                                ]);
                            });
                        }
                    }
                });

            // -------------------------------
            // Complete competitions (active -> completed)
            // -------------------------------
            Competition::where('status', 'active')
                ->whereNotNull('ended_at')
                ->chunk(100, function ($competitions) use ($now, &$completed) {
                    foreach ($competitions as $competition) {
                        if ($now->greaterThanOrEqualTo($competition->ended_at)) {
                            DB::transaction(function () use ($competition, &$completed, $now) {
                                $competition->update([
                                    'status' => 'completed'
                                ]);
                                $completed++;

                                Log::info('Competition auto-completed', [
                                    'competition_id' => $competition->id,
                                    'title' => $competition->title,
                                    'scheduled_end_time' => $competition->ended_at->toDateTimeString(),
                                    'actual_end_time' => $now->toDateTimeString(),
                                    'duration_minutes' => $competition->duration
                                ]);
                            });
                        }
                    }
                });

            // -------------------------------
            // Fix competitions with ended_at too far in future
            // -------------------------------
            Competition::where('status', 'active')
                ->where('ended_at', '>', $now->copy()->addHours(24))
                ->chunk(100, function ($competitions) use ($now, &$fixed) {
                    foreach ($competitions as $competition) {
                        DB::transaction(function () use ($competition, $now, &$fixed) {
                            $oldEndedAt = $competition->ended_at;
                            $correctEndedAt = $now->copy()->addMinutes($competition->duration);

                            $competition->update(['ended_at' => $correctEndedAt]);
                            $fixed++;

                            Log::info('Fixed competition ended_at time', [
                                'competition_id' => $competition->id,
                                'old_ended_at' => $oldEndedAt->toDateTimeString(),
                                'new_ended_at' => $correctEndedAt->toDateTimeString(),
                                'duration_minutes' => $competition->duration
                            ]);
                        });
                    }
                });

            // -------------------------------
            // Summary log
            // -------------------------------
            $this->info("Competitions started: {$started}, completed: {$completed}, fixed: {$fixed}");

            if ($started + $completed + $fixed > 0) {
                Log::info('Competition status update summary', [
                    'started' => $started,
                    'completed' => $completed,
                    'fixed' => $fixed,
                    'timestamp' => $now->toDateTimeString()
                ]);
            }

            // -------------------------------
            // Write to cron_execution.log
            // -------------------------------
            $summaryLine = sprintf(
                "[%s Asia/Manila] OK | started=%d completed=%d fixed=%d\n",
                $now->toDateTimeString(),
                $started,
                $completed,
                $fixed
            );
            file_put_contents($cronLogFile, $summaryLine, FILE_APPEND);

        } catch (\Exception $e) {
            $this->error('Error updating competition statuses: ' . $e->getMessage());

            Log::error('Competition status update failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            $errorLine = sprintf(
                "[%s Asia/Manila] ERROR: %s\n",
                $now->toDateTimeString(),
                $e->getMessage()
            );
            file_put_contents($cronLogFile, $errorLine, FILE_APPEND);

            return 1;
        }

        return 0;
    }

    /**
     * Get the competition date and time as a Carbon instance
     */
    private function getCompetitionDateTime(Competition $competition): ?Carbon
    {
        try {
            if (!$competition->date || !$competition->time) {
                return null;
            }

            $dateString = $competition->date instanceof \DateTimeInterface
                ? $competition->date->format('Y-m-d')
                : $competition->date;

            $timeString = $competition->time;
            if (str_contains($timeString, ' ')) {
                $timeString = date('H:i', strtotime($timeString));
            } else {
                $timeString = substr($timeString, 0, 5);
            }

            return Carbon::createFromFormat('Y-m-d H:i', $dateString . ' ' . $timeString, 'Asia/Manila');
        } catch (\Exception $e) {
            Log::warning('Failed to parse competition datetime', [
                'competition_id' => $competition->id,
                'date' => $competition->date,
                'time' => $competition->time,
                'error' => $e->getMessage()
            ]);

            return null;
        }
    }
}
