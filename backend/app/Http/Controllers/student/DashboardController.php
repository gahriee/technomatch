<?php

namespace App\Http\Controllers\student;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\User;
use App\Models\UserDashboardStat;
use App\Models\UserProblemProgress;
use App\Models\Leaderboard;
use App\Models\Rank;
use App\Models\RankedHistory;
use App\Models\Problem;
use Carbon\Carbon;

class DashboardController extends Controller
{
    public function dashboard(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthenticated'], 401);
        }

        try {
            $data = [
                'overall'        => $this->getOverallStats($user->id),
                'profile'        => $this->getProfile($user->id),
                'rank'           => $this->getRank($user->id),
                'ranked_stats'   => $this->getRankedStats($user->id),
                'competition'    => $this->getCompetitionStats($user->id),
                'recent_matches' => $this->getRecentMatches($user->id),
                'leaderboard'    => $this->getLeaderboard(),
            ];
        } catch (\Exception $e) {
            return response()->json(['status' => 'error', 'message' => 'Failed to fetch dashboard data'], 500);
        }

        return response()->json(['status' => 'success', 'data' => $data]);
    }

    private function getOverallStats(int $userId): array
    {
        $row = UserDashboardStat::where('user_id', $userId)->first();

        return [
            'problems_solved'  => UserProblemProgress::getSolvedCount($userId),
            'solved_this_week' => UserProblemProgress::getSolvedThisWeek($userId),
            'win_rate'         => (float) ($row->win_rate ?? 0),
            'win_rate_change'  => (float) ($row->win_rate_change ?? 0),
        ];
    }

    private function getProfile(int $userId): array
    {
        $profile = User::with('profile')->find($userId)?->profile;

        return [
            'first_name' => $profile?->first_name,
            'last_name'  => $profile?->last_name,
            'username'   => $profile?->username,
            'gender'     => $profile?->gender,
            'bio'        => $profile?->bio,
            'university' => $profile?->university ?: 'Unknown University',
            'avatar'     => $profile?->avatar,
        ];
    }

    private function getRank(int $userId): array
    {
        $userRow = Leaderboard::global()->byUser($userId)->first();
        $points = (int) ($userRow->points ?? 0);

        $position = null;
        $topPct = null;

        if ($userRow) {
            $total = Leaderboard::global()->count();
            $position = Leaderboard::global()->where('points', '>', $userRow->points)->count() + 1;
            $topPct = $total > 0 ? round(($position / $total) * 100, 1) : null;
        }

        $rankModel = ($userRow && $userRow->rank_order) 
            ? Rank::where('order', $userRow->rank_order)->first() 
            : null;

        $rankModel ??= Rank::orderBy('order', 'asc')->first();

        return [
            'position'        => $position,
            'top_percentage'  => $topPct,
            'points'          => $points,
            'rank'            => $rankModel?->title ?? 'Unranked',
            'rank_min_points' => 0,
            'rank_max_points' => 100,
            'icon'            => $rankModel?->icon,
            'color'           => $rankModel?->color ?: '#6b7280',
        ];
    }

    private function getRankedStats(int $userId): array
    {
        $row = UserDashboardStat::where('user_id', $userId)->first();
        $wins = (int) ($row->ranked_wins ?? 0);
        $losses = (int) ($row->ranked_losses ?? 0);
        $draws = (int) ($row->ranked_draws ?? 0);

        return [
            'rankedWins'    => $wins,
            'rankedLosses'  => $losses,
            'rankedDraws'   => $draws,
            'rankedMatches' => (int) ($row->ranked_matches ?? ($wins + $losses + $draws)),
        ];
    }

    private function getCompetitionStats(int $userId): array
    {
        $row = UserDashboardStat::where('user_id', $userId)->first();
        $first = (int) ($row->br_firsts ?? 0);
        $second = (int) ($row->br_seconds ?? 0);
        $third = (int) ($row->br_thirds ?? 0);

        return [
            'first'  => $first,
            'second' => $second,
            'third'  => $third,
            'total'  => (int) ($row->br_matches ?? ($first + $second + $third)),
        ];
    }

    private function getRecentMatches(int $userId): array
    {
        $recentMatches = RankedHistory::with(['lobby.rankedProblems.problem'])
            ->where('user_id', $userId)
            ->orderBy('created_at', 'desc')
            ->limit(3)
            ->get();

        return $recentMatches->map(function ($match) use ($userId) {
            $lobby = $match->lobby;
            if (!$lobby) return null;

            $opponentId = $lobby->player1_id == $userId ? $lobby->player2_id : $lobby->player1_id;
            $opponent = User::with('profile')->find($opponentId);
            $opponentName = $opponent->profile?->username ?? $opponent->email ?? 'Unknown';

            $result = 'draw';
            if ($match->finished_at) {
                $p1Score = RankedHistory::where('lobby_id', $lobby->id)->where('user_id', $lobby->player1_id)->first()?->total_score ?? 0;
                $p2Score = RankedHistory::where('lobby_id', $lobby->id)->where('user_id', $lobby->player2_id)->first()?->total_score ?? 0;

                if ($p1Score > $p2Score) $result = $lobby->player1_id == $userId ? 'win' : 'loss';
                elseif ($p2Score > $p1Score) $result = $lobby->player2_id == $userId ? 'win' : 'loss';
            }

            $problems = [];
            $testCaseScoresByProblem = [];

            if ($lobby->rankedProblems) {
                foreach ($lobby->rankedProblems as $rp) {
                    if ($rp->problem) {
                        $problems[] = [
                            'id' => $rp->problem->id,
                            'title' => $rp->problem->title,
                            'difficulty' => $rp->difficulty,
                            'testcase_score' => $rp->testcase_score
                        ];
                        $testCaseScoresByProblem[$rp->problem->id] = [];
                    }
                }
            }

            foreach ($match->per_testcase_scores ?? [] as $key => $value) {
                if (is_string($key) && strpos($key, '_') !== false) {
                    [$pId, $tcIdx] = explode('_', $key);
                    if (isset($testCaseScoresByProblem[(int)$pId])) {
                        $testCaseScoresByProblem[(int)$pId][(int)$tcIdx - 1] = $value;
                    }
                } else {
                    $pId = (int)$key;
                    if (is_array($value) && isset($testCaseScoresByProblem[$pId])) {
                        foreach ($value as $tcIdx => $score) {
                            $testCaseScoresByProblem[$pId][$tcIdx - 1] = $score;
                        }
                    }
                }
            }

            foreach ($testCaseScoresByProblem as $pId => &$scores) {
                $expected = 3;
                $actualProblem = Problem::find($pId);
                if ($actualProblem) $expected = $actualProblem->testCases()->count();

                for ($i = 0; $i < $expected; $i++) {
                    if (!isset($scores[$i])) $scores[$i] = 0;
                }
                ksort($scores);
            }

            $problemTitle = count($problems) === 1 ? $problems[0]['title'] : (empty($problems) ? 'Problem Match' : count($problems) . ' Problems Match');

            return [
                'lobby_id'           => $lobby->id,
                'user_id'            => $userId,
                'points_change'      => $match->points_change ?? 0,
                'submission_count'   => $match->submission_count ?? 0,
                'total_score'        => $match->total_score ?? 0,
                'total_alt_attempts' => $match->total_alt_attempts ?? 0,
                'per_problem_scores' => $match->per_problem_scores ?? [],
                'per_testcase_scores'=> $testCaseScoresByProblem,
                'finished_at'        => $match->finished_at ? Carbon::parse($match->finished_at, 'Asia/Manila')->toISOString() : null,
                'opponent'           => $opponentName,
                'result'             => $result,
                'problem_title'      => $problemTitle,
                'match_time'         => $match->created_at ? $match->created_at->format('M j, Y g:i A') : 'Unknown',
                'problems'           => $problems,
            ];
        })->filter()->values()->toArray();
    }

    private function getLeaderboard(): array
    {
        $leaders = Leaderboard::with(['user.profile'])
            ->global()
            ->whereHas('user', fn($q) => $q->where('role', 'student'))
            ->orderBy('rank_order', 'desc')
            ->orderBy('points', 'desc')
            ->orderBy('rating', 'desc')
            ->limit(3)
            ->get();

        $ranks = Rank::whereIn('order', $leaders->pluck('rank_order')->unique())->get()->keyBy('order');

        return $leaders->map(function ($leader) use ($ranks) {
            $rank = $ranks->get($leader->rank_order);
            $stats = UserDashboardStat::where('user_id', $leader->user_id)->first();

            return [
                'user_id'        => $leader->user_id,
                'username'       => $leader->user->profile?->username ?? $leader->user->email ?? 'Unknown',
                'points'         => $leader->points,
                'win_rate'       => $stats->win_rate ?? 0,
                'avatar'         => $leader->user->profile?->avatar,
                'matches_played' => $stats->ranked_matches ?? 0,
                'rank_title'     => $rank?->title ?? 'Unranked',
                'rank_color'     => $rank?->color ?? '#6B7280',
            ];
        })->toArray();
    }
}