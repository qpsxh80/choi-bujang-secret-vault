import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { createLoginVerifier } from './verify-login.mjs';

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;

const config = JSON.parse(
  readFileSync(new URL('../aleph.config.json', import.meta.url), 'utf8'),
);

let cachedVerifier = null;
let cachedSupabase = null;

export function setCommonHeaders(response) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
}

export function getSupabaseAdmin() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error('SERVER_CONFIG_ERROR');
  }
  if (!cachedSupabase) {
    cachedSupabase = createClient(supabaseUrl, supabaseSecretKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
  }
  return cachedSupabase;
}

export function getLoginVerifier() {
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseSecretKey) {
    throw new Error('SERVER_CONFIG_ERROR');
  }
  if (!cachedVerifier) {
    cachedVerifier = createLoginVerifier({
      config,
      supabaseSecretKey,
    });
  }
  return cachedVerifier;
}

export async function authenticateRequest(request, response) {
  let verify;
  try {
    verify = getLoginVerifier();
  } catch {
    response.status(500).json({ error: 'SERVER_CONFIG_ERROR' });
    return null;
  }

  const authorization = request.headers?.authorization ?? request.headers?.Authorization;
  const verified = await verify(authorization);
  if (!verified) {
    response.status(401).json({ error: 'UNAUTHORIZED', message: '유효한 로그인 토큰이 필요합니다.' });
    return null;
  }
  return verified;
}

export async function readJsonBody(request) {
  if (request.body && typeof request.body === 'object' && !Buffer.isBuffer(request.body)) {
    return request.body;
  }
  if (typeof request.body === 'string') {
    return JSON.parse(request.body);
  }
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw);
}
