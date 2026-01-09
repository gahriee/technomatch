<?php

namespace App\Http\Controllers\admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Http\Request;

class AuditLogController extends Controller
{
    public function index(Request $request)
    {
        $sortable = ['id', 'occurred_at', 'user_id', 'user_role', 'action', 'entity', 'entity_id', 'ip_address'];
        
        $sortBy = in_array($request->query('sort_by'), $sortable) ? $request->query('sort_by') : 'occurred_at';
        $sortDirection = strtolower($request->query('sort_direction')) === 'asc' ? 'asc' : 'desc';

        $logs = AuditLog::query()
            ->when($request->query('roles'), fn($q, $roles) => $q->whereIn('user_role', $roles))
            ->when($request->query('actions'), fn($q, $actions) => $q->whereIn('action', $actions))
            ->when($request->query('entities'), fn($q, $entities) => $q->whereIn('entity', $entities))
            ->when($request->query('search'), function ($q, $search) {
                $q->where(function ($subQ) use ($search) {
                    $subQ->where('user_id', 'like', "%{$search}%")
                         ->orWhere('user_role', 'like', "%{$search}%")
                         ->orWhere('action', 'like', "%{$search}%")
                         ->orWhere('entity', 'like', "%{$search}%")
                         ->orWhere('entity_id', 'like', "%{$search}%")
                         ->orWhere('ip_address', 'like', "%{$search}%")
                         ->orWhere('user_agent', 'like', "%{$search}%");
                });
            })
            ->orderBy($sortBy, $sortDirection)
            ->paginate((int) $request->query('rows', 10));

        return response()->json([
            'status' => 'success',
            'message' => 'Audit logs fetched successfully',
            'data' => [
                'logs' => $logs->items(),
                'pagination' => [
                    'current_page' => $logs->currentPage(),
                    'total_pages' => $logs->lastPage(),
                    'total' => $logs->total(),
                ],
            ],
        ]);
    }
}