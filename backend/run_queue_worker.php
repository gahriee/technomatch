<?php

/**
 * Standalone PHP file to run Laravel queue worker
 * This file can be executed directly by cron jobs or as a daemon
 * 
 * Usage:
 * - As cron job: * * * * * php /path/to/run_queue_worker.php
 * - As daemon: php /path/to/run_queue_worker.php --daemon
 * - One-time: php /path/to/run_queue_worker.php --once
 */

// Set the working directory to the Laravel project root
$laravelPath = __DIR__;

// Change to Laravel directory
chdir($laravelPath);

// Set up Laravel environment
require_once $laravelPath . '/vendor/autoload.php';

// Bootstrap Laravel application
$app = require_once $laravelPath . '/bootstrap/app.php';

// Parse command line arguments
$options = getopt('', ['daemon', 'once', 'timeout:', 'tries:', 'sleep:', 'max-time:']);

$daemon = isset($options['daemon']);
$once = isset($options['once']);
$timeout = isset($options['timeout']) ? (int)$options['timeout'] : 60;
$tries = isset($options['tries']) ? (int)$options['tries'] : 3;
$sleep = isset($options['sleep']) ? (int)$options['sleep'] : 3;
$maxTime = isset($options['max-time']) ? (int)$options['max-time'] : 3600; // 1 hour default

try {
    // Get the kernel
    $kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
    
    $startTime = time();
    $processedJobs = 0;
    
    if ($once) {
        // Process one job and exit
        $exitCode = $kernel->call('queue:work', [
            '--once' => true,
            '--timeout' => $timeout,
            '--tries' => $tries,
            '--sleep' => $sleep
        ]);
        
        $timestamp = date('Y-m-d H:i:s');
        echo "Queue worker executed once at {$timestamp}\n";
        echo "Exit code: {$exitCode}\n";
        
    } elseif ($daemon) {
        // Run as daemon (continuous processing)
        echo "Starting queue worker daemon...\n";
        
        while (true) {
            // Check if we've exceeded max time
            if ((time() - $startTime) > $maxTime) {
                echo "Max time reached ({$maxTime}s), stopping daemon\n";
                break;
            }
            
            $exitCode = $kernel->call('queue:work', [
                '--once' => true,
                '--timeout' => $timeout,
                '--tries' => $tries,
                '--sleep' => $sleep
            ]);
            
            $processedJobs++;
            
            // If no jobs were processed, sleep for a bit
            if ($exitCode !== 0) {
                sleep($sleep);
            }
            
            // Log every 100 jobs
            if ($processedJobs % 100 === 0) {
                $timestamp = date('Y-m-d H:i:s');
                echo "Processed {$processedJobs} jobs at {$timestamp}\n";
            }
        }
        
    } else {
        // Default: process jobs for a limited time then exit
        $exitCode = $kernel->call('queue:work', [
            '--timeout' => $timeout,
            '--tries' => $tries,
            '--sleep' => $sleep,
            '--max-time' => $maxTime
        ]);
        
        $timestamp = date('Y-m-d H:i:s');
        echo "Queue worker completed at {$timestamp}\n";
        echo "Exit code: {$exitCode}\n";
    }
    
    // Log the execution
    $timestamp = date('Y-m-d H:i:s');
    $message = "Queue worker executed successfully at {$timestamp}";
    
    // Log to error log
    error_log($message);
    
    // Also log to Laravel log if possible
    try {
        $logger = $app->make('log');
        $logger->info('Queue worker executed', [
            'timestamp' => $timestamp,
            'processed_jobs' => $processedJobs,
            'daemon' => $daemon,
            'once' => $once
        ]);
    } catch (Exception $e) {
        // Silent fail for logging
    }
    
} catch (Exception $e) {
    $timestamp = date('Y-m-d H:i:s');
    $errorMessage = "Queue worker execution failed at {$timestamp}: " . $e->getMessage();
    
    // Log error
    error_log($errorMessage);
    
    // Also log to Laravel log if possible
    try {
        $logger = $app->make('log');
        $logger->error('Queue worker execution failed', [
            'timestamp' => $timestamp,
            'error' => $e->getMessage(),
            'trace' => $e->getTraceAsString()
        ]);
    } catch (Exception $logError) {
        // Silent fail for logging
    }
    
    echo "ERROR: {$errorMessage}\n";
    exit(1);
}
