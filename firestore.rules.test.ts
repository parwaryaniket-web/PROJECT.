/**
 * Security Rule Verification Scenarios (Dirty Dozen)
 * Run against Firebase Emulator when `@firebase/rules-unit-testing` is attached.
 */
export interface DirtyDozenScenario {
  id: number;
  name: string;
  actor: 'anonymous' | 'nonOwnerVerified' | 'creatorUnverified' | 'creatorVerified';
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  path: string;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_SCENARIOS: DirtyDozenScenario[] = [
  { id: 1, name: 'Unauthenticated keepsake read before login', actor: 'anonymous', operation: 'get', path: 'keepsakes/shared', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Non-owner verified user create', actor: 'nonOwnerVerified', operation: 'create', path: 'keepsakes/shared', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Visitor log spoofing another user UID', actor: 'nonOwnerVerified', operation: 'create', path: 'keepsakes/shared/visitors/otherUid', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Unverified creator email spoof update', actor: 'creatorUnverified', operation: 'update', path: 'keepsakes/shared', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Friend photo/text overwrite attempt', actor: 'nonOwnerVerified', operation: 'update', path: 'keepsakes/shared', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Shadow ghost field injection', actor: 'creatorVerified', operation: 'update', path: 'keepsakes/shared', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Owner reassignment on update', actor: 'creatorVerified', operation: 'update', path: 'keepsakes/shared', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Client-backdated firstSeenAt or updatedAt timestamp', actor: 'nonOwnerVerified', operation: 'update', path: 'keepsakes/shared/visitors/nonOwnerUid', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Oversized / invalid path ID poisoning', actor: 'creatorVerified', operation: 'create', path: 'keepsakes/invalid..id', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Oversized media chunk (>550KB)', actor: 'creatorVerified', operation: 'create', path: 'keepsakes/shared/media/m1/chunks/0', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Orphaned chunk write without parent media doc', actor: 'creatorVerified', operation: 'create', path: 'keepsakes/shared/media/missing/chunks/0', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Visitor PII collection list scrape by non-owner', actor: 'nonOwnerVerified', operation: 'list', path: 'keepsakes/shared/visitors', expected: 'PERMISSION_DENIED' },
];
