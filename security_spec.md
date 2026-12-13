# InvestIQ AI Firestore Security Specification

## 1. Data Invariants
1. Every document in `users/{userId}` belongs strictly to `request.auth.uid == userId` and isolates PII (`email`) from all other users.
2. Every `researchProjects/{projectId}` document belongs strictly to `userId == request.auth.uid`.
3. Every `companies/{companyId}`, `companyScores/{scoreId}`, and `researchReports/{reportId}` document cannot exist without an existing parent `researchProjects/{projectId}` owned by `request.auth.uid`.
4. `userId`, `projectId`, `companyId`, and `createdAt` are immutable after creation.
5. All `createdAt` and `updatedAt` timestamps must equal `request.time`.
6. Once a `researchProjects` document reaches terminal status `'failed'`, status cannot be mutated unless via valid project transition; completed projects only allow weight/score summary updates (`weights`, `averageScore`, `companyCount`, `updatedAt`).

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/write to `/users/u1`.
2. Authenticated user `u2` attempting `get` on `/users/u1` (PII leak).
3. Authenticated user `u1` creating `/users/u1` with an extra shadow field `isAdmin: true`.
4. Authenticated user `u1` creating `/researchProjects/bad..id` (ID poisoning / oversized ID > 128 chars).
5. Authenticated user `u2` creating `/researchProjects/p1` with `userId: "u1"` (Identity spoofing).
6. Authenticated user `u2` running a collection `list` query on `/researchProjects` without filtering `userId == u2` (Query trust test).
7. Authenticated user `u1` creating `/companies/c1` referencing a non-existent `projectId: "missing"`.
8. Authenticated user `u2` creating `/companies/c1` referencing `u1`'s `projectId`.
9. Authenticated user `u1` updating `/researchProjects/p1` and sneaking a ghost field `verifiedOverride: true`.
10. Authenticated user `u1` creating `/companyScores/s1` with forged `createdAt` timestamp not equal to `request.time`.
11. Authenticated user `u1` updating `/companies/c1` with an invalid non-number `overallScore` or oversized `evidence` array (> 30 items).
12. Authenticated user `u1` with `email_verified == false` attempting to create `/researchReports/r1`.
