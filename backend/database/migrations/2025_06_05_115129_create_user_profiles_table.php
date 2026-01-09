<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');

            $table->string('first_name');
            $table->string('last_name');
            $table->string('username')->unique();
            $table->enum('gender', ['male', 'female']);
            $table->string('avatar')->nullable();
            $table->string('bio')->nullable();
            $table->string('university')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index('gender');
            $table->index('university');
            $table->fullText(['first_name', 'last_name']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_profiles');
    }
};
