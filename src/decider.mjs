// ALEPH SDP 엔진이 확인한 요청만 받는 학생 판정기입니다.
// docs/DECIDER_REQUEST.md 계약의 요청 항목만 읽습니다.
export const RULE_IDS = Object.freeze(['device_registered', 'step_up_required']);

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
  const hasRiskEvent = events.some((event) => {
    if (!event || typeof event !== 'object') return false;
    const count = typeof event.count === 'number' && Number.isFinite(event.count) ? event.count : 0;
    const kind = typeof event.kind === 'string' ? event.kind.toLowerCase() : '';
    return count >= 5 || kind.includes('risk') || kind.includes('burst') || kind.includes('anomaly') || kind.includes('bulk');
  });

  return hasRiskEvent;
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
    ruleIds: ['device_registered'],
  };
}
