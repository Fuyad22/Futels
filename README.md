# Futels

Website and web app for **Futels Technology**, a software company in Bangladesh — live at
[www.futels.com](https://www.futels.com).

Built with Next.js (App Router), React, Clerk (accounts), MongoDB (data), Resend (email) and Stripe
(payments, once switched on).

## What's here

| Path | What it is |
| --- | --- |
| `/` | Homepage: products, approach, team, build log, FAQ, early-access signup |
| `/contact` | Contact form (`?topic=project`, `web`, `product`, `security`, `support` or `other` preselects a topic) |
| `/futels-web` | Website services |
| `/work` | Past projects |
| `/founder` | Founder profile |
| `/trust`, `/privacy`, `/terms` | Security, privacy policy, terms of service |
| `/login`, `/signup`, `/dashboard` | Accounts (Clerk) |
| `/futels-education`, `/futels-ai` | Separate apps, proxied in as zones (see `next.config.ts`) |
| `/futels-agriculture` | Flutter web build, served from `public/futels-agriculture` |

Contact form messages are saved to the `inquiries` collection and emailed to `NOTIFY_EMAIL`
(with reply-to set to the sender). Early-access signups go to the `waitlist` collection.
If neither the database nor email is configured, both forms fall back to opening a prefilled
email to support@futels.tech, so nothing is lost.

## Running locally

Requires Node.js 20 or newer.

```bash
npm ci
cp .env.example .env.local   # then fill in what you need
npm run dev
```

Open http://localhost:3000. Everything works without any keys: data is in memory and forms fall
back to email.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Deploying

The site is deployed on Vercel. Before a production release, set these in the project's
environment variables (see `.env.example` for details):

- `MONGODB_URI` (and optionally `MONGODB_DB`): stores signups, contact messages and requests
- `RESEND_API_KEY`, `NOTIFY_EMAIL`, `EMAIL_FROM` (a sender on a domain verified in Resend)
- Clerk keys: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SIGNING_SECRET`
- `APP_URL=https://www.futels.com`
- Stripe keys only when payments are switched on

Database backups: see `scripts/db-backup.mjs` and `scripts/backup.env.example`.

## Security

Report vulnerabilities as described at [/trust#disclosure](https://www.futels.com/trust#disclosure)
or in `public/.well-known/security.txt`.
