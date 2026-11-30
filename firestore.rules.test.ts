/**
 * Firestore Security Rules Test Specification (Phase 2)
 * Documents required assertions for /users/{userId} and /appConfig/admob.
 */

export const FIRESTORE_RULES_TEST_CASES = [
  {
    name: 'Unauthenticated user cannot read or write /users/{userId}',
    collection: '/users/user_1',
    auth: null,
    expectedGet: 'DENY',
    expectedList: 'DENY',
    expectedCreate: 'DENY',
  },
  {
    name: 'Authenticated user can create own profile only with role=user and serverTimestamp',
    collection: '/users/user_1',
    auth: { uid: 'user_1', email: 'other@example.com', email_verified: true },
    payload: { role: 'user' },
    expectedCreate: 'ALLOW',
  },
  {
    name: 'Authenticated user cannot self-assign admin role on create or update',
    collection: '/users/user_1',
    auth: { uid: 'user_1', email: 'other@example.com', email_verified: true },
    payload: { role: 'admin' },
    expectedCreate: 'DENY',
    expectedUpdate: 'DENY',
  },
  {
    name: 'Authenticated user cannot read another user profile (PII isolation)',
    collection: '/users/user_2',
    auth: { uid: 'user_1', email: 'other@example.com', email_verified: true },
    expectedGet: 'DENY',
  },
  {
    name: 'Unverified tejsinghkaneriya3@gmail.com token cannot obtain admin access',
    collection: '/appConfig/admob',
    auth: { uid: 'admin_spoof', email: 'tejsinghkaneriya3@gmail.com', email_verified: false },
    expectedCreate: 'DENY',
    expectedListUsers: 'DENY',
  },
  {
    name: 'Verified tejsinghkaneriya3@gmail.com admin can list users and manage /appConfig/admob',
    collection: '/appConfig/admob',
    auth: { uid: 'admin_1', email: 'tejsinghkaneriya3@gmail.com', email_verified: true },
    expectedListUsers: 'ALLOW',
    expectedCreate: 'ALLOW',
    expectedUpdate: 'ALLOW',
  },
  {
    name: 'Normal user cannot write /appConfig/admob',
    collection: '/appConfig/admob',
    auth: { uid: 'user_1', email: 'other@example.com', email_verified: true },
    expectedGet: 'ALLOW',
    expectedCreate: 'DENY',
    expectedUpdate: 'DENY',
    expectedDelete: 'DENY',
  },
  {
    name: 'Verified user can submit new feedback log for own uid only',
    collection: '/feedbackLogs/fb_1',
    auth: { uid: 'user_1', email: 'other@example.com', email_verified: true },
    payload: { uid: 'user_1', status: 'new', adminNote: '', rating: 5 },
    expectedCreate: 'ALLOW',
    expectedUpdate: 'DENY',
    expectedListAll: 'DENY',
  },
  {
    name: 'Verified admin can list and triage all feedbackLogs',
    collection: '/feedbackLogs/fb_1',
    auth: { uid: 'admin_1', email: 'tejsinghkaneriya3@gmail.com', email_verified: true },
    expectedListAll: 'ALLOW',
    expectedUpdate: 'ALLOW',
    expectedDelete: 'ALLOW',
  },
];
