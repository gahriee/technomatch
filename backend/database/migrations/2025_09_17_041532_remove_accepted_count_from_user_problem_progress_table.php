<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('user_problem_progress', function (Blueprint $table) {
            $table->dropColumn('accepted_count');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('user_problem_progress', function (Blueprint $table) {
            $table->unsignedInteger('accepted_count')->default(0);
        });
    }
};
