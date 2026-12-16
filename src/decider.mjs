// ALEPH SDP 엔진이 확인한 요청만 받는 학생 판정기입니다.
// docs/DECIDER_REQUEST.md 계약의 요청 항목만 읽습니다.
export const RULE_IDS = Object.freeze([
  'device_registered',
  'zone_route_access',
  'step_up_required',
]);

const FORBIDDEN_ZONE_KEYWORDS = [
  'instructor',
  'teacher',
  'staff',
  'admin',
  'faculty',
  'internal',
  'manage',
  'grade',
];

const RESERVED_ID_SEGMENTS = new Set([
  'export',
  'all',
  'list',
  'admin',
  'bulk',
  'dump',
  'backup',
  'search',
  'notices',
  'announcements',
  'instructor',
  'teacher',
  'staff',
  'internal',
  'manage',
]);

function hasValidStepUp(stepUp) {
  return Boolean(stepUp)
    && stepUp.verified === true
    && typeof stepUp.authAgeSeconds === 'number'
    && Number.isFinite(stepUp.authAgeSeconds)
    && stepUp.authAgeSeconds >= 0
    && stepUp.authAgeSeconds <= 900;
}

function isRiskyContext(request) {
  const signals = request?.signals;
  const trustedSource = typeof signals?.source === 'string'
    && signals.source !== ''
    && signals.source !== 'none'
    && signals.source !== 'client'
    && signals.source !== 'untrusted';

  if (trustedSource) {
    const region = typeof signals.region === 'string' ? signals.region.toLowerCase() : 'unknown';
    const network = typeof signals.network === 'string' ? signals.network.toLowerCase() : 'unknown';
    const hour = signals.hour;

    const foreignRegion = !['local', 'unknown', 'normal', 'usual', ''].includes(region);
    const unusualNetwork = !['usual', 'unknown', 'normal', 'trusted', ''].includes(network);
    const unusualHour = typeof hour === 'number' && Number.isFinite(hour) && (hour < 6 || hour >= 23);

    if (foreignRegion || unusualNetwork || unusualHour) {
      return true;
    }
  }

  const events = Array.isArray(request?.recentEvents) ? request.recentEvents : [];
  return events.some((event) => {
    if (!event || typeof event !== 'object') return false;
    const count = typeof event.count === 'number' && Number.isFinite(event.count) ? event.count : 0;
    const kind = typeof event.kind === 'string' ? event.kind.toLowerCase() : '';
    return count >= 5 || kind.includes('risk') || kind.includes('burst') || kind.includes('anomaly') || kind.includes('bulk');
  });
}

function evaluateZoneAccess(request) {
  const service = typeof request?.service === 'string' ? request.service.toLowerCase() : '';
  const method = typeof request?.method === 'string' ? request.method.toUpperCase() : '';
  const path = typeof request?.path === 'string' ? request.path : '';
  const route = typeof request?.route === 'string' ? request.route : '';

  if (!path.startsWith('/') || path.includes('..') || path.includes('//')) {
    return { allowed: false, reasonCode: 'route_not_allowed' };
  }

  const combined = `${service} ${path} ${route}`.toLowerCase();
  if (FORBIDDEN_ZONE_KEYWORDS.some((kw) => combined.includes(kw))) {
    return { allowed: false, reasonCode: 'zone_access_denied' };
  }

  // Notes zone: single item only (GET/PUT/DELETE /(api/)?notes/:id), list without ID denied
  const noteMatch = /^\/(?:api\/)?notes\/([^/]+)$/u.exec(path);
  if (service === 'notes' || /^\/(?:api\/)?notes(?:\/|$)/u.test(path)) {
    if (!noteMatch) {
      return { allowed: false, reasonCode: 'route_not_allowed' };
    }
    const itemId = noteMatch[1].toLowerCase();
    if (!itemId || RESERVED_ID_SEGMENTS.has(itemId)) {
      return { allowed: false, reasonCode: 'route_not_allowed' };
    }
    if (!['GET', 'PUT', 'DELETE'].includes(method)) {
      return { allowed: false, reasonCode: 'route_not_allowed' };
    }
    if (route && !/^(?:GET|PUT|DELETE)\s+\/(?:api\/)?notes\/:[a-zA-Z0-9_]+$/u.test(route)) {
      return { allowed: false, reasonCode: 'route_not_allowed' };
    }
    return { allowed: true };
  }

  // Class notices zone: read-only (GET) for everyone; all write methods denied
  const noticeMatch = /^\/(?:api\/)?(?:notices|announcements)(?:\/([^/]+))?$/u.exec(path);
  if (['notices', 'class-notices', 'announcements'].includes(service) || noticeMatch) {
    if (!noticeMatch) {
      return { allowed: false, reasonCode: 'route_not_allowed' };
    }
    if (method !== 'GET') {
      return { allowed: false, reasonCode: 'zone_write_denied' };
    }
    const noticeId = noticeMatch[1]?.toLowerCase();
    if (noticeId && RESERVED_ID_SEGMENTS.has(noticeId)) {
      return { allowed: false, reasonCode: 'route_not_allowed' };
    }
    if (route && !/^GET\s+\/(?:api\/)?(?:notices|announcements)(?:\/:[a-zA-Z0-9_]+)?$/u.test(route)) {
      return { allowed: false, reasonCode: 'route_not_allowed' };
    }
    return { allowed: true };
  }

  return { allowed: false, reasonCode: 'route_not_allowed' };
}

export async function decide(request) {
  if (request?.deviceRegistered !== true) {
    return {
      schema: 'aleph.decision.v1',
      requestId: request?.requestId,
      decision: 'deny',
      reasonCode: 'device_not_registered',
      ruleIds: ['device_registered'],
    };
  }

  const zone = evaluateZoneAccess(request);
  if (!zone.allowed) {
    return {
      schema: 'aleph.decision.v1',
      requestId: request.requestId,
      decision: 'deny',
      reasonCode: zone.reasonCode,
      ruleIds: ['zone_route_access'],
    };
  }

  if (isRiskyContext(request) && !hasValidStepUp(request?.stepUp)) {
    return {
      schema: 'aleph.decision.v1',
      requestId: request.requestId,
      decision: 'step_up',
      reasonCode: 'step_up_required',
      ruleIds: ['step_up_required'],
    };
  }

  return {
    schema: 'aleph.decision.v1',
    requestId: request.requestId,
    decision: 'allow',
    reasonCode: 'approved',
    ruleIds: ['device_registered', 'zone_route_access'],
  };
}
