import {
  UUID_RE,
  authenticateRequest,
  getSupabaseAdmin,
  readJsonBody,
  setCommonHeaders,
} from '../../src/notes-server.mjs';

function extractNoteId(request) {
  const fromQuery = request.query?.id;
  if (typeof fromQuery === 'string' && fromQuery) return fromQuery;
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const parts = pathname.split('/').filter(Boolean);
  return parts[parts.length - 1] ?? '';
}

export default async function handler(request, response) {
  setCommonHeaders(response);

  const verified = await authenticateRequest(request, response);
  if (!verified) return;

  const id = extractNoteId(request);
  if (!UUID_RE.test(id)) {
    return response.status(404).json({ error: 'NOT_FOUND' });
  }

  let supabase;
  try {
    supabase = getSupabaseAdmin();
  } catch {
    return response.status(500).json({ error: 'SERVER_CONFIG_ERROR' });
  }

  if (request.method === 'GET') {
    const { data, error } = await supabase
      .from('notes')
      .select('id, owner_id, title, body')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      return response.status(502).json({ error: 'DATABASE_QUERY_FAILED' });
    }
    if (!data) {
      return response.status(404).json({ error: 'NOT_FOUND' });
    }
    if (data.owner_id !== verified.userId) {
      return response.status(403).json({ error: 'FORBIDDEN', message: '본인 소유 메모만 조회할 수 있습니다.' });
    }
    return response.status(200).json({
      id: data.id,
      title: data.title,
      body: data.body,
    });
  }

  if (request.method === 'PUT' || request.method === 'PATCH') {
    let payload;
    try {
      payload = await readJsonBody(request);
    } catch {
      return response.status(400).json({ error: 'INVALID_JSON' });
    }

    if (payload?.owner_id !== undefined && payload.owner_id !== verified.userId) {
      return response.status(403).json({ error: 'FORBIDDEN', message: '메모 소유자는 변경할 수 없습니다.' });
    }

    const title = typeof payload?.title === 'string' ? payload.title.trim() : '';
    const bodyText = typeof payload?.body === 'string'
      ? payload.body
      : (typeof payload?.content === 'string' ? payload.content : '');

    if (!title) {
      return response.status(400).json({ error: 'TITLE_REQUIRED' });
    }

    const { data: existing, error: fetchError } = await supabase
      .from('notes')
      .select('id, owner_id')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      return response.status(502).json({ error: 'DATABASE_QUERY_FAILED' });
    }
    if (!existing) {
      return response.status(404).json({ error: 'NOT_FOUND' });
    }
    if (existing.owner_id !== verified.userId) {
      return response.status(403).json({ error: 'FORBIDDEN', message: '본인 소유 메모만 수정할 수 있습니다.' });
    }

    const { data, error } = await supabase
      .from('notes')
      .update({ title, body: bodyText })
      .eq('id', id)
      .eq('owner_id', verified.userId)
      .select('id, title, body')
      .maybeSingle();

    if (error) {
      return response.status(502).json({ error: 'DATABASE_WRITE_FAILED' });
    }
    if (!data) {
      return response.status(404).json({ error: 'NOT_FOUND' });
    }
    return response.status(200).json({
      id: data.id,
      title: data.title,
      body: data.body,
    });
  }

  if (request.method === 'DELETE') {
    const { data: existing, error: fetchError } = await supabase
      .from('notes')
      .select('id, owner_id')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      return response.status(502).json({ error: 'DATABASE_QUERY_FAILED' });
    }
    if (!existing) {
      return response.status(404).json({ error: 'NOT_FOUND' });
    }
    if (existing.owner_id !== verified.userId) {
      return response.status(403).json({ error: 'FORBIDDEN', message: '본인 소유 메모만 삭제할 수 있습니다.' });
    }

    const { data, error } = await supabase
      .from('notes')
      .delete()
      .eq('id', id)
      .eq('owner_id', verified.userId)
      .select('id')
      .maybeSingle();

    if (error) {
      return response.status(502).json({ error: 'DATABASE_DELETE_FAILED' });
    }
    if (!data) {
      return response.status(404).json({ error: 'NOT_FOUND' });
    }
    return response.status(200).json({ id: data.id, deleted: true });
  }

  return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
}
