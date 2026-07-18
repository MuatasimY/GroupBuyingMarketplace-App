---
name: Group Buying & Dead-Hour Marketplace Architecture
description: Technical requirements, user flows, and architecture for the hyper-local group buying app.
---

# Technical Requirements & Features Document

## 1. Product Overview
A hyper-local "Group Buying & Dead-Hour Marketplace" targeting university students. Local businesses list "dead hours" at steep discounts. To unlock these discounts, students must use a forced-invite mechanic (e.g., inviting 3 friends) to join the "Group Buy" before a countdown expires.

## 2. Core User Flows

### Customer (Student User)
1. **Discovery**: Opens the app, sees a feed/map of active "Dead-Hour" deals nearby with visual countdowns and "spots remaining" indicators.
2. **Deal Initiation/Joining**:
   - Tap a deal to view details.
   - If starting a group buy, they pre-authorize payment and generate an invite link.
   - If joining an existing group buy via link, they pre-authorize payment and fill a slot.
3. **The Countdown**: A visual timer ticks down. The UI updates in real-time as friends join.
4. **Resolution**: 
   - **Success**: Minimum participants met before the timer expires. Payments are captured, and QR codes/tickets are generated.
   - **Failure**: Timer expires before the minimum is met. Pre-authorizations are canceled (no charge).

### Provider (Business User)
1. **Dashboard**: Logs into `app/(provider)/dashboard.tsx` to view active slots and today's schedule.
2. **Service Management**: Creates base services (e.g., "Haircut", "Padel Court 1hr") via `app/(provider)/services.tsx`.
3. **Dead-Hour Slot Creation**:
   - Selects a service.
   - Sets the date, start time, and end time for the dead hour.
   - Sets the group discount price, the minimum group size (e.g., 4 participants), and the timer duration.
4. **Fulfillment**: Scans customer QR codes or verifies names when the group arrives.

## 2.5 Auth Architecture (Customer-First)

The app is designed as a **customer-facing** product. Provider functionality is intentionally hidden from the default UI.

### Auth Flow
- **`app/(auth)/auth.tsx`**: The default auth screen. Shows Sign In + Sign Up. Sign-up always creates a **customer** account. A subtle "Are you a service provider?" link at the bottom navigates to provider-auth.
- **`app/(auth)/provider-auth.tsx`**: Accessed only via the subtle link. Sign-up always creates a **provider** account.
- **Sign-in is role-agnostic**: Both auth screens use `signInWithPassword`. The root `_layout.tsx` fetches the user's role from the `profiles` table and redirects accordingly — a provider signing in on the customer page still lands on the provider dashboard.
- **`store/authStore.ts`**: Zustand store holding `session`, `user`, `profile`. The `signOut()` action calls `supabase.auth.signOut()` to clear the persisted session before resetting local state.
- **Root `_layout.tsx` redirect**: Watches `session`, `profile`, and `segments`. No session → auth. Provider role → provider dashboard. Customer role → customer home.

## 3. Supabase Database Schema (Proposed)

We will build upon the existing `profiles`, `services`, and `booking_slots` tables.

### Modified Existing Tables
- **`booking_slots`**:
  - Need to add Group Buy configurations.
  - `min_participants` (INTEGER): Minimum users required to trigger the deal.
  - `expires_at` (TIMESTAMPTZ): When the deal expires if the group isn't filled.

### New Proposed Tables
- **`group_deals`** (If keeping group logic separate from the time slot itself):
  *Alternatively, we can just expand `booking_slots`, but a separate table allows a slot to be converted into a group deal specifically.*
  - `id` (UUID, PK)
  - `slot_id` (UUID, FK -> booking_slots)
  - `min_participants` (INTEGER)
  - `status` (ENUM: 'forming', 'succeeded', 'failed')
  - `expires_at` (TIMESTAMPTZ)
  - `created_at` (TIMESTAMPTZ)

- **`deal_participants`**:
  - `id` (UUID, PK)
  - `deal_id` (UUID, FK -> group_deals)
  - `customer_id` (UUID, FK -> profiles)
  - `payment_intent_id` (TEXT) - Stripe/Payment provider reference for the pre-authorization.
  - `joined_at` (TIMESTAMPTZ)

## 4. State Management Strategy

### TanStack Query (React Query)
Owns all **Server State**—anything that lives in Supabase.
- **Fetching active deals**: `useQuery` with auto-refetching or combined with Supabase subscriptions.
- **Fetching provider schedules & services**: Caching business data.
- **Mutations**: Creating slots, joining a deal, cancelling a pre-auth.
- **Real-time Sync**: We will use TanStack Query's `queryClient.setQueryData` injected by Supabase Realtime listeners to keep the deal's participant count updated seamlessly.

### Zustand
Owns strictly **Client-Side UI State**.
- **User Session/Auth**: Continuing to use `store/authStore.ts` for quick synchronous access to the current logged-in user and role.
- **Active Timers**: A lightweight interval store that computes display time left locally without hammering React Query.
- **UI Preferences**: Active map filters, selected tab, or onboarding status (e.g., "Has seen the forced-invite tutorial").
- **Draft Creation**: Holding temporary form logic for providers creating a complex deal before mutating to the server.

## 5. Core Technical Challenges & Solutions

1. **Timer Logic**:
   - *Server*: The ultimate source of truth is `expires_at` in the database.
   - *Client*: Zustand calculates `expires_at - Date.now()` every second. We never trust the client to decide if a deal succeeded; a Supabase Edge Function or database trigger will cron/sweep expired deals and cancel them.
2. **Group Matching & Real-time**:
   - Use Supabase Realtime to listen for `INSERT` on `deal_participants`. When a friend joins, the payload updates the React Query cache via `queryClient.setQueryData`, causing the UI to instantly tick up the visual progress bar.
3. **Payment Holds (Future-proofing)**:
   - We store a `payment_intent_id` in `deal_participants` representing a Stripe SetupIntent or authorized (un-captured) PaymentIntent.
   - An Edge Function runs when `deal_participants` count hits `min_participants`, triggering the Capture API for all held payments in the group.
