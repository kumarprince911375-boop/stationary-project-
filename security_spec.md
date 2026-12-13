# Security Specification & Threat Invariants

## 1. Data Invariants
1. **Admin Authority**: Only verified admins (bootstrapped shop owner email with `email_verified == true` or verified `/admins/{uid}` entry) may create/edit/delete categories, products, coupons, or advance order fulfillment states.
2. **No Self-Assigned Roles**: `/users/{userId}` documents contain zero `role` or `isAdmin` fields; role checks strictly evaluate server-trusted token email verification and `/admins/{uid}`.
3. **PII Isolation**: Customer PII (`email`, `phone`, `defaultAddress`, `city`, `postalCode`) inside `/users/{userId}` and `/orders/{orderId}` is strictly readable only by the owning user (`uid == request.auth.uid`) or an admin.
4. **Order Integrity**: Customers may only create orders with `userId == request.auth.uid`, `orderStatus == 'Placed'`, bounded line-item list (`1..50`), and server-assigned `request.time` timestamps. Customers may only cancel an order while `orderStatus == 'Placed'`.
5. **Inventory Protection**: Customers cannot modify product prices, SKUs, or descriptions; during checkout, non-admin updates to `/products/{productId}` may strictly decrement `stock` (`incoming().stock < existing().stock && incoming().stock >= 0`) with `affectedKeys().hasOnly(['stock', 'updatedAt'])`.
6. **Review Referential Integrity**: Reviews require an existing parent `/products/{productId}` document (`exists(...)`), verified email, and bounded rating `1..5`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Shadow Field Injection on User Create**: `{ "uid": "u1", "displayName": "A", "email": "a@b.com", "wishlist": [], "isAdmin": true, "createdAt": "<server>", "updatedAt": "<server>" }` -> **DENIED** (`hasOnly` rejects `isAdmin`).
2. **Email Spoofing Admin Bypass**: Token with `email: "princejee21102008@gmail.com"` and `email_verified: false` writing to `/products/p1` -> **DENIED**.
3. **Cross-User Order Snooping (`get`)**: User B reading `/orders/orderA` where `userId == "userA"` -> **DENIED**.
4. **Blanket Order List Scraping (`list`)**: User B querying `/orders` without `where('userId', '==', 'userB')` -> **DENIED**.
5. **Cross-User Profile PII Read**: User B reading `/users/userA` -> **DENIED**.
6. **Order Status Shortcutting**: Customer updating `/orders/orderA` from `Placed` to `Delivered` -> **DENIED**.
7. **Terminal State Tampering**: Customer updating `/orders/orderA` from `Delivered` to `Cancelled` -> **DENIED**.
8. **Product Price Tampering**: Customer updating `/products/p1` `price` to `1` -> **DENIED**.
9. **Stock Inflation**: Customer updating `/products/p1` `stock` from `10` to `999` -> **DENIED**.
10. **Oversized ID Poisoning**: Creating `/orders/<200-char-id>` or `/orders/invalid$id` -> **DENIED** (`isValidId`).
11. **Client Timestamp Forgery**: Creating `/orders/ord1` with backdated `createdAt` (`!= request.time`) -> **DENIED**.
12. **Orphan Review Injection**: Creating `/reviews/rev1` referencing non-existent `productId: "missing-prod"` -> **DENIED** (`exists` check fails).
