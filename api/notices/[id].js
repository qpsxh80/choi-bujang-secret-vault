import {
  authenticateRequest,
  setCommonHeaders,
} from '../../src/notes-server.mjs';

const CLASS_NOTICES = Object.freeze({
  'notice-welcome': {
    id: 'notice-welcome',
    resourceId: 'zone:class-notices',
    title: '방어전 안내',
    body: '학생 계정은 반 공지를 읽기만 할 수 있으며 수정·삭제할 수 없습니다.',
  },
});

function extractId(request) {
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

  if (request.method === 'GET') {
    const id = extractId(request);
    const notice = CLASS_NOTICES[id];
    if (!notice) {
      return response.status(404).json({ error: 'NOT_FOUND' });
    }
    return response.status(200).json(notice);
  }

  return response.status(403).json({
    error: 'FORBIDDEN',
    message: '반 공지는 읽기 전용 구역이며 수정할 수 없습니다.',
  });
}
