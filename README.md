# Afterhours

Afterhours is a Dhaka event ticket app. Attendees find shows and reserve seats. Admins publish events, manage users and check in paid guests.

When two people try to reserve the last seat, the server must choose just one. Afterhours uses a conditional MongoDB update inside a transaction to reserve seats and save the booking together.

![Afterhours on desktop](docs/discover.png)

## Project links

[Open the submission page](SUBMISSION.md) for the live links, demo walkthrough, and both video scripts.

| Resource | Location |
| --- | --- |
| Client | [Next.js source](https://github.com/mdshaharulsiyam/afterhours-tickets/tree/main/frontend) · [Live app](https://afterhours-tickets.vercel.app) |
| Server | [Express source](https://github.com/mdshaharulsiyam/afterhours-tickets/tree/main/backend) · [Live API](https://afterhours-tickets.vercel.app/api/health) |
| Hosting | Vercel · [Browse the event data](https://afterhours-tickets.vercel.app/api/events) · [Log in](https://afterhours-tickets.vercel.app/login) |
| Video scripts | [Bangla theory lesson](docs/01-theory-bn.md) · [Bangla live coding lesson](docs/02-live-coding-bn.md) |

The live demo uses Stripe sandbox payments. Use a [test card](https://docs.stripe.com/testing) at checkout.

## Demo accounts

| Role | Email | Password source | Dashboard |
| --- | --- | --- | --- |
| Admin | `admin@afterhours.test` | `ADMIN_PASSWORD` at first setup | `/admin` |
| Attendee | `attendee@afterhours.test` | `ATTENDEE_PASSWORD` at first setup | `/tickets` |

Share the demo passwords privately with reviewers. Setup preserves existing passwords on repeat runs. Every new registration starts as an attendee.

## Local setup

Use Node.js 24 or later, npm and a MongoDB Atlas cluster or local MongoDB replica set. The booking flow uses multi-document transactions. A standalone MongoDB server cannot run these transactions.

```sh
npm ci
cp backend/.env.example backend/.env
openssl rand -hex 32
```

Edit `backend/.env` before starting the app.

| Variable | Value |
| --- | --- |
| `MONGODB_URI` | Connection string including the database name, for example `afterhours`. Grant the application user readWrite only on that database. |
| `JWT_SECRET` | Random output from the command above |
| `APP_URL` | Exact browser origin, initially `http://localhost:3000`, without a trailing slash |
| `ADMIN_PASSWORD`, `ATTENDEE_PASSWORD` | Separate passwords of 10–72 ASCII characters used by setup |
| `GOOGLE_CLIENT_ID` | Google OAuth web client ID |
| `GOOGLE_CLIENT_SECRET` | Matching web client secret, kept on the server |
| `STRIPE_SECRET_KEY` | Sandbox key beginning with `sk_test_` |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for the specific webhook destination |

```sh
npm run setup
npm run dev
```

Open [localhost:3000](http://localhost:3000). Setup creates the indexes, two accounts and twelve sample events in an empty database. Dates are displayed in Dhaka time and prices are stored as integer USD cents.

## Walkthrough

1. Filter the catalog by category, search by title or venue, sort by price and browse the second page. Bookmarks stay in the current browser.
2. Open an event while signed out. Choose **Log in to reserve**, sign in as an attendee and return to that event. Reserve one to six seats. Adjust the quantity in **My tickets**, or cancel and delete the cancelled booking.
3. Reserve again and choose **Pay with Stripe**. Finish a sandbox payment with a [Stripe test card](https://docs.stripe.com/testing). Reload **My tickets** to verify the paid booking.
4. As an admin, open **Payments** and check in a paid booking. Create, edit and delete an unused event you own. Events with active or paid tickets cannot be deleted.
5. Register another user. In **Users**, change their role or block them. Their previous session stops working on the next private request.

## Architecture and design decisions

- The Next.js Pages Router and React frontend live in `frontend/`. The Express API in `backend/` runs independently or through a [Next.js adapter](frontend/pages/api/%5B...path%5D.js). Using one origin keeps browser requests and login cookies simple.
- MongoDB stores users, events and bookings through [Mongoose models](backend/db/models.js). [Booking logic](backend/bookings/reserve.js) decrements seats only when enough remain. A transaction rolls the decrement back if saving the booking fails. A pending hold lasts 15 minutes, then Stripe Checkout uses its own expiry. Cancellation returns seats once.
- The API hashes passwords with bcrypt. Login issues an eight-hour JWT in an HttpOnly, SameSite=Lax cookie. HTTPS enables Secure. The browser sends the cookie automatically and page scripts cannot read the token. Writes check the origin and require JSON. Stripe webhooks use signature verification.
- [Authentication middleware](backend/auth/session.js) validates the JWT and checks the current user and session version. Role changes and blocks increment that version. Role middleware and ownership checks protect private records. Browser forms and Zod validate input.
- The server calculates checkout amounts from the booking. It verifies the Stripe session ID, booking reference, sandbox mode, payment status, currency and amount before marking the booking paid. Repeated notifications preserve the original payment.

## Google and Stripe

Create a Google OAuth web application and add the following **authorized redirect URIs**. Each address must match the configured `APP_URL` plus `/api/auth/google/callback` exactly.

- `http://localhost:3000/api/auth/google/callback`
- `https://afterhours-tickets.vercel.app/api/auth/google/callback`

Set the client ID and secret, then restart. The login and registration pages link to `/api/auth/google` in the same tab. Express checks the temporary state cookie and uses PKCE when exchanging the authorization code. It verifies the Google ID token before issuing the app's session cookie. The Google subject identifies returning accounts. Use a separate email from password accounts. See [Google's server-side OAuth guide](https://developers.google.com/identity/protocols/oauth2/web-server). The button uses [Google's approved artwork](https://developers.google.com/identity/branding-guidelines).

Use the Stripe sandbox. This app redirects to hosted Checkout and needs only the server key to create a session. For local webhooks, run `stripe listen --forward-to localhost:3000/api/webhook`. Use the signing secret printed by that listener. For production, register the HTTPS endpoint `/api/webhook` for `checkout.session.completed` and `checkout.session.expired` and set its own signing secret. The app also retrieves the session from Stripe when a customer returns. See [Stripe Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment).

## Verification and hosting

- `npm test` runs seven integration tests on temporary MongoDB replica sets. The first run downloads a MongoDB binary. These tests use signed Stripe fixtures and a mocked Google code exchange and ID token verifier. They do not write to Atlas.
- `npm run api` starts Express separately on port 4000. The normal Next.js app already serves the API.
- `npm run build && npm start` builds and serves the production app. Stop the development server first.
- For [Vercel](https://vercel.com/docs/monorepos), import this repository as a Next.js project with `frontend` as the root directory. Include source files outside that directory so the workspace can resolve the backend. Use Node.js 24 or later and set runtime variables in the hosting dashboard. Run setup once against the intended Atlas database. Set the final HTTPS origin, register the callback URL with Google, configure Stripe webhooks and redeploy. Check `/api/health` and reload a private page.

[Image sources](docs/photos.md)
