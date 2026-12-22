# Afterhours · Web Instructor Trainee submission

Afterhours lets attendees reserve tickets for events in Dhaka and lets admins publish events, manage users, and check in paid guests.

## Live project

| Resource | Link |
| --- | --- |
| Frontend | [Browse events](https://afterhours-tickets.vercel.app) |
| Backend | [API health check](https://afterhours-tickets.vercel.app/api/health) · [Events API](https://afterhours-tickets.vercel.app/api/events) |
| Demo access | [Log in](https://afterhours-tickets.vercel.app/login) · [Register](https://afterhours-tickets.vercel.app/register) |
| Combined repository | [GitHub](https://github.com/mdshaharulsiyam/afterhours-tickets) |
| Client source | [Next.js frontend](https://github.com/mdshaharulsiyam/afterhours-tickets/tree/main/frontend) |
| Server source | [Express and Mongoose backend](https://github.com/mdshaharulsiyam/afterhours-tickets/tree/main/backend) |
| Setup and architecture | [README](README.md) |

## Demo accounts

Use the passwords provided privately with the assessment. Google sign-in creates an attendee account for a new user.

| Role | Email | What to review |
| --- | --- | --- |
| Attendee | `attendee@afterhours.test` | [My tickets](https://afterhours-tickets.vercel.app/tickets), seat changes, checkout, and booking history |
| Admin | `admin@afterhours.test` | [Events](https://afterhours-tickets.vercel.app/admin), [Users](https://afterhours-tickets.vercel.app/admin/users), and [Payments](https://afterhours-tickets.vercel.app/admin/payments) |

## Quick review

1. Open an event while signed out and log in as an attendee. The app returns to the event.
2. Reserve tickets, change the number of seats, and pay through Stripe Checkout. Use a [Stripe sandbox test card](https://docs.stripe.com/testing) with a future expiry date.
3. Reload My tickets. Check that the payment and seat count persist.
4. Sign in as admin in a separate browser profile. Check the payment, mark the guests as checked in, and review the updated booking status.

## Verification

- The frontend and API share a public Vercel deployment backed by MongoDB Atlas.
- The hosted Stripe webhook recorded a sandbox payment without the browser's return request. It rejected an invalid signature.
- The production build and seven integration tests passed. Coverage includes simultaneous requests for the final seat, ownership, access checks, Google callback handling, and Stripe payment verification.

## Teaching videos

Both lessons cover authentication and role-based permissions in Afterhours. Each script is timed for a Bangla class with English code and technical terms.

| Video | Script | Recording |
| --- | --- | --- |
| 1 · Why a signed-in user can get 403 | [Theory](docs/01-theory-bn.md) | Pending |
| 2 · Write and test Express role middleware | [Live coding](docs/02-live-coding-bn.md) | Pending |
