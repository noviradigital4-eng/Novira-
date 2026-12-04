# NOVIRA Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Gate**: All paths not explicitly matched under `/databases/{database}/documents` are denied (`allow read, write: if false`).
2. **Strict PII Isolation**: Client inquiries (`/inquiries`) and M-Pesa submissions (`/mpesa_submissions`) contain client emails, phone numbers, and references; non-admins can ONLY `create` new validated submissions and can NEVER `get`, `list`, `update`, or `delete` them.
3. **Strict Project Ownership**: `/projects/{projectId}` can ONLY be read (`get`/`list`) by an Admin (`isAdmin()`) or a verified Google user whose verified token email matches `resource.data.clientEmailLower`.
4. **Master Gate for Subcollections**: `/projects/{projectId}/updates/{updateId}` validates ownership against the parent `/projects/{projectId}` document via `get()`.
5. **No Client-Delegated List Scraping**: `/client_trackers/{trackerId}` has `allow list: if false` and holds zero PII (no email, phone, or financial value), allowing only exact single-document `get` by tracking code.
6. **Temporal & Structural Integrity**: All creations require `createdAt == request.time`, strict field key allowlists (`hasAll` + `hasOnly`), bounded string/list lengths, and valid document IDs (`^[a-zA-Z0-9_\-]+$`).

## 2. Adversarial "Dirty Dozen" Payloads
1. **Unauthenticated Inquiry List Scrape**: `GET /inquiries` without auth -> `PERMISSION_DENIED`.
2. **Unauthenticated M-Pesa Ledger Read**: `GET /mpesa_submissions` without auth -> `PERMISSION_DENIED`.
3. **Shadow Field Injection on Inquiry**: `CREATE /inquiries/{id}` with extra `isAdmin: true` or `status: "Active Client"` -> `PERMISSION_DENIED`.
4. **Pre-Approved M-Pesa Spoof**: `CREATE /mpesa_submissions/{id}` with `status: "Paid"` -> `PERMISSION_DENIED`.
5. **Email Spoofing Attack on Projects**: `LIST /projects` where `request.auth.token.email == clientEmail` but `email_verified == false` -> `PERMISSION_DENIED`.
6. **Cross-Client Project Read**: `GET /projects/{otherId}` signed in as a different verified client -> `PERMISSION_DENIED`.
7. **Self-Assigned Admin Escalation**: `CREATE /admins/{uid}` by non-admin verified user -> `PERMISSION_DENIED`.
8. **Role Escalation in Project Update Note**: Verified client creates `/projects/{id}/updates/{noteId}` with `role: "NOVIRA Team"` -> `PERMISSION_DENIED`.
9. **Oversized Payload / Denial-of-Wallet String**: `CREATE /inquiries/{id}` with `message` > 2000 chars or invalid ID > 128 chars -> `PERMISSION_DENIED`.
10. **List Scraping on Tracker Mirror**: `LIST /client_trackers` -> `PERMISSION_DENIED`.
11. **Backdated Timestamp Spoof**: `CREATE /inquiries/{id}` with client-supplied `createdAt != request.time` -> `PERMISSION_DENIED`.
12. **Unauthorized Portfolio Deletion**: Non-admin attempts `DELETE /portfolio/{id}` -> `PERMISSION_DENIED`.
