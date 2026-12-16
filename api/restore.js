import { createHash } from 'node:crypto';
import {
  UUID_RE,
  authenticateRequest,
  getSupabaseAdmin,
  readJsonBody,
  setCommonHeaders,
} from '../src/notes-server.mjs';

const BACKUP_OWNER_ID = '00000000-0000-0000-0000-000000000000';

function computeNoteHash(title, body) {
  return createHash('sha256').update(`${title}\n${body}`).digest('hex');
}

function parseSnapshot(row) {
  try {
    const parsed = JSON.parse(row.body);
    if (!parsed || typeof parsed !== 'object') return null;
    if (!UUID_RE.test(parsed.note_id ?? '') || !UUID_RE.test(parsed.owner_id ?? '')) return null;
    if (typeof parsed.title !== 'string' || typeof parsed.body !== 'string') return null;
    if (typeof parsed.content_hash !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

export default async function handler(request, response) {
  setCommonHeaders(response);

  const verified = await authenticateRequest(request, response);
  if (!verified) return;

  if (request.method !== 'POST') {
    return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  let payload = {};
  try {
    payload = await readJsonBody(request);
  } catch {
    return response.status(400).json({ error: 'INVALID_JSON' });
  }

  let supabase;
  try {
    supabase = getSupabaseAdmin();
  } catch {
    return response.status(500).json({ error: 'SERVER_CONFIG_ERROR' });
  }

  const requestedId = payload?.id ?? payload?.noteId ?? request.query?.id ?? null;

  if (requestedId !== null && requestedId !== '') {
    if (typeof requestedId !== 'string' || !UUID_RE.test(requestedId)) {
      return response.status(400).json({ error: 'INVALID_ID' });
    }

    const { data: rows, error: lookupError } = await supabase
      .from('notes')
      .select('id, title, body, created_at')
      .eq('owner_id', BACKUP_OWNER_ID)
      .eq('title', `backup:${requestedId}`)
      .order('created_at', { ascending: false })
      .limit(1);

    if (lookupError) {
      return response.status(502).json({ error: 'BACKUP_LOOKUP_FAILED' });
    }
    const backup = rows?.[0] ? parseSnapshot(rows[0]) : null;
    if (!backup) {
      return response.status(404).json({ error: 'BACKUP_NOT_FOUND' });
    }
    if (backup.owner_id !== verified.userId) {
      return response.status(403).json({
        error: 'FORBIDDEN',
        message: '본인 소유 메모만 복원할 수 있습니다.',
      });
    }

    const expectedHash = computeNoteHash(backup.title, backup.body);
    if (expectedHash !== backup.content_hash) {
      return response.status(409).json({ error: 'BACKUP_HASH_MISMATCH' });
    }

    const { data: restored, error: restoreError } = await supabase
      .from('notes')
      .upsert(
        {
          id: backup.note_id,
          owner_id: backup.owner_id,
          title: backup.title,
          body: backup.body,
        },
        { onConflict: 'id' },
      )
      .select('id, title, body')
      .single();

    if (restoreError) {
      return response.status(502).json({ error: 'RESTORE_WRITE_FAILED' });
    }

    return response.status(200).json({
      restored: true,
      id: restored.id,
      title: restored.title,
      body: restored.body,
      contentHash: backup.content_hash,
    });
  }

  // No specific ID: restore verified backups belonging to verified.userId
  const { data: rows, error: listError } = await supabase
    .from('notes')
    .select('id, title, body, created_at')
    .eq('owner_id', BACKUP_OWNER_ID)
    .order('created_at', { ascending: false });

  if (listError) {
    return response.status(502).json({ error: 'BACKUP_LOOKUP_FAILED' });
  }

  const ownedBackups = [];
  const seenIds = new Set();
  for (const row of rows ?? []) {
    const snap = parseSnapshot(row);
    if (!snap || snap.owner_id !== verified.userId) continue;
    if (seenIds.has(snap.note_id)) continue;
    seenIds.add(snap.note_id);
    ownedBackups.push(snap);
  }

  if (ownedBackups.length === 0) {
    return response.status(404).json({ error: 'BACKUP_NOT_FOUND' });
  }

  const restoredItems = [];
  for (const backup of ownedBackups) {
    const expectedHash = computeNoteHash(backup.title, backup.body);
    if (expectedHash !== backup.content_hash) {
      return response.status(409).json({ error: 'BACKUP_HASH_MISMATCH' });
    }
    const { data: restored, error: restoreError } = await supabase
      .from('notes')
      .upsert(
        {
          id: backup.note_id,
          owner_id: backup.owner_id,
          title: backup.title,
          body: backup.body,
        },
        { onConflict: 'id' },
      )
      .select('id, title, body')
      .single();

    if (restoreError) {
      return response.status(502).json({ error: 'RESTORE_WRITE_FAILED' });
    }
    restoredItems.push({ ...restored, contentHash: backup.content_hash });
  }

  const latest = restoredItems[0];
  return response.status(200).json({
    restored: true,
    id: latest.id,
    title: latest.title,
    body: latest.body,
    contentHash: latest.contentHash,
    restoredCount: restoredItems.length,
  });
}
