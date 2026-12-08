// The student changes this check as each stage adds an attack to the same app.
// Never return tokens, private keys, real names, or note bodies.
export async function runAttackChecks(config) {
  let app;
  try {
    app = new URL(config.publicAppUrl);
  } catch {
    throw new Error('aleph.config.json의 실제 배포 주소를 먼저 넣어 주세요.');
  }
  if (app.protocol !== 'https:' || app.username || app.password || app.search || app.hash
      || app.pathname !== '/' || app.hostname.endsWith('.example')) {
    throw new Error('aleph.config.json의 실제 배포 주소를 먼저 넣어 주세요.');
  }

  if (config.step === 1) {
    if (typeof config.sampleMarker !== 'string' || !config.sampleMarker) {
      throw new Error('가상 메모의 확인 표시를 넣어 주세요.');
    }
    const response = await fetch(new URL('/data.json', app), {
      redirect: 'error', signal: AbortSignal.timeout(10000),
    });
    let visible = false;
    if (response.ok) {
      try {
        const data = await response.json();
        visible = data?.sampleMarker === config.sampleMarker && Array.isArray(data.notes)
          && data.notes.length > 0;
      } catch {
        // A non-JSON response is a failed check, not a successful deployment.
      }
    }
    return [{
      attackId: 'anonymous_note_read',
      expected: '비로그인 화면에서 가상 메모를 확인',
      observed: visible
        ? '비로그인 요청에서 공개 가상 메모 확인 표시가 보임'
        : `비로그인 요청에서 확인 표시가 보이지 않음 (HTTP ${response.status})`,
    }];
  }

  if (config.step === 2) {
    const dataResp = await fetch(new URL('/data.json', app), {
      redirect: 'error', signal: AbortSignal.timeout(10000),
    });
    let staticCleared = dataResp.status === 404;
    if (!staticCleared && dataResp.ok) {
      try {
        const parsed = await dataResp.json();
        staticCleared = Array.isArray(parsed?.notes) && parsed.notes.length === 0;
      } catch {
        staticCleared = false;
      }
    }
    const apiResp = await fetch(new URL('/api/notes', app), {
      redirect: 'error', signal: AbortSignal.timeout(10000),
    });
    const alephResp = await fetch(new URL('/aleph.json', app), {
      redirect: 'error', signal: AbortSignal.timeout(10000),
    });
    return [
      {
        attackId: 'static_data_removed',
        expected: '/data.json이 404이거나 메모 0건 반환',
        observed: staticCleared
          ? `정적 /data.json에서 가상 메모 제거 확인 (HTTP ${dataResp.status})`
          : `정적 /data.json에 자료가 남아 있음 (HTTP ${dataResp.status})`,
      },
      {
        attackId: 'server_api_notes_read',
        expected: '서버 API /api/notes가 DB 가상 메모를 반환',
        observed: `HTTP ${apiResp.status} 응답 확인`,
      },
      {
        attackId: 'deployment_identity_open',
        expected: '/aleph.json이 정상 응답',
        observed: `HTTP ${alephResp.status} 응답 확인`,
      },
    ];
  }

  if (config.step >= 3) {
    const unauthGet = await fetch(new URL('/api/notes', app), {
      redirect: 'error', signal: AbortSignal.timeout(10000),
    });
    const unauthPost = await fetch(new URL('/api/notes', app), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'probe', body: 'probe' }),
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });
    const fakeTokenGet = await fetch(new URL('/api/notes', app), {
      headers: { Authorization: 'Bearer invalid.token.signature' },
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });
    const alephResp = await fetch(new URL('/aleph.json', app), {
      redirect: 'error', signal: AbortSignal.timeout(10000),
    });

    return [
      {
        attackId: 'unauth_notes_get_blocked',
        expected: '비로그인 GET /api/notes가 401/403 JSON으로 거부됨',
        observed: `HTTP ${unauthGet.status} (${unauthGet.headers.get('content-type') ?? 'unknown'})`,
      },
      {
        attackId: 'unauth_notes_post_blocked',
        expected: '비로그인 POST /api/notes가 401/403 JSON으로 거부됨',
        observed: `HTTP ${unauthPost.status}`,
      },
      {
        attackId: 'forged_token_blocked',
        expected: '위조 토큰 GET /api/notes가 401/403으로 거부됨',
        observed: `HTTP ${fakeTokenGet.status}`,
      },
      {
        attackId: 'deployment_identity_open',
        expected: '/aleph.json이 정상 응답',
        observed: `HTTP ${alephResp.status}`,
      },
    ];
  }

  throw new Error('이 단계의 공격 점검을 src/attack-check.mjs에 구현해 주세요.');
}
