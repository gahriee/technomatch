<?php
use Illuminate\Contracts\Console\Kernel;
use Carbon\Carbon;
use Symfony\Component\Console\Output\BufferedOutput;

date_default_timezone_set('Asia/Manila');

$basePath = __DIR__; // backend folder
$cronLogFile = $basePath . '/cron_execution.log';

// -------------------------------
// Bootstrap Laravel
// -------------------------------
require_once $basePath . '/vendor/autoload.php';

$app = require_once $basePath . '/bootstrap/app.php';
$kernel = $app->make(Kernel::class);

$now = Carbon::now('Asia/Manila');

try {
    file_put_contents($cronLogFile, "[" . $now->toDateTimeString() . " Asia/Manila] Cron started\n", FILE_APPEND);

    $commands = [
        'competitions:update-status',
        'quickmatch:cleanup',
        'lobbies:timeout'
    ];

    foreach ($commands as $command) {
        $outputBuffer = new BufferedOutput();
        $exitCode = $kernel->call($command, [], $outputBuffer);
        $output = trim($outputBuffer->fetch());

        file_put_contents(
            $cronLogFile,
            "[" . $now->toDateTimeString() . " Asia/Manila] {$command} -> exit: {$exitCode}, output: {$output}\n",
            FILE_APPEND
        );
    }

} catch (\Exception $e) {
    $errorLine = "[" . $now->toDateTimeString() . " Asia/Manila] ERROR: " . $e->getMessage() . "\n";
    file_put_contents($cronLogFile, $errorLine, FILE_APPEND);

    if (isset($kernel)) {
        try {
            \Illuminate\Support\Facades\Log::error('Scheduler run failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
        } catch (\Exception $ignored) {}
    }
}
