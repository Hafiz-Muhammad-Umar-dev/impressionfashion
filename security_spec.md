# IMPRESSION Security Specification (Phase 0)

## 1. Data Invariants
1. **Owner & Identity Integrity**: Customer profiles (`/users/{userId}`), wishlists (`/users/{userId}/wishlist/{productId}`), and orders (`/orders/{orderId}`) require `request.auth != null && request.auth.token.email_verified == true` and enforce `userId == request.auth.uid` on create and read (unless `isAdmin()`).
2. **PII Isolation**: Customer names, emails, mobile numbers, street addresses, newsletter emails, and contact inquiries are strictly restricted to the resource owner or `isAdmin()`. Public order tracking (`/orderTracking/{trackingHash}`) stores zero PII, disables `list`, and requires exact hash lookup (`sha256(orderNumber|email)`).
3. **Admin RBAC Integrity**: Only verified admins (`request.auth.token.email_verified == true` and either bootstrapped admin email `unknown04x04@gmail.com` or existing doc in `/admins/{uid}`) may create/update/delete brands, publish/unpublish/edit products, update order dispatch/refund statuses, manage coupons, read customer lists, or edit site content.
4. **Temporal & Immutable Fields**: `createdAt` must equal `request.time` on creation and remain immutable on update; `updatedAt` must equal `request.time` on writes; `userId` and `orderNumber` are immutable once created.
5. **Terminal Order States**: Once an order reaches `Cancelled`, `Returned`, or `Refunded`, non-admin users cannot transition its status further.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Admin Email Spoof**: User with `email: "unknown04x04@gmail.com"` and `email_verified: false` attempts to create a brand or list `/orders`. -> Expected: `PERMISSION_DENIED`.
2. **Self-Assigned Admin Escalation**: Customer writes `/admins/{theirUid}` with `{ role: "admin" }`. -> Expected: `PERMISSION_DENIED`.
3. **Cross-User Order Read (IDOR)**: User A attempts `get(/orders/{userB_orderId})` or `list(/orders)` without `where('userId', '==', uid)`. -> Expected: `PERMISSION_DENIED`.
4. **Shadow Field Injection on Profile**: User A writes `/users/{uid}` with extra field `isAdmin: true` or `creditBalance: 9999`. -> Expected: `PERMISSION_DENIED`.
5. **Fake Order Status Shortcut**: User A creates `/orders/{id}` with `status: "Delivered"` instead of `"Order Placed"`. -> Expected: `PERMISSION_DENIED`.
6. **Negative Price / Discount Tampering**: Customer updates `/products/{id}` to `priceAed: 1`. -> Expected: `PERMISSION_DENIED`.
7. **ID Poisoning**: Attacker writes `/users/{1500_char_string}` or invalid regex characters `../admin`. -> Expected: `PERMISSION_DENIED`.
8. **Client-Spoofed Timestamp**: User creates order with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`. -> Expected: `PERMISSION_DENIED`.
9. **Unbounded Array Exhaustion**: User saves 500 items inside `orders.items` or `users.savedAddresses`. -> Expected: `PERMISSION_DENIED`.
10. **PII Blanket Scraping**: Signed-in User A executes `list` on `/users`, `/newsletterSubscribers`, `/contactMessages`, or `/orderTracking`. -> Expected: `PERMISSION_DENIED`.
11. **Terminal State Bypass**: User A attempts to update an order already marked `Cancelled` back to `Order Placed`. -> Expected: `PERMISSION_DENIED`.
12. **Atomic Tracking Desync**: User A creates `/orders/{id}` without creating matching `/orderTracking/{trackingHash}` or sets wrong `userId`. -> Expected: `PERMISSION_DENIED`.
