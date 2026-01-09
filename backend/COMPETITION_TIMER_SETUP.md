# Competition Timer Automation Setup

This document explains how to set up automated competition status updates based on timers.

## What Was Created

### 1. Console Command
- **File**: `app/Console/Commands/UpdateCompetitionStatus.php`
- **Command**: `php artisan competitions:update-status`
- **Purpose**: Updates competition statuses based on scheduled times and durations

### 2. Scheduled Task
- **File**: `app/Providers/ScheduleServiceProvider.php`
- **Schedule**: Runs every minute
- **Purpose**: Automatically executes the competition status update command

## How It Works

The automation system:

1. **Checks for competitions to start** (`open` → `active`):
   - Finds competitions with status `open`
   - Compares current time with competition's scheduled date/time
   - Updates status to `active` when time is reached

2. **Checks for competitions to end** (`active` → `completed`):
   - Finds competitions with status `active`
   - Calculates end time (start time + duration)
   - Updates status to `completed` when end time is reached

## Setting Up the Cron Job

To make this work automatically, you need to set up a cron job on your server:

### Option 1: Laravel Scheduler (Recommended)
Add this line to your server's crontab:
```bash
* * * * * cd /path/to/your/project/backend && php artisan schedule:run >> /dev/null 2>&1
```

### Option 2: Direct Command
Add this line to your server's crontab:
```bash
* * * * * cd /path/to/your/project/backend && php artisan competitions:update-status >> /dev/null 2>&1
```

### For Windows (Task Scheduler)

#### Option 1: Continuous PowerShell Runner (Recommended for Development)

1. **Open PowerShell**

2. **Navigate to the backend directory:**
   ```powershell
   cd "C:\Users\edgar\Downloads\RE_capstone\backend"
   ```

3. **Run the continuous scheduler:**
   ```powershell
   .\run_continuous_scheduler.ps1
   ```

This will run the scheduler every 5 seconds continuously. Press Ctrl+C to stop.

#### Option 2: Using PowerShell Script (Requires Administrator)

1. **Open PowerShell as Administrator**

2. **Navigate to the backend directory:**
   ```powershell
   cd "C:\Users\edgar\Downloads\RE_capstone\backend"
   ```

3. **Run the setup script:**
   ```powershell
   .\setup_cron_job.ps1
   ```

#### Option 2: Manual Task Scheduler Setup

1. **Open Task Scheduler** (search for "Task Scheduler" in Start menu)

2. **Click "Create Basic Task"**

3. **Set task details:**
   - Name: `Laravel Competition Scheduler`
   - Description: `Runs Laravel scheduler every minute to update competition statuses`

4. **Set trigger:**
   - Choose "Daily"
   - Start date: Today
   - Start time: Current time
   - Check "Repeat task every: 1 minute"
   - For a duration of: 1 year

5. **Set action:**
   - Choose "Start a program"
   - Program/script: `C:\Users\edgar\Downloads\RE_capstone\backend\run_scheduler.bat`

6. **Finish the wizard**

#### Verify Windows Task

```cmd
schtasks /query /tn "LaravelCompetitionScheduler"
```

#### Remove Windows Task (if needed)

```cmd
schtasks /delete /tn "LaravelCompetitionScheduler"
```

## Manual Testing

You can test the system manually:

```bash
# Check if the command works
php artisan competitions:update-status

# Check scheduled tasks
php artisan schedule:list

# Run the scheduler manually
php artisan schedule:run
```

## Logging

The system logs all status updates to Laravel's log files:
- **Location**: `storage/logs/laravel.log`
- **Events**: Competition auto-start and auto-completion
- **Includes**: Competition ID, title, timestamps

## Status Flow

```
draft → open → active → completed
  ↓       ↓       ↓
manual  auto    auto
```

- **draft**: Manual status (professor creates)
- **open**: Manual status (professor publishes)
- **active**: Auto status (when start time reached)
- **completed**: Auto status (when end time reached)

## Troubleshooting

### Command Not Found
```bash
php artisan list | grep competitions
```

### Schedule Not Running
```bash
php artisan schedule:list
```

### Check Logs
```bash
tail -f storage/logs/laravel.log
```

## Requirements

- Laravel 11
- PHP 8.1+
- Database with competitions table
- Cron job or task scheduler access
