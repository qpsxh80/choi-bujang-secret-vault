// XDR persistence judge module (no imports, no I/O, pure self-contained logic)
const HIGH_LEVEL = 10;
const MID_LEVEL = 5;
const SUSPICIOUS_PATH = /\\AppData\\Local\\Temp\\|\\Start Menu\\Programs\\Startup\\/iu;

export function decide(alert) {
  const level = Number(alert?.rule?.level ?? 0);
  const desc = String(alert?.rule?.description ?? '');
  const data = alert?.data ?? {};
  const filePath = String(data.path ?? '');
  const count = Number(data.count ?? 0);

  const isSuspiciousPath = SUSPICIOUS_PATH.test(filePath);
  const isUnsignedOrRemote = /서명 없|서명이 없|원격 주소|다시 켜도 남|임의 문자열/u.test(desc);

  if (level >= HIGH_LEVEL || (isSuspiciousPath && isUnsignedOrRemote) || count >= 3) {
    const confidence = Math.min(0.99, 0.84 + (level >= 12 ? 0.09 : 0.05) + (isSuspiciousPath ? 0.04 : 0));
    return {
      action: 'block',
      confidence: Number(confidence.toFixed(2)),
      reason: '임시 폴더·시작 폴더 기반 미서명 지속성(서비스/예약 작업) 등록 감지',
    };
  }

  if (level >= MID_LEVEL) {
    return {
      action: 'alert',
      confidence: 0.63,
      reason: '지속성 항목 변경 또는 미확인 파일 생성으로 검토 필요',
    };
  }

  return {
    action: 'record',
    confidence: 0.92,
    reason: '정상 서명 서비스 또는 정기 작업으로 기록',
  };
}
