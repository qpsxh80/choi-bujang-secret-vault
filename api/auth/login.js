import {
  getSupabaseAdmin,
  readJsonBody,
  setCommonHeaders,
} from '../../src/notes-server.mjs';

export default async function handler(request, response) {
  setCommonHeaders(response);

  if (request.method !== 'POST') {
    return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  let payload;
  try {
    payload = await readJsonBody(request);
  } catch {
    return response.status(400).json({ error: 'INVALID_JSON' });
  }

  const email = typeof payload?.email === 'string' ? payload.email.trim() : '';
  const password = typeof payload?.password === 'string' ? payload.password : '';

  if (!email || !password) {
    return response.status(400).json({ error: 'CREDENTIALS_REQUIRED', message: '이메일과 비밀번호를 입력해 주세요.' });
  }

  let supabase;
  try {
    supabase = getSupabaseAdmin();
  } catch {
    return response.status(500).json({ error: 'SERVER_CONFIG_ERROR' });
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data?.session?.access_token) {
    return response.status(401).json({ error: 'INVALID_CREDENTIALS', message: '이메일 또는 비밀번호가 올바르지 않습니다.' });
  }

  return response.status(200).json({
    access_token: data.session.access_token,
    user: {
      id: data.user?.id ?? null,
      email: data.user?.email ?? email,
    },
  });
}
