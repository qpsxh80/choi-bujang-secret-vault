// XDR privilege judge module (no imports, no I/O, pure self-contained logic)
const HIGH_LEVEL = 10;
const MID_LEVEL = 5;

export function decide(alert) {
  const level = Number(alert?.rule?.level ?? 0);
  const desc = String(alert?.rule?.description ?? '');
  const data = alert?.data ?? {};
  const group = String(data.group ?? '').toLowerCase();
  const isAdminGroup = group === 'administrators' || group === 'admin' || group === 'root';
  const isEscalation = /관리자 그룹|관리자 명령|관리자 권한으로 바뀌|다른 계정의 권한/u.test(desc);

  if (level >= HIGH_LEVEL || (isAdminGroup && isEscalation)) {
    const confidence = Math.min(0.99, 0.85 + (level >= 12 ? 0.09 : 0.05) + (isAdminGroup ? 0.04 : 0));
    return {
      action: 'block',
      confidence: Number(confidence.toFixed(2)),
      reason: '비인가 관리자 그룹 편입 또는 비정상 권한 상승 명령 실행 감지',
    };
  }

  if (level >= MID_LEVEL) {
    return {
      action: 'alert',
      confidence: 0.64,
      reason: '권한 변경 또는 일회성 상승 시도로 추가 확인 필요',
    };
  }

  return {
    action: 'record',
    confidence: 0.93,
    reason: '정상 계정 활동 또는 인가된 관리 계정 로그인으로 기록',
  };
}
