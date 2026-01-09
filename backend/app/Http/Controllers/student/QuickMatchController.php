<?php

namespace App\Http\Controllers\student;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use App\Models\MatchQueue;
use App\Models\MatchRequest;
use App\Models\Lobby;
use App\Models\User;
use App\Models\Rank;
use App\Models\RankedHistory;
use App\Models\Leaderboard;
use App\Events\MatchFound;
use App\Events\MatchCancelled;
use App\Events\MatchExpired;
use App\Events\PlayerReady;
use Illuminate\Support\Facades\Log;

class QuickMatchController extends Controller
{
    public function joinQueue(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthenticated'], 401);
        }

        try {
            DB::transaction(function () use ($user) {
                if (MatchQueue::getUserQueueEntry($user->id)) {
                    throw new \Exception('You are already in the match queue', 400);
                }

                if ($this->hasActiveMatch($user->id)) {
                    throw new \Exception('You already have an active match', 400);
                }

                MatchQueue::create([
                    'user_id' => $user->id,
                    'status' => MatchQueue::STATUS_SEARCHING,
                ]);

                $this->findMatch($user->id);
            });

            return response()->json(['status' => 'success', 'message' => 'Joined match queue successfully']);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getCode() === 400 ? $e->getMessage() : 'Failed to join match queue',
            ], $e->getCode() === 400 ? 400 : 500);
        }
    }

    public function leaveQueue(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthenticated'], 401);
        }

        try {
            $queueEntry = MatchQueue::getUserQueueEntry($user->id);

            if (!$queueEntry) {
                return response()->json(['status' => 'error', 'message' => 'You are not in the match queue'], 400);
            }

            $queueEntry->update(['status' => MatchQueue::STATUS_CANCELLED]);

            return response()->json(['status' => 'success', 'message' => 'Left match queue successfully']);

        } catch (\Exception $e) {
            return response()->json(['status' => 'error', 'message' => 'Failed to leave match queue'], 500);
        }
    }

    public function getQueueStatus(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthenticated'], 401);
        }

        try {
            $queueEntry = MatchQueue::getUserQueueEntry($user->id);
            $activeMatch = $this->getActiveMatch($user->id);

            return response()->json([
                'status' => 'success',
                'data' => [
                    'in_queue' => (bool)$queueEntry,
                    'queue_status' => $queueEntry?->status,
                    'queue_joined_at' => $queueEntry?->created_at,
                    'active_match' => $activeMatch,
                ],
            ]);

        } catch (\Exception $e) {
            return response()->json(['status' => 'error', 'message' => 'Failed to get queue status'], 500);
        }
    }

    private function findMatch($newUserId)
    {
        $opponent = MatchQueue::findMatchForUser($newUserId);

        if ($opponent) {
            $this->createMatch($newUserId, $opponent->user_id);
            return true;
        }

        $waiters = MatchQueue::where('user_id', '!=', $newUserId)
            ->where('status', MatchQueue::STATUS_SEARCHING)
            ->orderBy('created_at', 'asc')
            ->get();
        
        if ($waiters->isEmpty()) return false;

        foreach ($waiters as $waiter) {
            $opponent = MatchQueue::findMatchForUser($waiter->user_id);

            if ($opponent && $opponent->user_id == $newUserId) {
                $this->createMatch($waiter->user_id, $opponent->user_id);
                return true;
            }
        }

        return false;
    }

    private function createMatch($player1Id, $player2Id)
    {
        $player1Queue = MatchQueue::where('user_id', $player1Id)->where('status', MatchQueue::STATUS_SEARCHING)->first();
        $player2Queue = MatchQueue::where('user_id', $player2Id)->where('status', MatchQueue::STATUS_SEARCHING)->first();

        if (!$player1Queue || !$player2Queue) {
            throw new \Exception("Match creation failed, player not found in queue."); 
        }

        $matchRequest = MatchRequest::create([
            'player1_id' => $player1Id,
            'player2_id' => $player2Id,
            'status' => MatchRequest::STATUS_PENDING,
        ]);

        $lobby = Lobby::create([
            'match_request_id' => $matchRequest->id,
            'player1_id' => $player1Id,
            'player2_id' => $player2Id,
            'status' => Lobby::STATUS_WAITING,
            'player1_response' => 'pending',
            'player2_response' => 'pending',
        ]);

        MatchQueue::updateMatchedUsersStatus($player1Id, $player2Id, MatchQueue::STATUS_MATCHED);

        try {
            $player1 = User::with('profile')->find($player1Id);
            $player2 = User::with('profile')->find($player2Id);

            $lb1 = Leaderboard::where('user_id', $player1->id)->orderByDesc('updated_at')->first();
            $lb2 = Leaderboard::where('user_id', $player2->id)->orderByDesc('updated_at')->first();
            $rank1 = $lb1 ? Rank::where('order', $lb1->rank_order)->first() : null;
            $rank2 = $lb2 ? Rank::where('order', $lb2->rank_order)->first() : null;

            $payload = [
                'match_id' => $matchRequest->id,
                'lobby_id' => $lobby->id,
                'created_at' => $matchRequest->created_at->toISOString(),
                'players' => [
                    [
                        'id' => $player1->id,
                        'username' => $player1->profile?->username ?? $player1->email,
                        'avatar' => $player1->profile?->avatar,
                        'rank_title' => $rank1?->title,
                        'rank_color' => $rank1?->color,
                    ],
                    [
                        'id' => $player2->id,
                        'username' => $player2->profile?->username ?? $player2->email,
                        'avatar' => $player2->profile?->avatar,
                        'rank_title' => $rank2?->title,
                        'rank_color' => $rank2?->color,
                    ],
                ],
            ];

            broadcast(new MatchFound($payload));
            
        } catch (\Throwable $e) {}

        return true;
    }

    public function lobbyReady(Request $request, $lobbyId)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthenticated'], 401);
        }

        try {
            $lobby = Lobby::getLobbyForUser($lobbyId, $user->id);
            if (!$lobby || $lobby->status !== Lobby::STATUS_WAITING) {
                return response()->json(['status' => 'error', 'message' => 'Lobby not found or not waiting'], 404);
            }

            DB::transaction(function () use ($lobby, $user) {
                $matchRequest = $lobby->matchRequest;
                if (!$matchRequest || !$matchRequest->isPending()) return;

                $lobby->setResponse($user->id, 'accepted');

                try {
                    $player1 = User::with('profile')->find($lobby->player1_id);
                    $player2 = User::with('profile')->find($lobby->player2_id);
                    $lb1 = Leaderboard::where('user_id', $player1->id)->orderByDesc('updated_at')->first();
                    $lb2 = Leaderboard::where('user_id', $player2->id)->orderByDesc('updated_at')->first();
                    $rank1 = $lb1 ? Rank::where('order', $lb1->rank_order)->first() : null;
                    $rank2 = $lb2 ? Rank::where('order', $lb2->rank_order)->first() : null;

                    $payload = [
                        'match_request_id' => $matchRequest->id,
                        'lobby_id' => $lobby->id,
                        'user_id' => $user->id,
                        'players' => [
                            [
                                'id' => $player1->id,
                                'username' => $player1->profile?->username ?? $player1->email,
                                'avatar' => $player1->profile?->avatar,
                                'rank_title' => $rank1?->title,
                                'rank_color' => $rank1?->color,
                            ],
                            [
                                'id' => $player2->id,
                                'username' => $player2->profile?->username ?? $player2->email,
                                'avatar' => $player2->profile?->avatar,
                                'rank_title' => $rank2?->title,
                                'rank_color' => $rank2?->color,
                            ],
                        ],
                        'ready' => true,
                    ];
                    
                    broadcast(new PlayerReady($payload));
                } catch (\Throwable $e) {}

                if ($lobby->bothAccepted()) {
                    $matchRequest->update(['status' => MatchRequest::STATUS_ACCEPTED]);
                    $lobby->initializeRankedMatch();
                }
            });

            $this->cleanupExpiredMatches();

            return response()->json(['status' => 'success', 'message' => 'Ready status recorded']);

        } catch (\Exception $e) {
            return response()->json(['status' => 'error', 'message' => 'Failed to set ready'], 500);
        }
    }

    public function lobbyDecline(Request $request, $lobbyId)
    {
        try {
            $user = Auth::user();
            $lobby = Lobby::findOrFail($lobbyId);

            if ($lobby->player1_id !== $user->id && $lobby->player2_id !== $user->id) {
                return response()->json(['status' => 'error', 'message' => 'You are not part of this lobby'], 403);
            }

            if ($lobby->status !== Lobby::STATUS_WAITING) {
                return response()->json(['status' => 'error', 'message' => 'Lobby is not in waiting status'], 400);
            }

            DB::transaction(function () use ($lobby, $user) {
                $matchRequest = $lobby->matchRequest;
                if (!$matchRequest || !$matchRequest->isPending()) return;

                $lobby->setResponse($user->id, 'declined');
                $matchRequest->update(['status' => MatchRequest::STATUS_DECLINED]);
                $lobby->cancel();

                $player1Id = $matchRequest->player1_id;
                $player2Id = $matchRequest->player2_id;
                $otherUserId = $user->id === $player1Id ? $player2Id : $player1Id;

                MatchQueue::where('user_id', $user->id)->where('status', MatchQueue::STATUS_MATCHED)
                    ->update(['status' => MatchQueue::STATUS_CANCELLED]);

                $otherResponse = $lobby->getResponse($otherUserId);
                if ($otherResponse === 'pending' || $otherResponse === 'accepted') {
                    MatchQueue::where('user_id', $otherUserId)
                    ->where('status', MatchQueue::STATUS_MATCHED)
                    ->update(['status' => MatchQueue::STATUS_SEARCHING]);
                }

                try {
                    broadcast(new MatchCancelled([
                        'match_id' => $matchRequest->id,
                        'reason' => 'declined',
                        'declined_by' => $user->id,
                        'players' => [['id' => $player1Id], ['id' => $player2Id]]
                    ]));
                } catch (\Throwable $e) {}
            });

            $this->cleanupExpiredMatches();

            return response()->json(['status' => 'success', 'message' => 'Match declined']);

        } catch (\Exception $e) {
            return response()->json(['status' => 'error', 'message' => 'Failed to decline match'], 500);
        }
    }

    private function cleanupExpiredMatches()
    {
        $expiredAt = now()->subSeconds(30);

        $lobbies = Lobby::where('status', Lobby::STATUS_WAITING)
            ->where('created_at', '<=', $expiredAt)
            ->with('matchRequest')
            ->get();

        foreach ($lobbies as $lobby) {
            DB::transaction(function () use ($lobby) {
                $matchRequest = $lobby->matchRequest;
                if (!$matchRequest || !$matchRequest->isPending()) return;

                $player1Id = $matchRequest->player1_id;
                $player2Id = $matchRequest->player2_id;

                if ($lobby->noneResponded()) {
                    $matchRequest->update(['status' => MatchRequest::STATUS_EXPIRED]);
                    $lobby->expire();

                    MatchQueue::whereIn('user_id', [$player1Id, $player2Id])
                        ->where('status', MatchQueue::STATUS_MATCHED)
                        ->update(['status' => MatchQueue::STATUS_CANCELLED]);

                    try { 
                        broadcast(new MatchCancelled([
                            'match_id' => $matchRequest->id,
                            'reason' => 'timeout',
                            'players' => [['id' => $player1Id], ['id' => $player2Id]]
                        ])); 
                        broadcast(new MatchExpired([
                            'match_id' => $matchRequest->id,
                            'lobby_id' => $lobby->id,
                            'reason' => 'timeout',
                            'players' => [['id' => $player1Id], ['id' => $player2Id]]
                        ]));
                    } catch (\Throwable $e) {}
                    return;
                }

                if ($lobby->anyAccepted() && ($lobby->player1_response === 'pending' || $lobby->player2_response === 'pending')) {
                    $acceptedUserId = $lobby->player1_response === 'accepted' ? $player1Id : $player2Id;
                    $otherUserId = $acceptedUserId === $player1Id ? $player2Id : $player1Id;

                    $matchRequest->update(['status' => MatchRequest::STATUS_DECLINED]);
                    $lobby->cancel();

                    MatchQueue::where('user_id', $acceptedUserId)
                        ->where('status', MatchQueue::STATUS_MATCHED)
                        ->update(['status' => MatchQueue::STATUS_SEARCHING]);
                    MatchQueue::where('user_id', $otherUserId)
                        ->where('status', MatchQueue::STATUS_MATCHED)
                        ->update(['status' => MatchQueue::STATUS_CANCELLED]);

                    try { 
                        broadcast(new MatchCancelled([
                            'match_id' => $matchRequest->id,
                            'reason' => 'timeout',
                            'players' => [['id' => $player1Id], ['id' => $player2Id]]
                        ])); 
                        broadcast(new MatchExpired([
                            'match_id' => $matchRequest->id,
                            'lobby_id' => $lobby->id,
                            'reason' => 'timeout_partial',
                            'accepted_user' => $acceptedUserId,
                            'non_responding_user' => $otherUserId,
                            'players' => [['id' => $player1Id], ['id' => $player2Id]]
                        ]));
                    } catch (\Throwable $e) {}
                }
            });
        }
    }

    private function hasActiveMatch($userId): bool
    {
        try {
            return MatchRequest::hasPendingRequestForUser($userId) || Lobby::hasActiveLobbyForUser($userId);
        } catch (\Exception $e) {
            return false;
        }
    }

    private function getActiveMatch($userId)
    {
        try {
            $pendingRequest = MatchRequest::getPendingRequestForUser($userId);

            if ($pendingRequest) {
                $otherPlayer = $pendingRequest->player1_id === $userId ? $pendingRequest->player2 : $pendingRequest->player1;
                $lbOther = Leaderboard::where('user_id', $otherPlayer->id)->orderByDesc('updated_at')->first();
                $rankOther = $lbOther ? Rank::where('order', $lbOther->rank_order)->first() : null;
                $lbCurrent = Leaderboard::where('user_id', $userId)->orderByDesc('updated_at')->first();
                $rankCurrent = $lbCurrent ? Rank::where('order', $lbCurrent->rank_order)->first() : null;
                $currentUser = User::with('profile')->find($userId);
                $lobby = Lobby::where('match_request_id', $pendingRequest->id)->first();

                return [
                    'type' => 'match_request',
                    'id' => $pendingRequest->id,
                    'lobby_id' => $lobby?->id,
                    'status' => $pendingRequest->player1_id === $userId ? 'pending_acceptance' : 'waiting_for_response',
                    'created_at' => $pendingRequest->created_at->toISOString(),
                    'current_player' => [
                        'id' => $currentUser->id,
                        'username' => $currentUser->profile?->username ?? $currentUser->email,
                        'avatar' => $currentUser->profile?->avatar,
                        'rank_title' => $rankCurrent?->title,
                        'rank_color' => $rankCurrent?->color,
                        'response' => $lobby ? $lobby->getResponse($userId) : 'pending',
                    ],
                    'other_player' => [
                        'id' => $otherPlayer->id,
                        'username' => $otherPlayer->profile?->username ?? $otherPlayer->email,
                        'avatar' => $otherPlayer->profile?->avatar,
                        'rank_title' => $rankOther?->title,
                        'rank_color' => $rankOther?->color,
                        'response' => $lobby ? $lobby->getResponse($otherPlayer->id) : 'pending',
                    ],
                ];
            }

            $activeLobby = Lobby::getActiveLobbyForUser($userId);

            if ($activeLobby) {
                $otherPlayer = $activeLobby->player1_id === $userId ? $activeLobby->player2 : $activeLobby->player1;
                $currentUserHistory = RankedHistory::where('lobby_id', $activeLobby->id)->where('user_id', $userId)->first();
                $otherPlayerHistory = RankedHistory::where('lobby_id', $activeLobby->id)->where('user_id', $otherPlayer->id)->first();

                return [
                    'type' => 'lobby',
                    'id' => $activeLobby->id,
                    'status' => $activeLobby->status,
                    'other_player' => [
                        'id' => $otherPlayer->id,
                        'username' => $otherPlayer->profile?->username ?? $otherPlayer->email,
                        'avatar' => $otherPlayer->profile?->avatar,
                        'total_score' => $otherPlayerHistory?->total_score ?? 0,
                        'finished_at' => $otherPlayerHistory?->finished_at,
                    ],
                    'current_player' => [
                        'id' => $userId,
                        'total_score' => $currentUserHistory?->total_score ?? 0,
                        'finished_at' => $currentUserHistory?->finished_at,
                    ],
                    'start_time' => $activeLobby->start_time,
                    'created_at' => $activeLobby->created_at,
                ];
            }

            return null;
        } catch (\Exception $e) {
            return null;
        }
    }

    public function getActiveLobby(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthenticated'], 401);
        }

        try {
            $lobby = Lobby::getActiveLobbyForUser($user->id);

            if (!$lobby) {
                return response()->json(['status' => 'success', 'data' => null]);
            }

            $otherPlayer = $lobby->player1_id === $user->id ? $lobby->player2 : $lobby->player1;
            $lbOther = Leaderboard::where('user_id', $otherPlayer->id)->orderByDesc('updated_at')->first();
            $rankOther = $lbOther ? Rank::where('order', $lbOther->rank_order)->first() : null;
            $lbCurrent = Leaderboard::where('user_id', $user->id)->orderByDesc('updated_at')->first();
            $rankCurrent = $lbCurrent ? Rank::where('order', $lbCurrent->rank_order)->first() : null;
            
            $currentUserHistory = RankedHistory::where('lobby_id', $lobby->id)->where('user_id', $user->id)->first();
            $otherPlayerHistory = RankedHistory::where('lobby_id', $lobby->id)->where('user_id', $otherPlayer->id)->first();

            return response()->json([
                'status' => 'success',
                'data' => [
                    'id' => $lobby->id,
                    'status' => $lobby->status,
                    'start_time' => $lobby->start_time,
                    'end_time' => $lobby->end_time,
                    'current_player' => [
                        'id' => $user->id,
                        'username' => $user->profile?->username ?? $user->email,
                        'avatar' => $user->profile?->avatar,
                        'rank_title' => $rankCurrent?->title,
                        'rank_color' => $rankCurrent?->color,
                        'points' => $lbCurrent?->points,
                        'response' => $lobby->getResponse($user->id),
                        'total_score' => $currentUserHistory?->total_score ?? 0,
                        'finished_at' => $currentUserHistory?->finished_at,
                    ],
                    'other_player' => [
                        'id' => $otherPlayer->id,
                        'username' => $otherPlayer->profile?->username ?? $otherPlayer->email,
                        'avatar' => $otherPlayer->profile?->avatar,
                        'rank_title' => $rankOther?->title,
                        'rank_color' => $rankOther?->color,
                        'points' => $lbOther?->points,
                        'response' => $lobby->getResponse($otherPlayer->id),
                        'total_score' => $otherPlayerHistory?->total_score ?? 0,
                        'finished_at' => $otherPlayerHistory?->finished_at,
                    ],
                    'created_at' => $lobby->created_at,
                ],
            ]);

        } catch (\Exception $e) {
            return response()->json(['status' => 'error', 'message' => 'Failed to get active lobby'], 500);
        }
    }

    public function startLobby(Request $request, $lobbyId)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthenticated'], 401);
        }

        try {
            $lobby = Lobby::getLobbyForUser($lobbyId, $user->id);

            if (!$lobby || $lobby->status !== Lobby::STATUS_WAITING) {
                return response()->json(['status' => 'error', 'message' => 'Lobby not found or not ready to start'], 404);
            }

            $lobby->start();

            return response()->json([
                'status' => 'success',
                'message' => 'Lobby started successfully',
                'data' => [
                    'lobby_id' => $lobby->id,
                    'status' => $lobby->status,
                    'start_time' => $lobby->start_time,
                ],
            ]);

        } catch (\Exception $e) {
            return response()->json(['status' => 'error', 'message' => 'Failed to start lobby'], 500);
        }
    }

    public function endLobby(Request $request, $lobbyId)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthenticated'], 401);
        }

        try {
            $lobby = Lobby::getLobbyForUser($lobbyId, $user->id);

            if (!$lobby || $lobby->status !== Lobby::STATUS_READY) {
                return response()->json(['status' => 'error', 'message' => 'Lobby not found or not ready to end'], 404);
            }

            $lobby->end();

            return response()->json([
                'status' => 'success',
                'message' => 'Lobby ended successfully',
                'data' => [
                    'lobby_id' => $lobby->id,
                    'status' => $lobby->status,
                    'end_time' => $lobby->end_time,
                ],
            ]);

        } catch (\Exception $e) {
            return response()->json(['status' => 'error', 'message' => 'Failed to end lobby'], 500);
        }
    }

    public function getMatchHistory(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthenticated'], 401);
        }

        try {
            $perPage = (int) $request->query('per_page', 10);
            $page = (int) $request->query('page', 1);

            $lobbies = Lobby::getMatchHistoryForUser($user->id, $perPage, $page);

            $formattedLobbies = $lobbies->map(function ($lobby) use ($user) {
                $otherPlayer = $lobby->player1_id === $user->id ? $lobby->player2 : $lobby->player1;
                $lbOther = Leaderboard::where('user_id', $otherPlayer->id)->orderByDesc('updated_at')->first();
                $rankOther = $lbOther ? Rank::where('order', $lbOther->rank_order)->first() : null;
                
                return [
                    'id' => $lobby->id,
                    'status' => $lobby->status,
                    'start_time' => $lobby->start_time,
                    'end_time' => $lobby->end_time,
                    'other_player' => [
                        'id' => $otherPlayer->id,
                        'username' => $otherPlayer->profile?->username ?? $otherPlayer->email,
                        'avatar' => $otherPlayer->profile?->avatar,
                        'rank_title' => $rankOther?->title,
                        'rank_color' => $rankOther?->color,                 
                    ],
                    'created_at' => $lobby->created_at,
                ];
            });

            return response()->json([
                'status' => 'success',
                'data' => [
                    'lobbies' => $formattedLobbies,
                    'pagination' => [
                        'current_page' => $lobbies->currentPage(),
                        'last_page' => $lobbies->lastPage(),
                        'per_page' => $lobbies->perPage(),
                        'total' => $lobbies->total(),
                    ],
                ],
            ]);

        } catch (\Exception $e) {
            return response()->json(['status' => 'error', 'message' => 'Failed to get match history'], 500);
        }
    }

    public function cleanupExpiredRequests()
    {
        try {
            $this->cleanupExpiredMatches();
            return response()->json(['status' => 'success', 'message' => 'Cleanup completed']);
        } catch (\Exception $e) {
            return response()->json(['status' => 'error', 'message' => 'Cleanup failed'], 500);
        }
    }
}