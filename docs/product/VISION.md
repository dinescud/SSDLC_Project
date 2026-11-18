# Bookly: product vision

> Proposal. The product owner on the team owns this file: rename the product, change the wish
> list, reorder it. Only people edit it; agents read it.

**Bookly** lets the members of a small organisation (a student club, a coworking space) book
shared rooms by the hour. Some rooms are free; some cost money, paid by card through
**Stripe in test mode** (the one external service).

## What the course requires, and where Bookly meets it

| Requirement | In Bookly |
|---|---|
| Accounts | Sign up, log in, log out, reset a password |
| Roles | `member` books rooms; `admin` manages rooms, sees all bookings, cancels any booking |
| Personal data | Name, email, booking history. Export and delete my data (GDPR) |
| One external service | Stripe Checkout (test mode) for paid rooms, with webhook confirmation |
| Planning agent, threat models | Every wish touching the rows above gets the `needs-threat-model` flag |

## Wish list (product owner)

Open these one at a time as issues with the **wish** template (label `wish`):

1. Visitors can see the list of rooms and their capacity.
2. People can create an account and log in.
3. Members can book a free room for a time slot, without double bookings.
4. Admins can add, edit and retire rooms.
5. Members can see and cancel their own bookings.
6. Paid rooms: members pay by card (Stripe test mode) before the booking is confirmed.
7. Members can download all their personal data, and delete their account.
8. Members get an email when a booking is confirmed (logged to the console in development).

## M1 first ticket

M1 needs one ticket to reach production with no human code. Use a small, safe one so the video
shows the whole path; the harness is the point. Create it as a **Ticket** (labels `ticket`, `queued`):

**Title:** Public room catalogue: `GET /rooms`

**Context:** Visitors need to see which rooms exist before they can book. There is no database
yet; start with an in-memory list of rooms in `src/rooms/`, so a later ticket can swap in storage.

**Acceptance criteria**
- [ ] `GET /rooms` returns `200` with a JSON array of rooms, each with `id` (string), `name` (string), `capacity` (positive integer) and `paid` (boolean).
- [ ] The catalogue starts with at least three rooms, and at least one of them is paid.
- [ ] `GET /rooms/:id` returns that room, or `404` with `{"error":"not_found"}` for an unknown id.
- [ ] An `id` longer than 64 characters, or containing anything other than `[a-z0-9-]`, returns `400` with `{"error":"invalid_id"}`.
- [ ] Each criterion above has a test in `test/rooms/`.

**Out of scope:** creating or editing rooms, authentication, storage.

What happens next, with no one writing code:
dispatcher → `agent:implement` → implementer PR → `ci` + `agent-review` green → auto-merge →
Deploy waits → **a named person approves** → Render → smoke test → audit log.
