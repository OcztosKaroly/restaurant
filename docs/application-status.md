# Application Status (Current)

## 1. What the app can do now
- Home page with entry points to auth and restaurant browsing.
- Restaurant list page with:
  - progressive loading from backend,
  - client-side filtering (name/service/open state),
  - navigation to restaurant detail.
- Restaurant detail page with:
  - real restaurant data from DB,
  - paginated menu-items loading from DB,
  - ingredient and dietary-flag display.
- Dishes page with:
  - aggregated dish list across all active restaurant menus,
  - filtering by dish text, ingredient, restaurant, allergy/sensitivity flags, prep-time,
  - expandable linked restaurant chips,
  - progressive loading.
- Booking page with:
  - direct navbar entry (`/booking`) as primary access path,
  - optional restaurant preselection via query param (`/booking?restaurant=<slug>`),
  - time-first selection UX with later restaurant/date compatibility validation,
  - progressive restaurant loading (non-blocking) to keep page responsive,
  - opening-hours and 1-month-ahead rules enforced through availability + reservation API,
  - full server-side reservation validation (email, seating preference, time-window, slot-alignment, capacity),
  - capacity rollback safety on partial reservation failures,
  - localized (HU) user-facing error messaging for common backend/validation failures,
  - cancel action that navigates back to previous page when possible.
- Basic reservation-capacity backend APIs (slot upsert/list and reservation create flow).

## 2. Implemented but still not fully backed by complete business logic
- Login/Register pages:
  - UI and validation are present,
  - full authentication/session/role flow is not finalized end-to-end.
- Booking page:
  - UI + form model exists,
  - full production-grade policy/payment/notification flow is not finalized.
- Home popular-restaurants block:
  - structure exists,
  - currently placeholder-oriented.

## 3. Why the completed pages were implemented this way
### Dishes page
- Goal:
  - provide one unified discovery surface for menu items regardless of restaurant.
- Key implementation reason:
  - dish aggregation avoids forcing users to open each restaurant one-by-one.
  - progressive loading keeps first paint fast while still allowing large datasets.
  - `fixedPrice` in API keeps price semantics explicit and predictable.

### Restaurants listing page
- Goal:
  - provide a fast entry point for browsing and narrowing down restaurants.
- Key implementation reason:
  - progressive loading avoids blocking on full dataset fetch.
  - local filtering keeps interaction immediate after initial chunks arrive.
  - sticky (desktop) filters reduce scroll friction, while mobile uses non-sticky behavior for readability.

## 4. Notable architecture notes
- Backend uses read-model endpoints tailored to UI pages (`/api/restaurants`, `/api/dishes`, `/api/restaurants/:restaurantId/menu-items`).
- Menu data remains normalized enough for backend processing (`ingredients`, `dietary_flags`) while frontend consumes enriched DTOs.
- Public restaurant navigation is slug-based on UI routes, while booking preselection is transferred via query param (not path segment).
- Restaurant lookup on backend is backward-compatible (slug-first, legacy ID accepted where needed) to avoid regressions.
- Empty-database startup path has an on-demand seed fallback, so listing/booking pages recover from fully empty core collections.
- Current documentation language can stay HU, but code-level comments/conventions are expected in English.
