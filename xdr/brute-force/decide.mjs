// XDR brute-force judge module (no imports, no I/O, pure self-contained logic)
const HIGH_LEVEL = 10;
const MID_LEVEL = 5;
const BLOCK_COUNT = 15;
const ALERT_COUNT = 3;

export function decide(alert) {
  const level = Number(alert?.rule?.level ?? 0);
  const desc = String(alert?.rule?.description ?? '');
  const mitre = Array.isArray(alert?.rule?.mitre) ? alert.rule.mitre : [];
  const data = alert?.data ?? {};
  const count = Number(data.count ?? 0);
  const accounts = typeof data.accounts === 'string'
    ? data.accounts.split(',').map((s) => s.trim()).filter(Boolean)
    : [];

  const hasBruteMitre = mitre.includes('T1110');
  const isSpray = accounts.length >= 5 || /여러 계정|서로 다른 계정/u.test(desc);
  const noSuccess = /성공은 없습니다|연속으로|이어졌습니다/u.test(desc);

  if (level >= HIGH_LEVEL || count >= BLOCK_COUNT || isSpray) {
    const confidence = Math.min(0.99, 0.82 + (level >= 12 ? 0.1 : 0.05) + (count >= 40 || isSpray ? 0.05 : 0));
    return {
      action: 'block',
      confidence: Number(confidence.toFixed(2)),
      reason: isSpray
        ? '단일 주소에서 다수 계정 대상 비밀번호 대입 공격 감지'
        : `단시간 내 로그인 실패 집중(${count || level}건${noSuccess ? ', 성공 없음' : ''})`,
    };
  }

  if (level >= MID_LEVEL || (hasBruteMitre && count >= ALERT_COUNT)) {
    return {
      action: 'alert',
      confidence: 0.65,
      reason: `로그인 실패 반복(${count}건)으로 추가 확인 필요`,
    };
  }

  return {
    action: 'record',
    confidence: 0.92,
    reason: '정상 인증 또는 일반 세션 활동으로 기록',
  };
}
