# Database Plan (Simplified Capacity Model)

## Goal
Use a simple capacity-based reservation system where admins define how many guests can be accepted per time slot, aligned with the original assignment.

## Core Collections

### `restaurants`
- Basic info, services, opening hours.
- Contains booking policy and optional default slot capacity.

Example fields:
- `name`, `location`, `timezone`
- `services` (e.g. outdoor seating, special diets)
- `openingHoursWeekly[]`
- `defaultCapacityPerSlot`
- `bookingPolicy.guestPrepaymentRequired`
- `bookingPolicy.registeredPrepaymentRequired`
- `bookingPolicy.slotMinutes`

### `capacity_slots`
- One document per restaurant and hour slot.
- Stores planned and already reserved guest counts.

Example fields:
- `restaurantId`
- `slotStart`, `slotEnd`
- `maxGuests`
- `reservedGuests`
- `isOpen`

Indexes:
- Unique `{ restaurantId, slotStart }`

### `reservations`
- Reservation records for registered users and guests.
- Includes reservation preferences.

Example fields:
- `restaurantId`
- `userId` (nullable)
- `guestContact.email` (for non-registered guest flows)
- `partySize`
- `startAt`, `endAt`
- `slotStarts[]`
- `status`, `paymentRequired`, `paymentStatus`
- `preferences.seatingArea`
- `preferences.specialOccasion`
- `preferences.notes`

### `restaurant_menus`
- Menu documents with embedded items for Mongo-friendly reads.

Example fields:
- `restaurantId`
- `name`, `isActive`
- `items[]` with `name`, `price`, `ingredientIds[]`

Read-model note:
- A frontend `dishes` oldala nem kozvetlenul a menuket rendereli, hanem aggregalt API valaszt hasznal.
- Az aggregalt etel DTO ar-mezoje: `fixedPrice`.
- A `fixedPrice` celja: API szinten is egyertelmu, hogy nem intervallumot jelenitunk meg.

### `dietary_flags`
- Master list for allergy/sensitivity options users can select.

### `ingredients`
- Ingredient dictionary and attached dietary flags.

### `users`
- Registered users, roles, profile preferences, allergy and sensitivity selections.

## Reservation Workflow
1. Admin creates or updates slot capacities in bulk for a time range.
2. User selects a start/end interval and party size.
3. Frontend availability endpoint only exposes policy-compatible slot options.
4. Backend validates full-hour boundaries, booking window (max +1 month), opening hours, and slot-policy alignment.
5. Backend increments `reservedGuests` on each slot only when capacity allows.
6. Reservation is created with preferences and payment policy state.
7. If a partial write fails, already-incremented slots are rolled back.
8. On cancellation, reserved counts are decremented for affected slots.

## Current read endpoints (implemented)
- `GET /api/restaurants` (paginalhato, progressziv listahoz)
- `GET /api/dishes` (aggregalt etel lista, `fixedPrice` mezovel)
- `GET /api/restaurants/:restaurantId/menu-items` (paginalhato menu item lista)
- `GET /api/restaurants/:restaurantId/booking-availability` (nyitvatartas + kapacitas + policy szerinti idosavok)

## Booking write endpoints (implemented)
- `POST /api/reservations`
	- slug- vagy id-alapu etterem feloldas (slug preferalt user-facing flow)
	- kotelezo szerver oldali validaciok:
		- date/time parse + teljes oras hatarok
		- booking window: most .. +1 honap
		- nyitvatartasi idon beluli intervallum
		- slot-policy illeszkedes (`slotMinutes`)
		- vendeg email formatum
		- preference normalizalas (`seatingArea`, `specialOccasion`, `notes`)
	- slotonkenti kapacitasfoglalas + rollback biztonsag
- `POST /api/reservations/:reservationId/cancel`
	- visszaadja az erintett slotok kapacitasat (`reservedGuests` csokkentes)

## Why this model
- Matches assignment language: "accepted guests per time slot".
- Easier UI integration for timeline views.
- Lower complexity than table-level allocation.
- Enough for a course project while still race-safe enough for basic usage.
