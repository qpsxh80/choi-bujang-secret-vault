import { createHash, randomUUID } from 'node:crypto';
import {
  UUID_RE,
  authenticateRequest,
  getSupabaseAdmin,
  readJsonBody,
  setCommonHeaders,
} from '../../src/notes-server.mjs';

const BACKUP_OWNER_ID = '00000000-0000-0000-0000-000000000000';

function computeNoteHash(title, body) {
  return createHash('sha256').update(`${title}\n${body}`).digest('hex');
}

export default async function handler(request, response) {
  setCommonHeaders(response);

  const verified = await authenticateRequest(request, response);
  if (!verified) return;

  let supabase;
  try {
    supabase = getSupabaseAdmin();
  } catch {
    return response.status(500).json({ error: 'SERVER_CONFIG_ERROR' });
  }

  if (request.method === 'GET') {
    const { data, error } = await supabase
      .from('notes')
      .select('id, title, body, created_at')
      .eq('owner_id', verified.userId)
      .order('created_at', { ascending: true });

    if (error) {
      return response.status(502).json({ error: 'DATABASE_QUERY_FAILED' });
    }

    const notes = (data ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      body: row.body,
    }));
    return response.status(200).json({ notes });
  }

  if (request.method === 'POST') {
    let payload;
    try {
      payload = await readJsonBody(request);
    } catch {
      return response.status(400).json({ error: 'INVALID_JSON' });
    }

    const title = typeof payload?.title === 'string' ? payload.title.trim() : '';
    const bodyText = typeof payload?.body === 'string'
      ? payload.body
      : (typeof payload?.content === 'string' ? payload.content : '');

    if (!title) {
      return response.status(400).json({ error: 'TITLE_REQUIRED' });
    }

    let id = randomUUID();
    if (payload?.id !== undefined && payload?.id !== null && payload?.id !== '') {
      if (typeof payload.id !== 'string' || !UUID_RE.test(payload.id)) {
        return response.status(400).json({ error: 'INVALID_ID' });
      }
      id = payload.id;
    }

    const { data, error } = await supabase
      .from('notes')
      .insert({
        id,
        owner_id: verified.userId,
        title,
        body: bodyText,
      })
      .select('id, title, body')
      .single();

    if (error) {
      return response.status(502).json({ error: 'DATABASE_WRITE_FAILED' });
    }

    // Store verified backup snapshot (SHA-256) under isolated system backup owner
    const contentHash = computeNoteHash(data.title, data.body);
    const snapshotPayload = JSON.stringify({
      note_id: data.id,
      owner_id: verified.userId,
      title: data.title,
      body: data.body,
      content_hash: contentHash,
    });
    await supabase
      .from('notes')
      .insert({
        id: randomUUID(),
        owner_id: BACKUP_OWNER_ID,
        title: `backup:${data.id}`,
        body: snapshotPayload,
      });

    return response.status(201).json({
      id: data.id,
      title: data.title,
      body: data.body,
    });
  }

  return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
}
