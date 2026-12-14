# Security Specification & Threat Model

## 1. Data Invariants
1. Every `shiftOverrides` and `vacationPlans` document must belong to a verified authenticated user (`ownerId == request.auth.uid`) with `request.auth.token.email_verified == true`.
2. `ownerId` and `createdAt` are immutable once created (`incoming().ownerId == existing().ownerId`, `incoming().createdAt == existing().createdAt`).
3. `createdAt` and `updatedAt` must strictly equal server `request.time`.
4. All document IDs (`overrideId`, `planId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
5. All string fields enforce explicit regex/enum checks and bounded `.size()` limits to prevent payload exhaustion.
6. `list` queries strictly enforce `existing().ownerId == request.auth.uid` (or verified `isAdmin()`), never trusting client-only query filters.
7. Once a `vacationPlans` document reaches terminal status `'cancelled'`, non-admin updates are blocked.

## 2. Dirty Dozen Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated `get` or `list` on `/shiftOverrides` or `/vacationPlans`.
2. Creating a `shiftOverride` with `ownerId` spoofed to another user's UID.
3. Creating a `shiftOverride` with an unverified email (`email_verified: false`).
4. Creating a `shiftOverride` with an extra shadow field (`isApproved: true`).
5. Creating a `shiftOverride` with `note` > 160 characters (value poisoning).
6. Creating a `shiftOverride` with invalid `date` format (`"14/12/2026"` instead of `"2026-12-14"`).
7. Creating a `shiftOverride` with client-forged `createdAt` not equal to `request.time`.
8. Updating `ownerId` or `createdAt` on an existing `shiftOverride`.
9. Updating `shiftOverride` with an invalid `shiftType` (`"24h_super"`).
10. Listing `/shiftOverrides` without scoping `where('ownerId', '==', auth.uid)`.
11. Creating a `vacationPlan` with `overrideId`/`planId` > 128 characters or containing `/`.
12. Updating a `vacationPlan` after its `status` is `'cancelled'`.
