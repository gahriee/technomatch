# Competition Timer System - Hostinger Deployment Guide

This guide explains how to set up the automated competition timer system on Hostinger hosting.

## What This System Does

The automated system handles multiple scheduled tasks:

**Competition Management:**
- **`open` → `active`**: When the competition's start time is reached
- **`active` → `completed`**: When the competition's duration period ends

**Lobby Management:**
- **`waiting/ready` → `expired`**: When lobby's end_time is reached
- **Cleanup**: Removes old expired lobbies and abandoned queue entries

## Files Already Created

The following files are already set up in your Laravel application:

### 1. Console Commands
- **File**: `app/Console/Commands/UpdateCompetitionStatus.php`
- **Command**: `php artisan competitions:update-status`
- **Purpose**: Updates competition statuses based on scheduled times

- **File**: `app/Console/Commands/TimeoutLobbies.php`
- **Command**: `php artisan lobbies:timeout`
- **Purpose**: Times out lobbies that have passed their end_time

- **File**: `app/Console/Commands/CleanupQuickMatch.php`
- **Command**: `php artisan quickmatch:cleanup`
- **Purpose**: Cleans up expired queue entries and old lobbies

### 2. Schedule Service Provider
- **File**: `app/Providers/ScheduleServiceProvider.php`
- **Purpose**: Defines the schedule for all automated tasks
- **Registered in**: `bootstrap/providers.php`

## Setting Up Cron Job on Hostinger

### Step 1: Access Hostinger Control Panel

1. Log in to your Hostinger account
2. Go to **hPanel** (Control Panel)
3. Navigate to **Advanced** → **Cron Jobs**

### Step 2: Create New Cron Job

1. Click **"Create New Cron Job"**
2. Fill in the following details:

#### Basic Settings:
- **Command**: `/usr/bin/php /home/u123456789/domains/yourdomain.com/public_html/backend/artisan schedule:run`
  - Replace `u123456789` with your actual username
  - Replace `yourdomain.com` with your actual domain
  - Replace `backend` with your actual Laravel backend folder name

#### Schedule Settings:
- **Minute**: `*` (every minute)
- **Hour**: `*` (every hour)
- **Day**: `*` (every day)
- **Month**: `*` (every month)
- **Weekday**: `*` (every weekday)

#### Advanced Settings:
- **Description**: `Laravel Competition Timer Scheduler`
- **Email Notifications**: Optional (recommended for monitoring)

### Step 3: Alternative Cron Job Commands

If the above command doesn't work, try these alternatives:

#### Option 1: Direct Command
```
* * * * * /usr/bin/php /home/u123456789/domains/yourdomain.com/public_html/backend/artisan competitions:update-status >> /dev/null 2>&1
```

#### Option 2: With Full Path
```
* * * * * cd /home/u123456789/domains/yourdomain.com/public_html/backend && /usr/bin/php artisan schedule:run >> /dev/null 2>&1
```

#### Option 3: Using cPanel Style (if available)
```
* * * * * /usr/bin/php /home/u123456789/domains/yourdomain.com/public_html/backend/artisan schedule:run
```

### Step 4: Verify Your File Paths

To find your correct paths:

1. **Find your username**: Look in your hPanel dashboard
2. **Find your domain path**: Usually `/home/username/domains/yourdomain.com/public_html/`
3. **Find your Laravel backend folder**: Where you uploaded your Laravel files

## Testing the Setup

### Step 1: Test the Command Manually

SSH into your server (if available) or use Hostinger's File Manager:

```bash
cd /home/u123456789/domains/yourdomain.com/public_html/backend
php artisan schedule:list
php artisan competitions:update-status
```

### Step 2: Check Laravel Logs

Monitor the logs to see if the cron job is working:

```bash
tail -f storage/logs/laravel.log
```

Look for entries like:
```
[2025-09-17 08:45:24] local.INFO: Competition auto-started
[2025-09-17 08:45:24] local.INFO: Competition auto-completed
```

## Troubleshooting

### Common Issues:

#### 1. Cron Job Not Running
- **Check file paths**: Make sure all paths are correct
- **Check PHP path**: Use `which php` to find the correct PHP path
- **Check permissions**: Ensure Laravel files are readable

#### 2. Permission Errors
```bash
chmod -R 755 /home/u123456789/domains/yourdomain.com/public_html/backend
chown -R u123456789:u123456789 /home/u123456789/domains/yourdomain.com/public_html/backend
```

#### 3. Laravel Not Found
Make sure your Laravel installation is in the correct directory and the `artisan` file exists.

#### 4. Database Connection Issues
Ensure your `.env` file has the correct database credentials for your hosting environment.

### Getting Help:

1. **Check Hostinger Documentation**: Look for specific cron job setup guides
2. **Contact Hostinger Support**: They can help with server-specific issues
3. **Check Laravel Logs**: Always check `storage/logs/laravel.log` for errors

## Cron Job Monitoring

### Enable Email Notifications
In your Hostinger cron job settings, enable email notifications to receive alerts when:
- Cron job fails
- Cron job completes successfully
- Any errors occur

### Manual Testing Commands

You can test these commands via SSH or File Manager:

```bash
# Check if Laravel is working
php artisan --version

# List all scheduled tasks
php artisan schedule:list

# Run the competition update manually
php artisan competitions:update-status

# Check current competition statuses
php artisan competitions:check
```

## Production Considerations

### Security:
- Keep your `.env` file secure
- Use strong database passwords
- Enable SSL/HTTPS

### Performance:
- The system runs every 5 seconds, which is efficient
- Monitor server resources if you have many competitions
- Consider adjusting frequency if needed

### Backup:
- Regularly backup your database
- Keep backups of your Laravel files
- Test your backup restoration process

## Support

If you encounter issues:

1. Check the Laravel logs first
2. Verify your cron job syntax
3. Test commands manually
4. Contact Hostinger support for server-specific issues

---

**Note**: Replace all placeholder values (usernames, domains, paths) with your actual Hostinger account details.



