<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use App\Models\User;

class EnsureUserHasRole
{
    public function handle(Request $request, Closure $next, string $requiredRole): Response
    {
        $user = $request->user();

        if (!$user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        // Always check role from the database via the User model
        $freshRole = User::query()->whereKey($user->id)->value('role');

        if ($freshRole !== $requiredRole) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        return $next($request);
    }
}


