<?php

namespace App\Http\Middleware;

use App\Services\AuditLogger;
use Closure;
use Illuminate\Http\Request;

class AuditLogRequest
{
    public function __construct(private readonly AuditLogger $auditLogger)
    {
    }

    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next)
    {
        $response = $next($request);

        // Log only authenticated, non-GET requests
        if ($request->user() && $request->method() !== 'GET') {
            $this->auditLogger->logFromRequest($request);
        }

        return $response;
    }
}


