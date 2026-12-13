# Test Execution & Coverage Report

**Project:** EventHorizon — Event Ticket Booking System  
**Date:** December 13, 2026  
**Overall Status:** **PASSED (36 / 36 automated tests + live Playwright E2E verification)**

---

## 1. Summary

| Suite | Runner | Test Files | Passed | Failed | Duration |
| :--- | :--- | :---: | :---: | :---: | :---: |
| Backend API & Business Rules | Vitest 3 (`node` + Supertest + file-backed SQLite) | 4 | 31 | 0 | 10.06s |
| Frontend Components & Flows | Vitest 3 (`jsdom` + React Testing Library) | 1 | 5 | 0 | 10.20s |
| TypeScript & Production Build | `tsc` + `vite build` | — | Clean | 0 | 6.16s |
| **Total** | | **5** | **36** | **0** | — |

---

## 2. Backend Coverage Report (`vitest run --coverage` / v8)

```text
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   92.65 |    80.48 |   98.95 |   92.65 |                   
 src               |      98 |    66.66 |     100 |      98 |                   
  app.ts           |      98 |    66.66 |     100 |      98 | 54                
 src/config        |     100 |      100 |     100 |     100 |                   
  env.ts           |     100 |      100 |     100 |     100 |                   
 src/controllers   |    92.2 |       75 |     100 |    92.2 |                   
  ...Controller.ts |    93.1 |    72.72 |     100 |    93.1 | 35-36             
  ...Controller.ts |   95.91 |       90 |     100 |   95.91 | 43-44             
  ...Controller.ts |   89.47 |    71.42 |     100 |   89.47 | ...41,49-50,58-59 
 src/db            |     100 |    92.85 |     100 |     100 |                   
  database.ts      |     100 |      100 |     100 |     100 |                   
  seed.ts          |     100 |     87.5 |     100 |     100 | 49                
 src/errors        |     100 |      100 |     100 |     100 |                   
  AppError.ts      |     100 |      100 |     100 |     100 |                   
 src/middleware    |   81.08 |       60 |     100 |   81.08 |                   
  ...Middleware.ts |   82.22 |    78.57 |     100 |   82.22 | 34-36,58-59,68-70 
  errorHandler.ts  |   79.31 |    16.66 |     100 |   79.31 | 22-27             
 src/repositories  |   94.73 |    84.61 |   95.83 |   94.73 |                   
  ...Repository.ts |    97.1 |    83.33 |     100 |    97.1 | 98-99             
  ...Repository.ts |   92.41 |    83.87 |    90.9 |   92.41 | ...,84-87,171-172 
  ...Repository.ts |     100 |    88.88 |     100 |     100 | 36                
 src/routes        |     100 |      100 |     100 |     100 |                   
  authRoutes.ts    |     100 |      100 |     100 |     100 |                   
  bookingRoutes.ts |     100 |      100 |     100 |     100 |                   
  eventRoutes.ts   |     100 |      100 |     100 |     100 |                   
 src/services      |   86.43 |    78.57 |     100 |   86.43 |                   
  AuthService.ts   |   97.33 |     92.3 |     100 |   97.33 | 70-71             
  ...ingService.ts |   84.31 |    72.41 |     100 |   84.31 | ...33-134,142-143 
  EventService.ts  |   82.14 |    78.57 |     100 |   82.14 | ...64-165,182-183 
 src/utils         |   94.87 |     90.9 |     100 |   94.87 |                   
  security.ts      |   93.54 |    77.77 |     100 |   93.54 | 36-37             
  validation.ts    |   95.74 |    95.83 |     100 |   95.74 | 52-53             
-------------------|---------|----------|---------|---------|-------------------
```

---

## 3. Executed Test Suites Breakdown

### Backend: `tests/auth.test.ts` (9 / 9 passed)
- Registers new user with bcrypt password hash and issues JWT without leaking `passwordHash`
- Rejects duplicate email registration regardless of casing (`409`)
- Validates email format, non-empty name, and minimum password length (`400`)
- Prevents role escalation during public registration (`role: "ADMIN"` forced to `"USER"`)
- Authenticates valid credentials case-insensitively (`200`)
- Rejects wrong password or unknown email (`401`)
- Rejects missing credentials (`400`)
- Returns current user profile on `GET /api/auth/me`
- Rejects missing or tampered JWT tokens (`401`)

### Backend: `tests/events.test.ts` (9 / 9 passed)
- Rejects unauthenticated access to `GET /api/events` and `GET /api/events/search` (`401`)
- Enforces Admin RBAC on `POST`, `PUT`, and `DELETE` event routes (`403`)
- Allows Admin to create events with all required fields (`201`)
- Rejects duplicate `eventCode` case-insensitively (`409`)
- Allows updating an event keeping its own `eventCode` while rejecting collisions with another event (`409`)
- Deletes events and returns `404` on unknown IDs
- Rejects negative `ticketPrice` or fractional/negative `seatsAvailable` (`400`)
- Lists only upcoming events ordered chronologically on `GET /api/events`
- Filters events by `name`, `venue`, `category`, `date range`, and `price range` via `GET /api/events/search`

### Backend: `tests/bookings.test.ts` (11 / 11 passed)
- Books tickets transactionally, snapshots `totalPrice`, stores `confirmed` booking, and decrements `seatsAvailable`
- Preserves historical booking `totalPrice` even if Admin subsequently alters `ticketPrice`
- Rejects invalid ticket counts (`0`, negative, decimal, string, missing) without changing seats (`400`)
- Rejects booking more tickets than `seatsAvailable` without changing seats (`409`)
- Rejects booking past events (`400`)
- Allows Admin to add seats (`POST /api/events/:id/add-seats`) and blocks non-admins (`403`)
- Rejects invalid seat additions (`400`)
- Lists only logged-in user's bookings with event metadata (`GET /api/bookings/me`)
- Cancels own upcoming booking, returns tickets to `seatsAvailable`, and prevents double cancellation (`409`)
- Forbids cancelling another user's booking — even by an Admin (`403`)
- Rejects cancellation after event start time (`400`)

### Backend: `tests/persistence.test.ts` (2 / 2 passed)
- Explicitly rejects `:memory:` database configuration
- Persists users, seeded events, and ticket bookings across full database close and reopen cycles on disk

### Frontend: `src/tests/components.test.tsx` (5 / 5 passed)
- `EventCard`: enables Book button on available upcoming events and invokes handler
- `EventCard`: disables Book button on sold-out (`0` seats) and already-started events
- `BookingModal`: dynamically updates total price as quantity increments and submits selected ticket count
- `FilterBar`: triggers category filter changes and filter reset callback
- `MyBookingsPage`: displays bookings and completes two-step cancellation flow

### Live Browser E2E Verification (Headless Chrome via Playwright)
- Verified `http://localhost:5173` against live Express + SQLite backend (`http://localhost:4000`)
- Confirmed `0` console errors, `0` uncaught page errors, and `0` unexpected HTTP `4xx/5xx` responses across Auth, Dashboard, Filter, Booking Modal, My Bookings, Cancellation, Admin Studio, `+ Seats`, and responsive mobile (`390x844`) views.
