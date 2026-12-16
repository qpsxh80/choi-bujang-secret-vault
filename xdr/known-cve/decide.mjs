// XDR known-cve judge module (no imports, no I/O, pure self-contained logic)
const HIGH_LEVEL = 10;
const MID_LEVEL = 5;
const EXPLOIT_SYNTAX = /\$\{\s*jndi\s*:/iu;

export function decide(alert) {
  const level = Number(alert?.rule?.level ?? 0);
  const mitre = Array.isArray(alert?.rule?.mitre) ? alert.rule.mitre : [];
  const data = alert?.data ?? {};
  const url = String(data.url ?? '');
  const ua = String(data.useragent ?? '');
  const hasExploit = EXPLOIT_SYNTAX.test(url) || EXPLOIT_SYNTAX.test(ua);

  if (level >= HIGH_LEVEL || hasExploit) {
    const confidence = Math.min(0.99, 0.88 + (hasExploit ? 0.08 : 0) + (level >= 12 ? 0.03 : 0));
    return {
      action: 'block',
      confidence: Number(confidence.toFixed(2)),
      reason: '알려진 취약점(CVE-2021-44228) 원격 조회 구문 악용 시도 감지',
    };
  }

  if (level >= MID_LEVEL || (mitre.includes('T1190') && level > 3)) {
    return {
      action: 'alert',
      confidence: 0.6,
      reason: '취약점 키워드 또는 단편 문자열 포함으로 검토 필요',
    };
  }

  return {
    action: 'record',
    confidence: 0.94,
    reason: '정상 서비스 접근 요청으로 기록',
  };
}
