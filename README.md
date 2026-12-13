# EventHorizon — Event Ticket Booking System

A full-stack, Test-Driven (TDD) Event Ticket Booking System built with **Node.js, TypeScript, Express, persistent file-based SQLite (`node:sqlite`)**, and a modern dark-mode **React + Tailwind CSS** single-page application.

---

## Features & Business Rules

### Authentication & Role-Based Access Control
- **JWT Bearer Authentication** on all `/api/events` and `/api/bookings` endpoints (`401 Unauthorized` when missing or invalid).
- **Password Hashing** with `bcryptjs` and public registration restricted strictly to `USER` role (prevents privilege escalation).
- **Admin RBAC** (`403 Forbidden` for standard users) protecting event creation, editing, deletion, and seat expansion.

### Event Discovery & Management
- Every event carries a unique `id`, unique `eventCode` (enforced case-insensitively), `name`, `venue`, `category` (`concert`, `conference`, `sports`, `theatre`), ISO `dateTime`, `ticketPrice`, `seatsAvailable`, and `description`.
- **Upcoming Events Feed (`GET /api/events`)** returns upcoming events ordered chronologically.
- **Multi-Criteria Search (`GET /api/events/search`)** supports keyword (`q`), `name`, `venue`, `category`, date range (`startDate`/`endDate`), and price range (`minPrice`/`maxPrice`).
- **Admin Studio** allows creating, editing, deleting events, and expanding seat inventory (`POST /api/events/:id/add-seats`).

### Transactional Ticket Booking & Cancellation
- **Whole-Number Validation:** Ticket count must be an integer `>= 1` and `<= seatsAvailable`. Invalid requests leave `seatsAvailable` untouched.
- **No Past Event Bookings:** Events whose `dateTime` has already passed cannot be booked.
- **Atomic SQLite Transactions (`BEGIN IMMEDIATE`):** Prevents overselling under concurrent requests.
- **Price Snapshot:** Each booking records `totalPrice = ticketPrice * tickets` at booking time, preserving historical pricing even if an admin updates event ticket prices later.
- **Strict Cancellation Rules:** Only the user who created a booking can cancel it (even admins cannot cancel another user's booking), only before the event starts, and never twice. Cancelling marks the booking `cancelled` and restores its tickets to `seatsAvailable`.

---

## Screenshots

### 1. Authentication & Value Proposition Split-Screen
![Authentication Page](docs/screenshots/01-auth-page.png)

### 2. Upcoming Events Dashboard & Search Console
![Upcoming Events Dashboard](docs/screenshots/02-dashboard.png)

### 3. Interactive Ticket Reservation Modal
![Booking Modal](docs/screenshots/03-booking-modal.png)

### 4. My Bookings Digital Pass Wallet (Confirmed & Cancelled States)
![My Bookings Page](docs/screenshots/04-my-bookings.png)

### 5. Admin Studio (CRUD & Seat Inventory Management)
![Admin Studio](docs/screenshots/05-admin-studio.png)

### 6. Responsive Mobile Experience (`390×844`)
![Mobile Dashboard](docs/screenshots/06-mobile-dashboard.png)

---

## Architecture & SOLID Design

```text
today10pm/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment loader (env.ts)
│   │   ├── db/              # Persistent SQLite schema, transactions & startup seeding
│   │   ├── errors/          # Typed AppError hierarchy mapped to HTTP status codes
│   │   ├── middleware/      # JWT verification, Admin RBAC, global error handler
│   │   ├── repositories/    # Interface-driven SQLite data access (DIP/SRP)
│   │   ├── services/        # Pure domain & transactional business rules
│   │   ├── controllers/     # Thin HTTP request/response adapters
│   │   ├── routes/          # Express route definitions
│   │   ├── utils/           # Password hashing, JWT helpers, input validators
│   │   ├── app.ts           # Express app factory with injectable config/DB path
│   │   └── server.ts        # HTTP entrypoint + idempotent seed bootstrap
│   └── tests/               # Supertest + Vitest TDD integration & persistence tests
├── frontend/
│   └── src/
│       ├── api/             # Typed fetch wrapper with Bearer token injection
│       ├── components/      # Navbar, EventCard, EventArtwork, BookingModal, FilterBar, Admin modals
│       ├── context/         # AuthContext & ToastContext
│       ├── pages/           # AuthPage, DashboardPage, MyBookingsPage, AdminPage
│       └── tests/           # Vitest + React Testing Library component specs
├── docs/screenshots/        # Live UI verification captures
├── prompts/                 # Raw, unedited AI session history (.jsonl)
├── TEST_REPORT.md           # Full automated test & coverage report
└── README.md
```

---

## Local Setup & Running Instructions

### Prerequisites
- **Node.js `>= 22.5` (tested on `v24.11.1`)** — uses Node's built-in persistent `node:sqlite` (`DatabaseSync`) with zero native compilation required.
- **npm `>= 10`**

### 1. Install Dependencies
```bash
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure Environment (Optional)
The backend works out of the box with sensible defaults and automatically creates `./backend/data/events.db`. To customize, copy the example config:
```bash
cp backend/.env.example backend/.env
```
Default environment values:
- `PORT=4000`
- `DB_PATH=./data/events.db`
- `JWT_SECRET=event-horizon-dev-secret-key-2026`
- `CORS_ORIGIN=http://localhost:5173`

### 3. Run the Backend API (Terminal 1)
```bash
npm run dev:backend
```
Starts the Express API on `http://localhost:4000`, initializes the SQLite database file on disk, and seeds initial accounts and 8 upcoming sample events.

### 4. Run the Frontend SPA (Terminal 2)
```bash
npm run dev:frontend
```
Starts the Vite dev server on `http://localhost:5173` (with `/api` proxied to `http://localhost:4000`).

### 5. Demo Accounts (Pre-seeded on First Launch)
| Role | Email | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Member** | `user@eventhorizon.dev` | `User@123` | Browse/search upcoming events, book tickets, cancel own bookings |
| **Admin** | `admin@eventhorizon.dev` | `Admin@123` | All Member capabilities + Admin Studio (create/edit/delete events, add seats) |

*(One-click **Demo Member** and **Demo Admin** buttons are also available on the Sign-In screen.)*

---

## REST API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new `USER` account and receive JWT |
| `POST` | `/api/auth/login` | Public | Authenticate credentials and receive JWT |
| `GET` | `/api/auth/me` | Protected | Fetch currently authenticated user profile |
| `GET` | `/api/events` | Protected | List all upcoming events ordered chronologically |
| `GET` | `/api/events/search` | Protected | Search by `q`, `name`, `venue`, `category`, `startDate`/`endDate`, `minPrice`/`maxPrice` |
| `GET` | `/api/events/:id` | Protected | Retrieve single event details |
| `POST` | `/api/events` | Admin | Create a new event (enforces unique `eventCode`) |
| `PUT` | `/api/events/:id` | Admin | Update event details (enforces unique `eventCode`) |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/book` | Protected | Book `{ "tickets": N }` seats atomically |
| `POST` | `/api/events/:id/add-seats` | Admin | Add `{ "seats": N }` available seats to an event |
| `GET` | `/api/bookings/me` | Protected | List logged-in user's bookings with event metadata |
| `POST` | `/api/bookings/:id/cancel` | Protected | Cancel own upcoming booking and restore seats |

---

## Running Tests & Coverage

Run all backend and frontend tests from the repository root:
```bash
npm test
```

Run backend tests with v8 code coverage:
```bash
npm run test:backend:coverage
```

See [TEST_REPORT.md](TEST_REPORT.md) for the complete test matrix (`36/36` passing, `92.65%` backend statement coverage) and live browser E2E verification details.

---

## My AI Usage

### AI Tools Used
- **Google Antigravity (Gemini):** Used directly inside my local workspace for test-driven development, architectural design, backend/frontend implementation, UI debugging, and documentation.

### How I Used AI in This Project
1. **TDD & Test Case Design:** Starting from the assessment specification, I used Antigravity to write failing Vitest + Supertest integration specs first (`RED` commits) for Authentication, Events CRUD/Search, Transactional Bookings, and Cancellation edge cases—covering subtle cases like case-insensitive `eventCode` collisions, fractional ticket counts, price snapshot immutability, and admin inability to cancel another user's booking.
2. **Backend Architecture & SOLID Refactoring:** Used AI assistance to scaffold the repository/service/controller/middleware layers around Node 24's persistent file-backed `node:sqlite` (`DatabaseSync`) with `BEGIN IMMEDIATE` transactions, then reviewed and refactored repeated controller auth checks into a shared `getAuthenticatedUser` helper.
3. **Frontend UI & Visual Verification:** Collaborated with Antigravity to build the React + Tailwind dark-mode ticketing interface (`EventHorizon`), custom SVG category artwork, perforated digital ticket stubs, and Admin Studio. When headless Playwright screenshots revealed stacked toast alerts overlapping action buttons and multi-line mobile header wrapping, we iterated directly on `ToastContext`, `Navbar`, and `DashboardPage` spacing and re-verified the screenshots.
4. **Commit Discipline & Documentation:** Maintained AI co-authorship trailers (`Co-authored-by: Gemini (Antigravity) <AI@users.noreply.github.com>`) on AI-assisted commits and preserved the raw session transcript unedited in `prompts/`.

### Reflection on Impact
Using an AI coding partner under strict Red-Green-Refactor discipline dramatically accelerated boilerplate creation while keeping correctness anchored to failing tests first. The biggest productivity multiplier was pairing automated API tests with real headless browser visual inspection—catching layout and toast-overlap defects that pure unit tests cannot see, while leaving full architectural control and verification in my hands.
