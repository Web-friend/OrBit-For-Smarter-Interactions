// src/lib/server/valkey.ts
import Valkey from 'iovalkey';
import { VALKEY_URL } from '$env/static/private';

if (!VALKEY_URL) {
  throw new Error("VALKEY_URL environment variable is missing.");
}

// Create a singleton instance
export const valkey = new Valkey(VALKEY_URL);

/**
 * The connection that listens to the channels.
 *
 * A connection that has subscribed cannot run any other command, so the
 * listening happens on a connection of its own. Without this, the first
 * subscription would take the whole application offline for Valkey.
 */
export const valkeySubscriber = valkey.duplicate();

// Optional: Log connection status on server startup
valkey.on('connect', () => console.log('⚡ Valkey connected successfully via Bun!'));
valkey.on('error', (err) => console.error('❌ Valkey connection error:', err));