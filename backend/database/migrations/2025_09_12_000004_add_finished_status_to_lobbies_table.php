<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Add 'finished' to the status enum
        DB::statement("ALTER TABLE lobbies MODIFY COLUMN status ENUM('waiting', 'cancelled', 'expired', 'ready', 'finished') DEFAULT 'waiting'");
    }

    public function down(): void
    {
        // Remove 'finished' from the status enum
        DB::statement("ALTER TABLE lobbies MODIFY COLUMN status ENUM('waiting', 'cancelled', 'expired', 'ready') DEFAULT 'waiting'");
    }
};
