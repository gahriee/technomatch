<?php
// Debug authentication endpoint
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Check if Authorization header is present
$authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? null;
$bearerToken = null;

if ($authHeader && strpos($authHeader, 'Bearer ') === 0) {
    $bearerToken = substr($authHeader, 7);
}

echo json_encode([
    'status' => 'debug',
    'message' => 'Authentication debug info',
    'data' => [
        'auth_header_present' => !is_null($authHeader),
        'auth_header' => $authHeader,
        'bearer_token' => $bearerToken ? 'Present (length: ' . strlen($bearerToken) . ')' : 'Not present',
        'request_method' => $_SERVER['REQUEST_METHOD'],
        'request_uri' => $_SERVER['REQUEST_URI'],
        'all_headers' => getallheaders()
    ]
]);
?>
