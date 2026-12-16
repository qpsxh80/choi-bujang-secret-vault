import { createHash, randomUUID } from 'node:crypto';
import {
  authenticateRequest,
  setCommonHeaders,
} from '../../src/notes-server.mjs';
import { decide } from '../../src/decider.mjs';

export default async function handler(request, response) {
  setCommonHeaders(response);

  const verified = await authenticateRequest(request, response);
  if (!verified) return;

  if (request.method !== 'GET' && request.method !== 'POST') {
    return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  // Server evaluates device approval using the decider contract (never trusts browser storage or client role).
  const deviceId = createHash('sha256')
    .update(`server-device:${verified.userId}`)
    .digest('hex')
    .slice(0, 16);

  const decisionRequest = {
    schema: 'aleph.decision.v1',
    requestId: randomUUID(),
    classId: 'class_vault',
    projectId: 'choi-bujang-secret-vault',
    subjectId: createHash('sha256').update(verified.userId).digest('hex').slice(0, 24),
    deviceId,
    service: 'notes',
    method: 'GET',
    path: '/api/notes/check',
    route: 'GET /api/notes/:id',
    queryLength: 0,
    querySha256: createHash('sha256').update('').digest('hex'),
    at: new Date().toISOString(),
    policyRevision: 11,
    deviceRegistered: request.method === 'POST',
    stepUp: { verified: false, authAgeSeconds: null },
    recentEvents: [],
    signals: { source: 'none', region: 'unknown', network: 'unknown', hour: new Date().getUTCHours() },
  };

  const verdict = await decide(decisionRequest);
  const approved = verdict.decision === 'allow';

  return response.status(200).json({
    approved,
    status: approved ? 'approved' : 'pending',
    decision: verdict.decision,
    reasonCode: verdict.reasonCode,
    ruleIds: verdict.ruleIds,
    message: approved
      ? '서버와 판정기가 등록 기기로 확인했습니다.'
      : '승인 대기 상태입니다. 서버 기기 확인을 완료해야 보호 자료가 열립니다.',
  });
}
