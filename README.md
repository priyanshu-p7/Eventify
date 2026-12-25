# Eventify — Full Project Walkthrough

**Eventify** is a full-stack event discovery and ticket booking platform for local and college events. It supports two user roles: **attendee** (browse/book events, QR tickets) and **organizer** (create/manage events, analytics, QR scanning).

---

## Architecture Overview

```mermaid
graph LR
  subgraph Frontend ["Frontend (React + Vite)"]
    A[React 19 SPA] --> B[React Router 7]
    A --> C[Tailwind CSS 4]
    A --> D[Axios API Client]
    A --> E[Leaflet Maps]
    A --> F[html5-qrcode Scanner]
  end
  
  subgraph Backend ["Backend (Express + MongoDB)"]
    G[Express Server] --> H[Mongoose ODM]
    G --> I[JWT Auth]
    G --> J[Multer + ImageKit]
    G --> K[Nodemailer]
    G --> L[QRCode Generator]
  end
  
  D -->|REST API| G
  H --> M[(MongoDB Atlas)]
  J --> N[ImageKit CDN]
  K --> O[Gmail SMTP]
```

---

## Project Structure

```
eventify/
├── backend/
│   ├── config/
│   │   ├── db.js              # MongoDB connection with retry logic
│   │   └── imagekit.js        # ImageKit SDK initialization
│   ├── controllers/
│   │   ├── authController.js      # Register, login, getMe, forgot/reset password
│   │   ├── eventController.js     # CRUD events, multer upload, ImageKit
│   │   ├── bookingController.js   # Book ticket, get my bookings, email
│   │   ├── qrController.js       # QR code verification at venue
│   │   └── analyticsController.js # Per-event attendee analytics
│   ├── middleware/
│   │   ├── authMiddleware.js  # JWT token verification (protect)
│   │   └── roleMiddleware.js  # Role-based authorization (authorize)
│   ├── models/
│   │   ├── User.js            # User schema (attendee/organizer)
│   │   ├── Event.js           # Event schema
│   │   └── Booking.js         # Booking schema (with QR data)
│   ├── routes/
│   │   ├── authRoutes.js      # /api/auth/*
│   │   ├── eventRoutes.js     # /api/events/*
│   │   ├── bookingRoutes.js   # /api/bookings/*
│   │   └── qrRoutes.js        # /api/qr/*
│   ├── utils/
│   │   ├── generateQR.js      # QR code generation utility
│   │   └── sendEmail.js       # Nodemailer + premium HTML email templates
│   ├── server.js              # Express app entry point
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx            # Root with routes, AuthProvider, layout
│   │   ├── main.jsx           # React entry point
│   │   ├── index.css          # Global CSS (design tokens, animations, components)
│   │   ├── context/
│   │   │   └── AuthContext.jsx    # Auth state (user, token, login/register/logout)
│   │   ├── services/
│   │   │   └── api.js         # Axios instance with JWT interceptor
│   │   ├── components/
│   │   │   ├── Navbar.jsx         # Premium glassmorphic navbar (desktop + mobile)
│   │   │   ├── Footer.jsx         # Branded footer with large typography
│   │   │   ├── EventCard.jsx      # Event card with poster, badges, progress bar
│   │   │   ├── PrivateRoute.jsx   # Route guard (role-based)
│   │   │   ├── QRScanner.jsx      # html5-qrcode camera scanner
│   │   │   ├── LocationPicker.jsx # Leaflet map with click/geolocate
│   │   │   ├── CustomDatePicker.jsx   # Custom calendar popover
│   │   │   ├── CustomTimePicker.jsx   # Custom time selector (scroll wheels)
│   │   │   ├── CustomSelect.jsx       # Animated dropdown select
│   │   │   ├── PasswordInput.jsx      # Toggle show/hide password
│   │   │   └── ScrollToTop.jsx        # Scroll restore on navigation
│   │   └── pages/
│   │       ├── Home.jsx               # Landing page (hero, bento features, CTA)
│   │       ├── Login.jsx              # Login form
│   │       ├── Register.jsx           # Registration (attendee/organizer)
│   │       ├── ForgotPassword.jsx     # 2-step forgot/reset password
│   │       ├── ExploreEvents.jsx      # Event grid + sidebar filters
│   │       ├── EventDetails.jsx       # Full event page + booking sidebar
│   │       ├── MyTickets.jsx          # Ticket wallet with QR passes
│   │       ├── CreateEvent.jsx        # Event creation form
│   │       ├── EditEvent.jsx          # Event editing form
│   │       ├── OrganizerDashboard.jsx # Organizer overview + event management
│   │       ├── ScanTicket.jsx         # QR scanner + manual verify
│   │       └── EventAnalytics.jsx     # Per-event attendee table + KPIs
│   ├── index.html
│   ├── vite.config.js         # Vite + React + Tailwind plugins, API proxy
│   ├── tailwind.config.js     # Custom colors, fonts, animations
│   ├── vercel.json            # SPA routing for Vercel deployment
│   └── package.json
│
├── README.md                  # Comprehensive documentation
├── .gitignore
└── .gitattributes
```

---

## Backend Deep Dive

### Models

| Model | Key Fields | Notes |
|-------|-----------|-------|
| **User** | name, email, password (bcrypt), role (attendee/organizer), college, city, organizerType, organization, bio, resetPasswordToken/Expire | Pre-save hook hashes passwords; `matchPassword()` method |
| **Event** | title, description, category, location, lat/lng, date, time, organizerId, eventType (open/collegeOnly), allowedCollege, totalSeats, availableSeats, poster, status | `availableSeats` decremented atomically on booking |
| **Booking** | userId, eventId, ticketCount (always 1), qrCodeData, qrCodeImage, status (confirmed/checked-in) | QR image stored as ImageKit URL (fallback: base64) |

### API Endpoints

| Route | Method | Auth | Description |
|-------|--------|------|-------------|
| `/api/auth/register` | POST | — | Register with validation |
| `/api/auth/login` | POST | — | Login, returns JWT |
| `/api/auth/me` | GET | ✅ | Get current user profile |
| `/api/auth/forgot-password` | POST | — | Send 6-digit reset code via email |
| `/api/auth/reset-password` | POST | — | Verify code + set new password |
| `/api/events` | GET | — | List events with filters (city, category, date, type, timeStatus, search) |
| `/api/events/:id` | GET | — | Get single event |
| `/api/events/create` | POST | ✅ Organizer | Create event (multipart/form-data for poster) |
| `/api/events/:id` | PUT | ✅ Organizer (owner) | Update event |
| `/api/events/:id` | DELETE | ✅ Organizer (owner) | Delete event |
| `/api/events/:id/analytics` | GET | ✅ Organizer (owner) | Get attendee list + stats |
| `/api/bookings/book` | POST | ✅ Attendee | Book 1 ticket (atomic seat deduction) |
| `/api/bookings/my` | GET | ✅ | Get user's bookings |
| `/api/qr/verify` | POST | ✅ Organizer | Verify QR → mark checked-in |

### Key Backend Patterns

- **Non-blocking DB**: Server starts first, MongoDB connects in background with 5 retries
- **Atomic booking**: Uses `findOneAndUpdate` with `$gte` check to prevent overselling
- **Image upload**: Multer (memory storage) → ImageKit CDN
- **Email with timeout**: Booking email is raced against a 7s timeout to avoid blocking response
- **Password reset**: SHA-256 hashed 6-digit code, 15-minute expiry

---

## Frontend Deep Dive

### Routing

| Path | Component | Access |
|------|-----------|--------|
| `/` | Home | Public |
| `/login` | Login | Public |
| `/register` | Register | Public |
| `/explore` | ExploreEvents | Public |
| `/events/:id` | EventDetails | Public |
| `/forgot-password` | ForgotPassword | Public |
| `/my-tickets` | MyTickets | Attendee only |
| `/dashboard` | OrganizerDashboard | Organizer only |
| `/create-event` | CreateEvent | Organizer only |
| `/edit-event/:id` | EditEvent | Organizer only |
| `/analytics/:id` | EventAnalytics | Organizer only |
| `/scan` | ScanTicket | Organizer only |

### Design System

- **Font**: Inter (body), Space Grotesk (display)
- **Colors**: Blue primary (`#0052cc`), accent cyan (`#00d9ff`), accent purple (`#7c3aed`)
- **Light theme** with glassmorphic navbar, soft shadows, rounded cards (`24px`)
- **Animations**: fadeIn, slideUp, slideDown, pulse-glow, float (CSS + Tailwind config)
- **Custom components**: DatePicker, TimePicker, Select (no external UI libraries)

### Key Frontend Patterns

- **AuthContext**: Global auth state with JWT decode, auto-refresh on mount, token expiry check
- **API interceptor**: Auto-attaches `Bearer` token to all requests
- **PrivateRoute**: Role-based route guard with loading spinner
- **Ticket download**: Uses `dom-to-image` to capture the ticket DOM element as PNG
- **Explore filters**: Sidebar with search, city, category, type, date; tabs for upcoming/past
- **EventCard**: Floating date pill, poster overlay, capacity progress bar, organizer avatar

---

## External Services

| Service | Purpose | Config |
|---------|---------|--------|
| **MongoDB Atlas** | Database | `MONGO_URI` |
| **ImageKit** | Poster + QR image CDN hosting | `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT` |
| **Gmail SMTP** | Ticket confirmation + password reset emails | `EMAIL`, `EMAIL_PASSWORD` (App Password) |
| **Vercel** | Frontend deployment | `vercel.json` for SPA rewrites |
| **Render** | Backend deployment | Set `VITE_API_BASE_URL` in Vercel to the deployed API URL, ending in `/api` |

---

## Business Rules

1. One ticket per user per event (enforced server-side)
2. College-only events inherit organizer's college → only matching attendees can book
3. Seat deduction is atomic (FCFS via `$inc` + `$gte` guard)
4. QR verification transitions booking `confirmed` → `checked-in` (one-time use)
5. Only event owners can edit, delete, or view analytics
6. All events are **free** (no payment integration)
7. Event dates must be in the future (validated on create/update)
8. Expired events show visual indicators and block booking

---

## File Sizes Summary

| Layer | Files | Total Size |
|-------|-------|------------|
| Backend controllers | 5 | ~24 KB |
| Backend models | 3 | ~3.8 KB |
| Backend routes + middleware | 6 | ~3.3 KB |
| Backend utils | 2 | ~7 KB |
| Frontend pages | 12 (+1 backup) | ~136 KB |
| Frontend components | 11 | ~58 KB |
| Frontend services/context | 2 | ~3.2 KB |
| **Total source code** | **~42 files** | **~240 KB** |
