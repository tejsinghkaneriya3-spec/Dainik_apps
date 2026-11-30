# DAINIK Firestore Security Specification (Phase 0)

## 1. Entities & Collections
- **`/users/{userId}`** (`UserProfile`)
  - Stores authenticated user identity (`uid`, `displayName`, `email`, `photoURL`, `role`) and aggregate local usage counts (`notesCount`, `tasksCount`, `expensesCount`, `khataCount`) for Admin dashboard reporting.
  - Sensitive personal data (notes, tasks, expenses, khata entries, document vault) remains offline-first in device `localStorage` and is NOT uploaded to shared collections.
- **`/appConfig/{configId}`** (`AdMobConfig`, `configId == "admob"`)
  - Stores global Google AdMob configuration (`enabled`, `testMode`, `showWebPreview`, ad unit IDs, placement flags) controlled exclusively by the verified Admin (`tejsinghkaneriya3@gmail.com`).
- **`/feedbackLogs/{feedbackId}`** (`FeedbackLog`)
  - Stores user-submitted feedback, bug reports, ratings, and admin triage statuses (`new`, `reviewed`, `resolved`).
- **`/test/{docId}`** (`docId == "connection"`)
  - Read-only connectivity probe target for `getDocFromServer` startup checks.

## 2. Roles & Authorization
- **Guest (Unauthenticated)**: Cannot read or write `/users/*` or `/feedbackLogs/*`. May read `/appConfig/admob` (non-PII ad unit configuration) and `/test/connection`.
- **Standard User (`isAuthenticated()`)**:
  - Can create `/users/{request.auth.uid}` only with `role == 'user'`.
  - Can read (`get`, and `list` scoped to `resource.data.uid == request.auth.uid`), update, and delete only their own `/users/{userId}` document.
  - Cannot modify `uid`, `createdAt`, or escalate `role` to `'admin'`.
  - Can create `/feedbackLogs/{feedbackId}` only with `uid == request.auth.uid`, `status == 'new'`, `adminNote == ''`, and `email_verified == true`; can only read/delete their own feedback logs and cannot list other users' feedback.
  - Cannot write `/appConfig/*`.
- **Verified Admin (`isAdmin()`)**:
  - Strictly defined as `request.auth != null && request.auth.token.email.lower() == 'tejsinghkaneriya3@gmail.com' && request.auth.token.email_verified == true`.
  - Can read (`get` and `list`) all `/users/*` and `/feedbackLogs/*` documents, triage feedback (`status`, `adminNote`), update or delete `/users/*` and `/feedbackLogs/*`, and create/update/delete `/appConfig/admob`.

## 3. Data Integrity & Invariants
- Default-deny catch-all rule (`match /{document=**} { allow read, write: if false; }`) rejects all unlisted paths.
- Path ID validation (`isValidId`) enforces safe document IDs (`[a-zA-Z0-9_-]{1,128}`).
- Strict key validation (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update) rejects unexpected fields.
- Type, length, and integer bounds enforced on all strings, counts, ratings, booleans, and nested `placements` map.
- Server timestamp validation enforces `createdAt == request.time` on create, `createdAt` immutability on update, and `updatedAt == request.time` on writes.
