// 9단계 탐지 함수: docs/DETECT_EVENTS.md 계약의 at, method, identity.sub 세 값만 읽습니다.
const TEN_MINUTES_MS = 10 * 60 * 1000;
const BURST_THRESHOLD = 120;

export function detect(events) {
  if (!Array.isArray(events)) throw new TypeError('invalid_detection_events');

  const timestampsBySubject = new Map();

  for (const event of events) {
    if (!event || typeof event !== 'object') continue;
    if (event.method !== 'GET') continue;
    const subject = event.identity?.sub;
    if (typeof subject !== 'string' || !subject) continue;
    if (typeof event.at !== 'string') continue;
    const ts = Date.parse(event.at);
    if (!Number.isFinite(ts)) continue;

    let list = timestampsBySubject.get(subject);
    if (!list) {
      list = [];
      timestampsBySubject.set(subject, list);
    }
    list.push(ts);
  }

  for (const [subject, timestamps] of timestampsBySubject.entries()) {
    if (timestamps.length <= BURST_THRESHOLD) continue;
    timestamps.sort((a, b) => a - b);
    let left = 0;
    for (let right = 0; right < timestamps.length; right += 1) {
      while (timestamps[right] - timestamps[left] > TEN_MINUTES_MS) {
        left += 1;
      }
      if (right - left + 1 > BURST_THRESHOLD) {
        return {
          action: 'propose_revocation',
          reasonCode: 'burst_read',
          subject,
        };
      }
    }
  }

  return { action: 'observe' };
}
