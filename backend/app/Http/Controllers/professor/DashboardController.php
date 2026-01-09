<?php

namespace App\Http\Controllers\professor;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\User;
use App\Models\Problem;
use App\Models\ProgressiveSubmission;
use App\Models\RankedSubmission;
use App\Models\CompetitionSubmission;
use App\Models\Competition;
use App\Models\AuditLog;
use Carbon\Carbon;

class DashboardController extends Controller
{
    public function getStats()
    {
        try {
            $user = Auth::user();
            
            if (!$user) {
                return response()->json(['error' => 'Unauthenticated user'], 401);
            }
            
            $stats = [
                'users' => User::where('role', 'student')->count(),
                'problems' => Problem::count(),
                'submissions' => ProgressiveSubmission::count() + RankedSubmission::count() + CompetitionSubmission::count(),
                'competitions' => Competition::count(),
            ];

            $stats['growth'] = [
                'users' => $this->calculateGrowth('users'),
                'problems' => $this->calculateGrowth('problems'),
                'submissions' => $this->calculateGrowth('submissions'),
                'competitions' => $this->calculateGrowth('competitions'),
            ];

            $stats['charts'] = [
                'weekly' => $this->getWeeklyData(),
                'monthly' => $this->getMonthlyData(),
                'yearly' => $this->getYearlyData(),
            ];

            $stats['problemDistribution'] = $this->getProblemDistribution();
            $stats['submissionsByType'] = $this->getSubmissionsByType();
            $stats['recentActivities'] = $this->getRecentAuditLogs();

            return response()->json($stats);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'An error occurred while loading the dashboard data.',
                'message' => config('app.debug') ? $e->getMessage() : 'Server error'
            ], 500);
        }
    }

    private function calculateGrowth($type)
    {
        $now = Carbon::now();
        $lastMonth = Carbon::now()->subMonth();
        
        switch ($type) {
            case 'users':
                $current = User::where('role', 'student')->whereMonth('created_at', $now->month)->count();
                $previous = User::where('role', 'student')->whereMonth('created_at', $lastMonth->month)->count();
                break;
            case 'problems':
                $current = Problem::whereMonth('created_at', $now->month)->count();
                $previous = Problem::whereMonth('created_at', $lastMonth->month)->count();
                break;
            case 'submissions':
                $current = ProgressiveSubmission::whereMonth('created_at', $now->month)->count() + 
                          RankedSubmission::whereMonth('created_at', $now->month)->count() +
                          CompetitionSubmission::whereMonth('created_at', $now->month)->count();
                $previous = ProgressiveSubmission::whereMonth('created_at', $lastMonth->month)->count() + 
                           RankedSubmission::whereMonth('created_at', $lastMonth->month)->count() +
                           CompetitionSubmission::whereMonth('created_at', $lastMonth->month)->count();
                break;
            case 'competitions':
                $current = Competition::whereMonth('created_at', $now->month)->count();
                $previous = Competition::whereMonth('created_at', $lastMonth->month)->count();
                break;
            default:
                return 0;
        }
        
        if ($previous == 0) {
            return $current > 0 ? 100 : 0;
        }
        
        return round((($current - $previous) / $previous) * 100, 1);
    }

    private function getWeeklyData()
    {
        $startDate = Carbon::now()->subDays(6)->startOfDay();
        $dates = [];
        
        for ($i = 0; $i < 7; $i++) {
            $date = $startDate->copy()->addDays($i);
            $dates[] = $date->format('Y-m-d');
        }
        
        $newUsers = $this->getCountsByDate(User::query(), $dates, 'created_at');
        
        $progressiveSubmissions = $this->getCountsByDate(ProgressiveSubmission::query(), $dates, 'created_at');
        $rankedSubmissions = $this->getCountsByDate(RankedSubmission::query(), $dates, 'created_at');
        $competitionSubmissions = $this->getCountsByDate(CompetitionSubmission::query(), $dates, 'created_at');
        
        $submissions = [];
        foreach ($progressiveSubmissions as $index => $count) {
            $submissions[$index] = $count + ($rankedSubmissions[$index] ?? 0) + ($competitionSubmissions[$index] ?? 0);
        }
        
        return [
            'labels' => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            'datasets' => [
                [
                    'label' => 'New Users',
                    'data' => array_values($newUsers),
                ],
                [
                    'label' => 'Submissions',
                    'data' => array_values($submissions),
                ]
            ]
        ];
    }

    private function getMonthlyData()
    {
        $startDate = Carbon::now()->startOfYear();
        $dates = [];
        $monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        
        for ($i = 0; $i < 12; $i++) {
            $date = $startDate->copy()->addMonths($i);
            $dates[$i] = $date->format('Y-m');
        }
        
        $newUsers = [];
        $submissions = [];
        
        foreach ($dates as $index => $yearMonth) {
            list($year, $month) = explode('-', $yearMonth);
            
            $newUsers[$index] = User::whereYear('created_at', $year)
                ->whereMonth('created_at', $month)
                ->count();
                
            $submissions[$index] = ProgressiveSubmission::whereYear('created_at', $year)
                ->whereMonth('created_at', $month)
                ->count() + 
                RankedSubmission::whereYear('created_at', $year)
                ->whereMonth('created_at', $month)
                ->count() +
                CompetitionSubmission::whereYear('created_at', $year)
                ->whereMonth('created_at', $month)
                ->count();
        }
        
        return [
            'labels' => $monthLabels,
            'datasets' => [
                [
                    'label' => 'New Users',
                    'data' => array_values($newUsers),
                ],
                [
                    'label' => 'Submissions',
                    'data' => array_values($submissions),
                ]
            ]
        ];
    }

    private function getYearlyData()
    {
        $currentYear = Carbon::now()->year;
        $years = range($currentYear - 4, $currentYear);
        
        $newUsers = [];
        $submissions = [];
        
        foreach ($years as $index => $year) {
            $newUsers[$index] = User::whereYear('created_at', $year)->count();
            $submissions[$index] = ProgressiveSubmission::whereYear('created_at', $year)->count() + 
                                  RankedSubmission::whereYear('created_at', $year)->count() +
                                  CompetitionSubmission::whereYear('created_at', $year)->count();
        }
        
        return [
            'labels' => array_map('strval', $years),
            'datasets' => [
                [
                    'label' => 'New Users',
                    'data' => array_values($newUsers),
                ],
                [
                    'label' => 'Submissions',
                    'data' => array_values($submissions),
                ]
            ]
        ];
    }

    private function getProblemDistribution()
    {
        $easy = Problem::where('difficulty', 'Easy')->count();
        $medium = Problem::where('difficulty', 'Medium')->count();
        $hard = Problem::where('difficulty', 'Hard')->count();
        
        return [
            'labels' => ['Easy', 'Medium', 'Hard'],
            'datasets' => [
                [
                    'label' => 'Problems by Difficulty',
                    'data' => [$easy, $medium, $hard],
                ]
            ]
        ];
    }

    private function getSubmissionsByType()
    {
        $accepted = 0;
        $wrongAnswer = 0;
        $timeLimit = 0;
        $memoryLimit = 0;
        $runtimeError = 0;
        
        $progressiveSubmissions = ProgressiveSubmission::select('status')->get();
        foreach ($progressiveSubmissions as $submission) {
            $this->incrementStatusCount($submission->status, $accepted, $wrongAnswer, $timeLimit, $memoryLimit, $runtimeError);
        }
        
        $rankedSubmissions = RankedSubmission::select('test_case_results')->whereNotNull('test_case_results')->get();
        foreach ($rankedSubmissions as $submission) {
            $testResults = $submission->test_case_results ?? [];
            foreach ($testResults as $result) {
                if (is_array($result)) {
                    foreach ($result as $status) {
                        $this->incrementStatusCount($status, $accepted, $wrongAnswer, $timeLimit, $memoryLimit, $runtimeError);
                    }
                } else {
                    $this->incrementStatusCount($result, $accepted, $wrongAnswer, $timeLimit, $memoryLimit, $runtimeError);
                }
            }
        }
        
        $competitionSubmissions = CompetitionSubmission::select('test_case_results')->whereNotNull('test_case_results')->get();
        foreach ($competitionSubmissions as $submission) {
            $testResults = $submission->test_case_results ?? [];
            foreach ($testResults as $result) {
                if (is_array($result)) {
                    foreach ($result as $status) {
                        $this->incrementStatusCount($status, $accepted, $wrongAnswer, $timeLimit, $memoryLimit, $runtimeError);
                    }
                } else {
                    $this->incrementStatusCount($result, $accepted, $wrongAnswer, $timeLimit, $memoryLimit, $runtimeError);
                }
            }
        }
        
        return [
            'labels' => ['Accepted', 'Wrong Answer', 'Time Limit', 'Memory Limit', 'Runtime Error'],
            'datasets' => [
                [
                    'label' => 'Submissions',
                    'data' => [$accepted, $wrongAnswer, $timeLimit, $memoryLimit, $runtimeError],
                ]
            ]
        ];
    }
    
    private function incrementStatusCount($status, &$accepted, &$wrongAnswer, &$timeLimit, &$memoryLimit, &$runtimeError)
    {
        switch (strtolower(trim($status))) {
            case 'accepted':
                $accepted++;
                break;
            case 'wrong answer':
                $wrongAnswer++;
                break;
            case 'time limit exceeded':
                $timeLimit++;
                break;
            case 'memory limit exceeded':
                $memoryLimit++;
                break;
            case 'runtime error':
                $runtimeError++;
                break;
        }
    }

    private function getRecentAuditLogs()
    {
        $logs = AuditLog::orderByDesc('occurred_at')
            ->limit(10)
            ->get([
                'id',
                'occurred_at',
                'user_id',
                'user_role',
                'action',
                'entity',
                'entity_id',
                'ip_address',
            ]);

        $items = $logs->map(function ($log) {
            $type = match (strtolower((string) $log->entity)) {
                'users', 'user' => 'users',
                'problems', 'problem' => 'problems',
                default => 'primary',
            };

            $title = sprintf('%s %s', strtoupper((string) $log->action), (string) $log->entity);
            $description = trim(sprintf(
                'User %s (%s) %s %s %s from %s',
                $log->user_id ?? 'guest',
                $log->user_role ?? 'n/a',
                strtoupper((string) $log->action),
                (string) $log->entity,
                $log->entity_id ? "#{$log->entity_id}" : '',
                $log->ip_address ?? 'unknown IP'
            ));

            return [
                'id' => $log->id,
                'type' => $type,
                'title' => $title,
                'description' => $description,
                'time' => Carbon::parse($log->occurred_at)->diffForHumans(),
            ];
        })->toArray();

        return [
            'items' => $items,
        ];
    }

    private function getCountsByDate($query, $dates, $dateColumn)
    {
        $result = [];
        
        foreach ($dates as $index => $date) {
            if (strpos($date, '-') !== false) {
                list($year, $month, $day) = explode('-', $date);
                
                $count = $query->whereYear($dateColumn, $year)
                    ->whereMonth($dateColumn, $month)
                    ->whereDay($dateColumn, $day)
                    ->count();
            } else {
                list($year, $month) = explode('-', $date);
                
                $count = $query->whereYear($dateColumn, $year)
                    ->whereMonth($dateColumn, $month)
                    ->count();
            }
            
            $result[$index] = $count;
        }
        
        return $result;
    }
}