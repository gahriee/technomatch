<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Support\Facades\Artisan;

class ScheduleServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        if ($this->app->runningInConsole()) {
            $this->app->booted(function () {
                $schedule = $this->app->make(Schedule::class);
                
                // Run competition status updates every 5 seconds
                $schedule->command('competitions:update-status')
                         ->everyFiveSeconds()
                         ->withoutOverlapping()
                         ->runInBackground();
                
                // Run QuickMatch cleanup every 5 minutes
                $schedule->command('quickmatch:cleanup')
                         ->everyFiveMinutes()
                         ->withoutOverlapping()
                         ->runInBackground();
                
                // Run lobby timeout check every 30 seconds
                $schedule->command('lobbies:timeout')
                         ->everyThirtySeconds()
                         ->withoutOverlapping()
                         ->runInBackground();
            });
        }
    }
}