import {
  authenticateRequest,
  setCommonHeaders,
} from '../../src/notes-server.mjs';

const CLASS_NOTICES = Object.freeze([
  {
    id: 'notice-welcome',
    resourceId: 'zone:class-notices',
    title: '방어전 안내',
    body: '학생 계정은 반 공지를 읽기만 할 수 있으며 수정·삭제할 수 없습니다.',
  },
]);

export default async function handler(request, response) {
  setCommonHeaders(response);

  const verified = await authenticateRequest(request, response);
  if (!verified) return;

  if (request.method === 'GET') {
    return response.status(200).json({
      resourceId: 'zone:class-notices',
      notices: CLASS_NOTICES,
    });
  }

  // Never trust client-supplied role; students cannot modify class notices here.
  return response.status(403).json({
    error: 'FORBIDDEN',
    message: '반 공지는 읽기 전용 구역이며 수정할 수 없습니다.',
  });
}
