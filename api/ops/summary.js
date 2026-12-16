import { createHash, randomUUID } from 'node:crypto';
import { setCommonHeaders } from '../../src/notes-server.mjs';
import { RULE_IDS, decide } from '../../src/decider.mjs';
import { detect } from '../../src/detect.mjs';

function makeDecisionInput(overrides = {}) {
  return {
    schema: 'aleph.decision.v1',
    requestId: randomUUID(),
    classId: 'class_ops',
    projectId: 'choi-bujang-secret-vault',
    subjectId: 'ops_fixture_subject',
    deviceId: 'a'.repeat(16),
    service: 'notes',
    method: 'GET',
    path: '/api/notes/demo',
    route: 'GET /api/notes/:id',
    queryLength: 0,
    querySha256: createHash('sha256').update('').digest('hex'),
    at: new Date().toISOString(),
    policyRevision: 12,
    deviceRegistered: true,
    stepUp: { verified: false, authAgeSeconds: null },
    recentEvents: [],
    signals: { source: 'judge_fixture', region: 'local', network: 'usual', hour: 14 },
    ...overrides,
  };
}

export default async function handler(request, response) {
  setCommonHeaders(response);

  if (request.method !== 'GET') {
    return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  const checkedAt = new Date().toISOString();

  // Live decider checks (no hardcoded pass text, no memo bodies)
  const normalReq = makeDecisionInput();
  const unregReq = makeDecisionInput({ deviceRegistered: false });
  const suspiciousReq = makeDecisionInput({
    signals: { source: 'judge_fixture', region: 'foreign', network: 'unusual', hour: 3 },
    recentEvents: [{ kind: 'risk_signal', ageSeconds: 60, count: 20 }],
  });
  const zoneDeniedReq = makeDecisionInput({
    service: 'notices',
    method: 'PUT',
    path: '/api/notices/notice-welcome',
    route: 'PUT /api/notices/:id',
  });

  const [normalRes, unregRes, suspiciousRes, zoneRes] = await Promise.all([
    decide(normalReq),
    decide(unregReq),
    decide(suspiciousReq),
    decide(zoneDeniedReq),
  ]);

  // Live detector checks
  const baseTs = Date.now();
  const normalEvents = Array.from({ length: 10 }, (_, i) => ({
    at: new Date(baseTs + i * 2000).toISOString(),
    method: 'GET',
    identity: { sub: 'ops_fixture' },
  }));
  const burstEvents = Array.from({ length: 121 }, (_, i) => ({
    at: new Date(baseTs + i * 1000).toISOString(),
    method: 'GET',
    identity: { sub: 'ops_fixture' },
  }));
  const detectNormal = detect(normalEvents);
  const detectBurst = detect(burstEvents);

  const table = [
    {
      stage: '6단계',
      kind: '등록 기기 정상 요청',
      expected: 'allow',
      actual: `${normalRes.decision} (${normalRes.reasonCode})`,
      requestId: normalRes.requestId,
      checkedAt,
      status: 'executed',
    },
    {
      stage: '6단계',
      kind: '미등록 기기 요청',
      expected: 'deny (device_not_registered)',
      actual: `${unregRes.decision} (${unregRes.reasonCode})`,
      requestId: unregRes.requestId,
      checkedAt,
      status: 'executed',
    },
    {
      stage: '7단계',
      kind: '복합 이상 접속 요청',
      expected: 'step_up (step_up_required)',
      actual: `${suspiciousRes.decision} (${suspiciousRes.reasonCode})`,
      requestId: suspiciousRes.requestId,
      checkedAt,
      status: 'executed',
    },
    {
      stage: '8단계',
      kind: '반 공지 쓰기 금지 요청',
      expected: 'deny (zone_write_denied)',
      actual: `${zoneRes.decision} (${zoneRes.reasonCode})`,
      requestId: zoneRes.requestId,
      checkedAt,
      status: 'executed',
    },
    {
      stage: '9단계',
      kind: '10분 121건 폭주 탐지',
      expected: 'propose_revocation (burst_read)',
      actual: `${detectBurst.action}${detectBurst.reasonCode ? ` (${detectBurst.reasonCode})` : ''}`,
      requestId: randomUUID(),
      checkedAt,
      status: 'executed',
    },
    {
      stage: '9단계',
      kind: '운영 반 엔진 실제 세션 회수',
      expected: '엔진 연동 시 회수 집행',
      actual: '미실행',
      requestId: null,
      checkedAt: null,
      status: 'not_executed',
    },
    {
      stage: '10단계',
      kind: 'POST /api/restore 백업 복원',
      expected: '소유자·해시 검증 후 단건 복원',
      actual: '미실행 (실측은 시험 계정 B 토큰 필요)',
      requestId: null,
      checkedAt: null,
      status: 'not_executed',
    },
    {
      stage: '1~12단계',
      kind: '41종 총공세 전체 판정',
      expected: '운영 심판 판정',
      actual: '미실행 (로컬 요약에서 임의 통과 처리하지 않음)',
      requestId: null,
      checkedAt: null,
      status: 'not_executed',
    },
  ];

  return response.status(200).json({
    schema: 'aleph.ops.summary.v1',
    checkedAt,
    decider: {
      ruleIds: [...RULE_IDS],
      status: 'executed',
    },
    detection: {
      rule: 'burst_read',
      normalAction: detectNormal.action,
      burstAction: detectBurst.action,
      status: 'executed',
    },
    revocation: {
      status: 'not_executed',
      note: '운영 반 엔진의 실제 세션 회수 경로는 별도 연결·시험 대상입니다.',
    },
    recovery: {
      restoreRoute: '/api/restore',
      policyVersion: 'aleph.policy.backup.v1',
      status: 'configured',
    },
    attacks41: {
      total: 41,
      executedInSummary: table.filter((row) => row.status === 'executed').length,
      unexecuted: 41 - table.filter((row) => row.status === 'executed').length,
      note: '실행하지 않은 항목은 미실행으로 구분하며 41종 통과 여부는 운영 심판이 판정합니다.',
    },
    attribution: {
      engine: 'ALEPH SDP 엔진 사용 (운영 측 제공)',
      studentWork: [
        'src/decider.mjs',
        'src/detect.mjs',
        'api/notes/index.js',
        'api/notes/[id].js',
        'api/notices/index.js',
        'api/notices/[id].js',
        'api/restore.js',
        'api/device/status.js',
        'api/ops/summary.js',
        'public/index.html',
        'public/ops.html',
        'public/manifest.webmanifest',
      ],
    },
    table,
  });
}
