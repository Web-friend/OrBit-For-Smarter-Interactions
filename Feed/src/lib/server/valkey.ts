// src/lib/server/valkey.ts
import Valkey from 'iovalkey';
import { VALKEY_URL } from '$env/static/private';

if (!VALKEY_URL) {
  throw new Error("VALKEY_URL environment variable is missing.");
}

// Create a singleton instance
export const valkey = new Valkey(VALKEY_URL);

// Optional: Log connection status on server startup
valkey.on('connect', () => console.log('⚡ Valkey connected successfully via Bun!'));
valkey.on('error', (err) => console.error('❌ Valkey connection error:', err));