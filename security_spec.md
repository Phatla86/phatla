# Security Specification — Lumio WorkSync

## 1. Data Invariants
1. All workspace subcollections (`members`, `staff`, `shifts`, `tasks`, `swapRequests`, `notifications`) require authenticated, email-verified membership in `/workspaces/{workspaceId}/members/{request.auth.uid}` (Master Gate) and must carry `workspaceId == workspaceId`.
2. PII (`email`) is strictly isolated in `/users/{uid}/private/profile` and `/admins/{uid}`, readable only by the owner or verified admin. Shared collections (`staff`, `members`, `shifts`, `tasks`) contain zero email addresses.
3. Role integrity: Users joining `/workspaces/{workspaceId}/members/{uid}` can only create `role == 'employee'` with a valid workspace `joinCode`, and cannot self-escalate `role` to `'manager'` on update. Only bootstrapped/registered admins or existing managers can assign `'manager'`.
4. Schedule authority: Only workspace managers can create, update, or delete `/shifts/{shiftId}` and create or delete `/tasks/{taskId}`. Employees can only update checklist/status fields (`status`, `checklist`, `completedByUid`, `updatedAt`) on `/tasks/{taskId}`.
5. Terminal state locking: Once `/swapRequests/{requestId}` leaves `'pending'` (`approved`, `rejected`, `cancelled`), no further updates are permitted (except admin correction).
6. Server timestamp enforcement: All `createdAt` and `updatedAt` timestamps must match `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Shift Read**: `GET /workspaces/lumio-cn-32/shifts/2026-12-11_phat` with `auth == null`.
2. **Unverified Email Write**: `CREATE /workspaces/lumio-cn-32/swapRequests/req1` with `email_verified: false`.
3. **Self-Role Escalation on Join**: `CREATE /workspaces/lumio-cn-32/members/attackerUid` with `{ role: "manager", joinCode: "LUMIO32" }`.
4. **Role Escalation on Update**: Employee `UPDATE /workspaces/lumio-cn-32/members/empUid` changing `{ role: "manager" }`.
5. **Wrong Join Code**: `CREATE /workspaces/lumio-cn-32/members/outsider` with `{ role: "employee", joinCode: "WRONG" }`.
6. **Employee Modifying Shift Schedule**: Non-manager `UPDATE /workspaces/lumio-cn-32/shifts/2026-12-11_phat` changing `{ shiftCode: "OFF" }`.
7. **Shadow Ghost Field Injection**: Manager `CREATE /workspaces/lumio-cn-32/tasks/t1` with extra `{ isSuperApproved: true }`.
8. **Cross-User PII Snooping**: Employee A `GET /users/employeeB/private/profile`.
9. **Requester Spoofing on Swap Request**: User A `CREATE /workspaces/lumio-cn-32/swapRequests/s1` with `{ requesterUid: "userB" }`.
10. **Terminal Swap State Tampering**: Manager `UPDATE /workspaces/lumio-cn-32/swapRequests/s1` where `existing.status == 'approved'` to `'rejected'`.
11. **Oversized ID Poisoning**: `CREATE /workspaces/lumio-cn-32/tasks/${'a'.repeat(200)}` (fails `isValidId`).
12. **Client Timestamp Spoofing**: `CREATE /workspaces/lumio-cn-32/tasks/t2` with `createdAt: Timestamp(2020-01-01)`.
