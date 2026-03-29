# Admin and Superadmin Roadmap

## Goal
Build role-based admin and superadmin capabilities on top of the existing guest/user booking system, with strict backend authorization and auditable sensitive actions.

## Scope Summary
- Admin manages exactly one restaurant.
- Superadmin manages all restaurants and all admins.
- Admin and superadmin can manage reservations for restaurant operations.
- Sensitive data access and sensitive actions must be logged.

## Phase 0 - Security Baseline (mandatory first)
- [ ] Add backend role middleware helpers:
  - `requireRole(...roles)`
  - `requireAnyStaff()` (`admin`, `superadmin`)
  - restaurant-scope check for admin users.
- [ ] Close currently open write endpoints with role checks.
- [ ] Ensure user-only endpoints reject admin/superadmin where needed.
- [ ] Remove client-controlled `userId` trust from reservation creation.

## Phase 1 - Client Route Protection and Navigation Split
- [ ] Add role-aware route guards:
  - `userOnly` guard
  - `staffOnly` guard
  - `superadminOnly` guard
  - optional `blockStaffFromGuestBooking` guard
- [ ] Update app routes:
  - user/guest pages remain for guests + `user`
  - add `/admin/*` and `/superadmin/*` trees
- [ ] Update navbar and home CTA by role.
- [ ] Redirect login by role (`/admin/dashboard`, `/superadmin/dashboard`, or `/`).

## Phase 2 - Admin Core Data Model and APIs
- [ ] Decide and implement source of truth for admin-restaurant assignment.
  - Option A: `User.managedRestaurantId`
  - Option B: `Restaurant.adminUserIds`
- [ ] Add admin read/write APIs for own restaurant:
  - restaurant profile settings
  - opening hours and booking policy
  - menu and dish CRUD
  - slot capacity management
- [ ] Add restaurant closure/lock model for date-range booking shutdown.

## Phase 3 - Admin Reservation Operations
- [ ] Build admin reservations list for own restaurant (default anonymized list).
- [ ] Build reservation detail endpoint that reveals contact data only on explicit open action.
- [ ] Build cancel/reject flow with mandatory reason and mail trigger hook.
- [ ] Add bulk date-range closure option for own restaurant:
  - block new reservations
  - optional cancellation of existing reservations in range.

## Phase 4 - Superadmin Features
- [ ] Superadmin restaurant management:
  - list/create/update/delete all restaurants
  - assign/remove admins.
- [ ] Superadmin admin management:
  - create admin with company email + temporary password
  - deactivate/delete admin.
- [ ] Superadmin user moderation:
  - lock/unlock users
  - delete users (policy-based).
- [ ] Global reservation views:
  - per restaurant
  - global chronological stream.

## Phase 5 - Audit and Compliance
- [ ] Add `AdminAuditLog` collection.
- [ ] Log events at minimum:
  - reservation contact view
  - reservation cancellation by staff
  - closure operations
  - admin creation/removal
  - user lock/unlock/delete
  - restaurant create/update/delete.
- [ ] Add superadmin logs UI with filtering by actor, action, restaurant, date range.

## Suggested New Frontend Pages

### Admin
- [ ] `/admin/dashboard`
- [ ] `/admin/restaurant/settings`
- [ ] `/admin/restaurant/menus`
- [ ] `/admin/restaurant/dishes`
- [ ] `/admin/restaurant/capacity`
- [ ] `/admin/reservations`
- [ ] `/admin/reservations/:id`
- [ ] `/admin/closures`

### Superadmin
- [ ] `/superadmin/dashboard`
- [ ] `/superadmin/restaurants`
- [ ] `/superadmin/restaurants/:id`
- [ ] `/superadmin/admins`
- [ ] `/superadmin/users`
- [ ] `/superadmin/reservations`
- [ ] `/superadmin/logs`

## Delivery Order Recommendation
1. Phase 0 and Phase 1
2. Phase 2 (minimal CRUD for own restaurant)
3. Phase 3 (reservation operations)
4. Phase 4 (superadmin controls)
5. Phase 5 (audit hardening and review)

## Definition of Done for First Milestone
- Staff cannot access guest/user booking flows.
- Guests/users cannot access admin/superadmin routes.
- Backend rejects unauthorized role usage even if frontend is bypassed.
- Admin can update own restaurant and manage own reservations.
- Superadmin can create and assign admins.
