import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { getApiUrl } from "../config/api";

// Make Pusher available globally for Laravel Echo
if (typeof window !== 'undefined') {
  window.Pusher = Pusher;
}

let echoInstance = null;
let lastAuthToken = null;
let connectionCheckInterval = null;
let lastSuccessfulConnection = null;

function buildConfig(token) {
  const key = import.meta.env.VITE_PUSHER_APP_KEY;
  const cluster = import.meta.env.VITE_PUSHER_APP_CLUSTER;
  if (!key || !cluster) return null;


  return {
    broadcaster: 'pusher',
    key: key.trim(), // Ensure no whitespace
    cluster: cluster.trim(), // Ensure no whitespace
    forceTLS: true,
    enabledTransports: ['ws', 'wss'],
    // Since we removed authentication, we don't need authEndpoint
    disableStats: true,
    encrypted: true,
  };
}

export function getEcho(token) {
  const config = buildConfig(token);
  if (!config) return null;

  // Reuse if token hasn't changed
  if (echoInstance && lastAuthToken === token) {
    return echoInstance;
  }

  // Dispose previous instance if token changed
  if (echoInstance) {
    try { echoInstance.disconnect(); } catch {}
    echoInstance = null;
  }

  echoInstance = new Echo(config);
  lastAuthToken = token || null;

  // Connection monitoring and fallback for slow internet
  if (echoInstance && echoInstance.connector && echoInstance.connector.pusher) {
    const pusher = echoInstance.connector.pusher;
    
    pusher.connection.bind('connected', () => {
      lastSuccessfulConnection = Date.now();
      // Emit connection success event
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('websocket-connected'));
      }
    });
    
    pusher.connection.bind('disconnected', () => {
      // Start connection monitoring for slow internet
      startConnectionMonitoring();
    });
    
    pusher.connection.bind('error', (error) => {
      console.error('WebSocket error:', error);
      startConnectionMonitoring();
    });

    pusher.connection.bind('pusher:error', (error) => {
      console.error('Pusher authentication error:', error);
      startConnectionMonitoring();
    });

    pusher.connection.bind('pusher:subscription_error', (error) => {
      console.error('Pusher subscription error:', error);
      startConnectionMonitoring();
    });
  }

  return echoInstance;
}

// Connection monitoring for slow internet connections
function startConnectionMonitoring() {
  if (connectionCheckInterval) return;
  
  connectionCheckInterval = setInterval(() => {
    const now = Date.now();
    const timeSinceLastConnection = lastSuccessfulConnection ? now - lastSuccessfulConnection : Infinity;
    
    // If no successful connection for 30 seconds, trigger fallback
    if (timeSinceLastConnection > 30000) {
      triggerPollingFallback();
      stopConnectionMonitoring();
    }
  }, 5000); // Check every 5 seconds
}

function stopConnectionMonitoring() {
  if (connectionCheckInterval) {
    clearInterval(connectionCheckInterval);
    connectionCheckInterval = null;
  }
}

function triggerPollingFallback() {
  // Dispatch custom event to notify components to use polling
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('websocket-fallback', {
      detail: { reason: 'slow-connection' }
    }));
  }
}

export function disconnectEcho() {
  stopConnectionMonitoring();
  if (echoInstance) {
    try { echoInstance.disconnect(); } catch {}
    echoInstance = null;
    lastAuthToken = null;
    lastSuccessfulConnection = null;
  }
}
