<?php

namespace App\Services;

use App\Models\AuditLog;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Http\Request;

class AuditLogger
{
    /**
     * Persist an audit log record.
     */
    public function log(array $attributes): AuditLog
    {
        return AuditLog::create([
            'occurred_at' => $attributes['occurred_at'] ?? now(),
            'user_id' => $attributes['user_id'] ?? null,
            'user_role' => $attributes['user_role'] ?? null,
            'action' => $attributes['action'] ?? 'ACTION',
            'entity' => $attributes['entity'] ?? 'unknown',
            'entity_id' => $attributes['entity_id'] ?? null,
            'ip_address' => $attributes['ip_address'] ?? null,
            'user_agent' => $attributes['user_agent'] ?? null,
            'location' => $attributes['location'] ?? null,
        ]);
    }

    /**
     * Build and persist an audit log from the current request.
     */
    public function logFromRequest(Request $request, ?string $actionOverride = null, ?string $entityOverride = null, ?string $entityIdOverride = null): ?AuditLog
    {
        try {
            /** @var Authenticatable|null $user */
            $user = $request->user();

            $action = $actionOverride ?? $this->mapHttpMethodToAction($request->method());
            $entity = $entityOverride ?? $this->inferEntityFromRequest($request);
            $entityId = $entityIdOverride ?? $this->inferEntityIdFromRequest($request);

            return $this->log([
                'occurred_at' => now(),
                'user_id' => $user?->getAuthIdentifier(),
                'user_role' => method_exists($user, 'getAttribute') ? $user?->getAttribute('role') : null,
                'action' => $action,
                'entity' => $entity,
                'entity_id' => $entityId,
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'location' => null,
            ]);
        } catch (\Throwable $e) {
            // Never block the request because of audit logging issues
            return null;
        }
    }

    protected function mapHttpMethodToAction(string $method): string
    {
        return match (strtoupper($method)) {
            'POST' => 'CREATE',
            'PUT', 'PATCH' => 'UPDATE',
            'DELETE' => 'DELETE',
            'GET' => 'READ',
            default => strtoupper($method),
        };
    }

    protected function inferEntityFromRequest(Request $request): string
    {
        $segments = $request->segments();

        if (empty($segments)) {
            return 'root';
        }

        // If first segment is 'api', prefer the next one
        if ($segments[0] === 'api' && isset($segments[1])) {
            return (string) $segments[1];
        }

        return (string) $segments[0];
    }

    protected function inferEntityIdFromRequest(Request $request): ?string
    {
        $route = $request->route();
        $parameters = method_exists($route, 'parameters') ? (array) $route->parameters() : [];

        // Common param names
        foreach (['id', 'uuid'] as $key) {
            if (array_key_exists($key, $parameters)) {
                $value = $parameters[$key];
                return is_object($value) && isset($value->id) ? (string) $value->id : (string) $value;
            }
        }

        // Any *id param or model with id
        foreach ($parameters as $value) {
            if (is_object($value) && isset($value->id)) {
                return (string) $value->id;
            }
        }

        foreach (array_keys($parameters) as $key) {
            if (str_ends_with(strtolower($key), 'id')) {
                $value = $parameters[$key];
                return is_object($value) && isset($value->id) ? (string) $value->id : (string) $value;
            }
        }

        return null;
    }
}


