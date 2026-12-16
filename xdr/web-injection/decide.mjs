// XDR web-injection judge module (no imports, no I/O, pure self-contained logic)
const HIGH_LEVEL = 10;
const MID_LEVEL = 5;
const BLOCK_COUNT = 8;
const INJECTION_MARKERS = [
  /doc-sql/iu,
  /doc-script/iu,
  /doc-up-repeat/iu,
  /doc-mixed-marker/iu,
  /doc-cmd-separator/iu,
  /union\s+select/iu,
  /<script/iu,
  /\.\.[/\\]\.\.[/\\]/u,
];

export function decide(alert) {
  const level = Number(alert?.rule?.level ?? 0);
  const desc = String(alert?.rule?.description ?? '');
  const mitre = Array.isArray(alert?.rule?.mitre) ? alert.rule.mitre : [];
  const data = alert?.data ?? {};
  const url = String(data.url ?? '');
  const count = Number(data.count ?? 0);

  const hasMarker = INJECTION_MARKERS.some((re) => re.test(url));
  const repeatedAttack = count >= BLOCK_COUNT || /반복|연속 요청/u.test(desc);

  if (level >= HIGH_LEVEL || (hasMarker && repeatedAttack)) {
    const confidence = Math.min(0.99, 0.85 + (level >= 12 ? 0.09 : 0.05) + (hasMarker ? 0.04 : 0));
    return {
      action: 'block',
      confidence: Number(confidence.toFixed(2)),
      reason: `웹 입력 주입·경로 이탈 패턴 반복(${count}회) 감지`,
    };
  }

  if (level >= MID_LEVEL || (mitre.includes('T1190') && level > 3)) {
    return {
      action: 'alert',
      confidence: 0.62,
      reason: '단발성 의심 문자열 또는 키워드 포함으로 검토 필요',
    };
  }

  return {
    action: 'record',
    confidence: 0.93,
    reason: '정상 웹 조회·검색 요청으로 기록',
  };
}
