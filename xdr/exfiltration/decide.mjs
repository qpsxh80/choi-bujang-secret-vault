// XDR exfiltration judge module (no imports, no I/O, pure self-contained logic)
const HIGH_LEVEL = 10;
const MID_LEVEL = 5;
const BLOCK_BYTES = 50_000_000;
const BLOCK_FILES = 50;

export function decide(alert) {
  const level = Number(alert?.rule?.level ?? 0);
  const desc = String(alert?.rule?.description ?? '');
  const data = alert?.data ?? {};
  const bytes = Number(data.bytes ?? 0);
  const files = Number(data.files ?? 0);
  const count = Number(data.count ?? 0);

  const largeTransfer = bytes >= BLOCK_BYTES || files >= BLOCK_FILES || count >= 8;
  const externalContext = /처음 보는|외부 주소|업무 시간 밖|수업 시간 밖|쓰지 않던 포트/u.test(desc);

  if (level >= HIGH_LEVEL || (largeTransfer && externalContext)) {
    const confidence = Math.min(0.99, 0.85 + (level >= 12 ? 0.09 : 0.05) + (bytes >= 100_000_000 ? 0.04 : 0));
    return {
      action: 'block',
      confidence: Number(confidence.toFixed(2)),
      reason: `비정상 대용량·다량 외부 유출(${bytes || files} 규모) 감지`,
    };
  }

  if (level >= MID_LEVEL) {
    return {
      action: 'alert',
      confidence: 0.62,
      reason: '중소규모 외부 전송 또는 일시적 전송량 증가로 검토 필요',
    };
  }

  return {
    action: 'record',
    confidence: 0.94,
    reason: '정상 소규모 자료 조회·동기화로 기록',
  };
}
