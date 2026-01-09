<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Broadcast;

class BroadcastServiceProvider extends ServiceProvider
{
    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Remove authentication requirement for broadcasting
        Broadcast::routes();

        // Register channel authorization callbacks
        require base_path('routes/channels.php');
    }
}


