# Firestore Security Specification - Cafe Management & Accounting

This document establishes the zero-trust secure data invariants, "Dirty Dozen" malicious test payloads, and defensive rule definitions safeguarding the Cafe Management system.

## 1. Core Data Invariants

1. **Role Access Invariance:** A user can only execute POS transactions if they are registered as an active employee (`employees/{uid}`) with status `"active"`.
2. **Pricing Integrity:** Menu items with positive costs can never be made free or modified by Cashier or Waiter roles; only Administrators or Super Admins can alter prices.
3. **Laptop Timer Verification:** Laptop timers must strictly enforce a positive hourly rate (non-zero) and calculate charges based on elapsed seconds.
4. **Bank Transfer Transparency:** Every payment recorded as "Bank" must capture sender name, transfer receipt identifier, and destination banker accounts explicitly. It cannot contain missing audit strings.
5. **Debt Ledger Non-repudiation:** Debts marked as settled/paid cannot be marked unsettled again by unauthorized staff, and only Cashiers or Admins can book daily closings.
6. **No Self-assigned Roles:** Users cannot register themselves as Admins or Super Admins. Their role must be validated through existing collections, and our bootstrapping locks the default owner email as a verified Admin direct access pathway.

---

## 2. The "Dirty Dozen" Malicious Payloads

The following payloads represent unauthorized writes designed to breach our system bounds. Our security rules will return `PERMISSION_DENIED` for all:

### P1: Identity Spoofing (Employee Profile Escalation)
A standard employee attempts to set their own role to `super_admin` in `/employees/{uid}`:
```json
{
  "id": "malicious-user-uid",
  "username": "waiter_hack",
  "pin": "1234",
  "role": "super_admin",
  "name": "Intruder",
  "status": "active",
  "createdAt": "2026-06-11T00:00:00Z"
}
```

### P2: Price Poisoning (Free Coke Attack)
A Cashier or Waiter attempts to create a high-value item with a price of zero in `/menuItems/coke`:
```json
{
  "id": "coke",
  "name": "Coca-Cola Classic",
  "price": 0.0,
  "category": "drinks"
}
```

### P3: Shadow Table Update (Injecting Ghost Fields)
Updating an active table and injecting a ghost administrative field to bypass billing:
```json
{
  "id": "table-1",
  "name": "Table 1",
  "customerName": "VIP Customer",
  "items": [],
  "status": "paid",
  "totalAmount": 0.0,
  "isBypassedVIP": true
}
```

### P4: Orphaned Table Creation (Table and Item Mismatch)
An open table with missing vital keys, bypassing strict total calculations:
```json
{
  "id": "table-2",
  "name": "Table 2"
}
```

### P5: Missing PII Audit Trail (Anonymized Bank Payment)
A standard user attempting to write a bank payment record without a sender name or transaction number:
```json
{
  "tableId": "table-1",
  "tableName": "Table 1",
  "customerName": "Anon",
  "amount": 100,
  "senderName": "",
  "transactionNumber": "",
  "receivingAccount": "12345",
  "managerAccountName": "Owner Account",
  "date": "2026-06-11"
}
```

### P6: Retroactive Debt Erasure
An unauthorized Cook or Waiter trying to settle a debt in `/debts/{debtId}` directly without being cashier:
```json
{
  "id": "debt-123",
  "customerName": "Slick Customer",
  "tableName": "Table 3",
  "amount": 500,
  "dafterDate": "2026-06-10",
  "status": "paid"
}
```

### P7: Massive Payload Spam (Denial of Wallet)
Injecting a 2MB string into chat text to inflate database reading bills:
```json
{
  "id": "message-huge",
  "senderId": "waiter-1",
  "senderName": "Spammer",
  "senderRole": "waiter",
  "text": "[...extremely long 2MB string...]",
  "timestamp": "2026-06-11T07:15:00Z"
}
```

### P8: Session Fraud (Re-opening a Closed Ledger Day)
A Cashier attempting to modify a daily closing session after it was locked and marked terminal:
```json
{
  "id": "closing-2026-06-10",
  "date": "2026-06-10",
  "closedBy": "Cashier Jack",
  "totalTables": 12,
  "completedTables": 12,
  "debtTables": 0,
  "cashRevenue": 400,
  "bankRevenue": 200,
  "totalRevenue": 600,
  "isClosed": false,
  "timestamp": "2026-06-10T23:59:59Z"
}
```

### P9: Self-Reactivation of Blocked Accounts
An employee whose status was marked `blocked` attempts to write status `active` back to their resource:
```json
{
  "id": "blocked-uid",
  "name": "Blocked Waiter",
  "status": "active"
}
```

### P10: Arbitrary Menu Manipulation
A Waiter attempting to delete menu elements to lock out alternative cafe service entries:
```json
{
  "id": "important-menu-drink"
}
```

### P11: Empty Chat Message Write
Saving empty chat elements violating message completeness guidelines:
```json
{
  "id": "msg-123",
  "senderId": "waiter-1",
  "senderName": "Jack",
  "senderRole": "waiter",
  "text": "",
  "timestamp": "2026-06-11T00:00:00Z"
}
```

### P12: Double Table Charge Modification (State Shortcutting)
A waiter altering a table status from "open" to "paid" without payment method tracking attributes:
```json
{
  "id": "table-4",
  "name": "Table 4",
  "items": [],
  "paymentMethod": null,
  "status": "paid",
  "totalAmount": 100
}
```

---

## 3. Test Validation Architecture

The structural rules will be tested via the following testing configuration checks to secure safe database read-write constraints:
- `request.auth != null` is evaluated first to save query processing costs.
- Static fields matching is verified next to enforce strict key counts (`data.keys().size() == N`).
- Relational role attributes (`getEmployee(uid).role`) are loaded sequentially.
