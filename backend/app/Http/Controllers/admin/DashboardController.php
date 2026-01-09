<?php

namespace App\Http\Controllers\admin;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Auth;
use App\Models\User;
use App\Models\Problem;
use App\Models\ProgressiveSubmission;
use App\Models\RankedSubmission;
use App\Models\CompetitionSubmission;
use App\Models\Rank;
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
                'staff' => User::whereIn('role', ['admin', 'professor'])->count(),
                'problems' => Problem::count(),
                'ranks' => Rank::count(),
                'growth' => [
                    'users' => $this->calculateGrowth('users'),
                    'staff' => $this->calculateGrowth('staff'),
                    'problems' => $this->calculateGrowth('problems'),
                    'ranks' => $this->calculateGrowth('ranks'),
                ],
                'charts' => [
                    'weekly' => $this->getWeeklyData(),
                    'monthly' => $this->getMonthlyData(),
                    'yearly' => $this->getYearlyData(),
                ],
                'problemDistribution' => $this->getProblemDistribution(),
                'submissionsByType' => $this->getSubmissionsByType(),
                'recentActivities' => $this->getRecentAuditLogs(),
            ];

            return response()->json($stats);
        } catch (\Exception $e) {
            \Log::error('Admin dashboard error: ' . $e->getMessage(), [
                'file' => $e->getFile(),
                'line' => $e->getLine()
            ]);
            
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
        $current = 0;
        $previous = 0;
        
        switch ($type) {
            case 'users':
                $current = User::where('role', 'student')->whereMonth('created_at', $now->month)->count();
                $previous = User::where('role', 'student')->whereMonth('created_at', $lastMonth->month)->count();
                break;
            case 'staff':
                $current = User::whereIn('role', ['admin', 'professor'])->whereMonth('created_at', $now->month)->count();
                $previous = User::whereIn('role', ['admin', 'professor'])->whereMonth('created_at', $lastMonth->month)->count();
                break;
            case 'problems':
                $current = Problem::whereMonth('created_at', $now->month)->count();
                $previous = Problem::whereMonth('created_at', $lastMonth->month)->count();
                break;
            case 'ranks':
                $current = Rank::whereMonth('created_at', $now->month)->count();
                $previous = Rank::whereMonth('created_at', $lastMonth->month)->count();
                break;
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
            $dates[] = $startDate->copy()->addDays($i)->format('Y-m-d');
        }
        
        $newUsers = $this->getCountsByDate(User::query(), $dates, 'created_at');
        
        $progCount = $this->getCountsByDate(ProgressiveSubmission::query(), $dates, 'created_at');
        $rankCount = $this->getCountsByDate(RankedSubmission::query(), $dates, 'created_at');
        $compCount = $this->getCountsByDate(CompetitionSubmission::query(), $dates, 'created_at');
        
        $submissions = [];
        foreach ($progCount as $index => $count) {
            $submissions[$index] = $count + ($rankCount[$index] ?? 0) + ($compCount[$index] ?? 0);
        }
        
        return [
            'labels' => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            'datasets' => [
                ['label' => 'New Users', 'data' => array_values($newUsers)],
                ['label' => 'Submissions', 'data' => array_values($submissions)]
            ]
        ];
    }

    private function getMonthlyData()
    {
        $startDate = Carbon::now()->startOfYear();
        $dates = [];
        $monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        
        for ($i = 0; $i < 12; $i++) {
            $dates[$i] = $startDate->copy()->addMonths($i)->format('Y-m');
        }
        
        $newUsers = [];
        $submissions = [];
        
        foreach ($dates as $index => $yearMonth) {
            list($year, $month) = explode('-', $yearMonth);
            
            $newUsers[$index] = User::whereYear('created_at', $year)
                ->whereMonth('created_at', $month)
                ->count();
                
            $submissions[$index] = ProgressiveSubmission::whereYear('created_at', $year)->whereMonth('created_at', $month)->count() + 
                RankedSubmission::whereYear('created_at', $year)->whereMonth('created_at', $month)->count() +
                CompetitionSubmission::whereYear('created_at', $year)->whereMonth('created_at', $month)->count();
        }
        
        return [
            'labels' => $monthLabels,
            'datasets' => [
                ['label' => 'New Users', 'data' => array_values($newUsers)],
                ['label' => 'Submissions', 'data' => array_values($submissions)]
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
                ['label' => 'New Users', 'data' => array_values($newUsers)],
                ['label' => 'Submissions', 'data' => array_values($submissions)]
            ]
        ];
    }

    private function getProblemDistribution()
    {
        return [
            'labels' => ['Easy', 'Medium', 'Hard'],
            'datasets' => [[
                'label' => 'Problems by Difficulty',
                'data' => [
                    Problem::where('difficulty', 'Easy')->count(),
                    Problem::where('difficulty', 'Medium')->count(),
                    Problem::where('difficulty', 'Hard')->count()
                ],
            ]]
        ];
    }

    private function getSubmissionsByType()
    {
        $stats = [
            'accepted' => 0,
            'wrong answer' => 0,
            'time limit exceeded' => 0,
            'memory limit exceeded' => 0,
            'runtime error' => 0
        ];

        $increment = function($status) use (&$stats) {
            $key = strtolower(trim($status));
            if (isset($stats[$key])) {
                $stats[$key]++;
            }
        };

        foreach (ProgressiveSubmission::cursor() as $submission) {
            $increment($submission->status);
        }
        
        $ranked = RankedSubmission::whereNotNull('test_case_results')->cursor();
        foreach ($ranked as $submission) {
            foreach ($submission->test_case_results ?? [] as $result) {
                if (is_array($result)) {
                    foreach ($result as $status) $increment($status);
                } else {
                    $increment($result);
                }
            }
        }
        
        $competition = CompetitionSubmission::whereNotNull('test_case_results')->cursor();
        foreach ($competition as $submission) {
            foreach ($submission->test_case_results ?? [] as $result) {
                if (is_array($result)) {
                    foreach ($result as $status) $increment($status);
                } else {
                    $increment($result);
                }
            }
        }
        
        return [
            'labels' => ['Accepted', 'Wrong Answer', 'Time Limit', 'Memory Limit', 'Runtime Error'],
            'datasets' => [[
                'label' => 'Submissions',
                'data' => array_values($stats),
            ]]
        ];
    }

    private function getRecentAuditLogs()
    {
        $logs = AuditLog::orderByDesc('occurred_at')
            ->limit(5)
            ->get(['id', 'occurred_at', 'user_id', 'user_role', 'action', 'entity', 'entity_id', 'ip_address']);

        return [
            'items' => $logs->map(function ($log) {
                return [
                    'id' => $log->id,
                    'type' => match (strtolower((string) $log->entity)) {
                        'users', 'user', 'problems', 'problem' => strtolower($log->entity) . 's',
                        default => 'primary',
                    },
                    'title' => sprintf('%s %s', strtoupper((string) $log->action), (string) $log->entity),
                    'description' => sprintf(
                        'User %s (%s) %s %s %s from %s',
                        $log->user_id ?? 'guest',
                        $log->user_role ?? 'n/a',
                        strtoupper((string) $log->action),
                        (string) $log->entity,
                        $log->entity_id ? "#{$log->entity_id}" : '',
                        $log->ip_address ?? 'unknown IP'
                    ),
                    'time' => Carbon::parse($log->occurred_at)->diffForHumans(),
                ];
            })->toArray(),
        ];
    }

    private function getCountsByDate($query, $dates, $dateColumn)
    {
        $result = [];
        
        foreach ($dates as $index => $date) {
            $q = clone $query;
            
            if (strpos($date, '-') !== false && strlen($date) > 7) {
                list($year, $month, $day) = explode('-', $date);
                $result[$index] = $q->whereYear($dateColumn, $year)
                    ->whereMonth($dateColumn, $month)
                    ->whereDay($dateColumn, $day)
                    ->count();
            } else {
                list($year, $month) = explode('-', $date);
                $result[$index] = $q->whereYear($dateColumn, $year)
                    ->whereMonth($dateColumn, $month)
                    ->count();
            }
        }
        
        return $result;
    }
}