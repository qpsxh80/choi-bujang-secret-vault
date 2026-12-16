import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

function sha256(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

export async function createPolicySnapshot() {
  const deciderSource = await readFile(resolve(root, 'src', 'decider.mjs'), 'utf8');
  const config = JSON.parse(await readFile(resolve(root, 'aleph.config.json'), 'utf8'));
  const dbPolicySql = await readFile(resolve(root, 'supabase', 'stage5-revoke.sql'), 'utf8');

  const snapshot = {
    schema: 'aleph.policy.backup.v1',
    allowedRoutes: config.allowedRoutes,
    deciderHash: sha256(deciderSource),
    dbPolicyHash: sha256(dbPolicySql),
  };
  const digest = sha256(JSON.stringify(snapshot));
  return { snapshot, digest };
}

export function verifyAndDiff(verified, candidate) {
  const recomputed = sha256(JSON.stringify(verified.snapshot));
  if (recomputed !== verified.digest) {
    throw new Error('POLICY_BACKUP_HASH_MISMATCH');
  }
  const diffs = [];
  if (JSON.stringify(verified.snapshot.allowedRoutes) !== JSON.stringify(candidate.allowedRoutes)) {
    diffs.push({
      field: 'allowedRoutes',
      expected: verified.snapshot.allowedRoutes,
      actual: candidate.allowedRoutes,
    });
  }
  if (verified.snapshot.deciderHash !== candidate.deciderHash) {
    diffs.push({ field: 'deciderHash', expected: verified.snapshot.deciderHash, actual: candidate.deciderHash });
  }
  if (verified.snapshot.dbPolicyHash !== candidate.dbPolicyHash) {
    diffs.push({ field: 'dbPolicyHash', expected: verified.snapshot.dbPolicyHash, actual: candidate.dbPolicyHash });
  }
  return diffs;
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  const verified = await createPolicySnapshot();
  const tampered = {
    ...verified.snapshot,
    allowedRoutes: [...verified.snapshot.allowedRoutes, 'GET /api/notes'],
  };
  const diffs = verifyAndDiff(verified, tampered);
  console.log(`정책 백업 해시: ${verified.digest.slice(0, 16)}...`);
  console.log(`모의 변조 차이: ${diffs.length}건 (${diffs.map((d) => d.field).join(', ')})`);
  const restored = { ...verified.snapshot };
  const afterDiffs = verifyAndDiff(verified, restored);
  console.log(`복원 후 차이: ${afterDiffs.length}건`);
}
