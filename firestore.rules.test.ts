// Security Rules Verification Specification (Phase 0)
// Documents all Dirty Dozen adversarial payload assertions for firestore.rules.

export interface SecurityTestCase {
  id: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED' | 'ALLOW';
  description: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    targetPath: '/brands/test-brand',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Rejects unverified email claiming admin address.',
  },
  {
    id: 'DD-02',
    targetPath: '/admins/attacker-uid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Blocks self-assigned admin escalation.',
  },
  {
    id: 'DD-03',
    targetPath: '/orders/other-user-order',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    description: 'Blocks reading another customer order PII.',
  },
  {
    id: 'DD-04',
    targetPath: '/users/user-a',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Rejects shadow fields like isAdmin or creditBalance via hasOnly().',
  },
  {
    id: 'DD-05',
    targetPath: '/orders/order-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Rejects creating an order with status other than Order Placed.',
  },
  {
    id: 'DD-06',
    targetPath: '/products/prod-1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Rejects non-admin price modification on product documents.',
  },
  {
    id: 'DD-07',
    targetPath: '/users/invalid..id',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Rejects malformed or oversized document IDs via isValidId().',
  },
  {
    id: 'DD-08',
    targetPath: '/orders/order-2',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Rejects client-spoofed timestamps not equal to request.time.',
  },
  {
    id: 'DD-09',
    targetPath: '/users/user-a',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Rejects unbounded savedAddresses arrays exceeding max cap (10).',
  },
  {
    id: 'DD-10',
    targetPath: '/orderTracking',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    description: 'Blocks list enumeration on orderTracking, users, and newsletterSubscribers.',
  },
  {
    id: 'DD-11',
    targetPath: '/orders/cancelled-order',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Blocks non-admin status transitions from terminal order states.',
  },
  {
    id: 'DD-12',
    targetPath: '/orders/orphan-order',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Enforces atomic batch creation of matching orderTracking projection via existsAfter.',
  },
];
