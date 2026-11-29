# Sky IT - Website

AI Office Automation company website. Built with **Next.js (App Router) + React + TypeScript + Tailwind CSS + Zod**.

## Run it (Windows)

```
cd C:\Users\thega\Claude\SkyIT
npm install
copy .env.example .env.local
npm run dev
```
Open http://localhost:3100

Production: `npm run build` then `npm start`.

## Add your logo and dashboard screenshots
- Logo for light background: `public/images/logo.png`
- Logo for dark background (footer): `public/images/logo-white.png`
- Dashboard screenshot per app: `public/screens/<slug>.png` (e.g. `public/screens/hrms.png`).
  Slugs are listed in `src/lib/solutions.ts`. Until a screenshot exists, an illustrative dashboard is shown.

## Edit content
- Company details, phone numbers, address: `src/lib/site.ts`
- The 13 applications: `src/lib/solutions.ts`
- Pages: `src/app/**/page.tsx`

## Security built in
CSP and other security headers (`next.config.ts`), server-side validation (Zod), honeypot + self-hosted CAPTCHA + rate limit +
same-origin check on the contact API, no secrets in the browser, `poweredByHeader` off.
Run `npm run audit:deps` regularly. Contact-form enquiries are saved in the staff portal (**Enquiries** page). No email is sent.


## Staff portal (login + invoices)
Open `/portal` (also linked as "Staff login" in the footer).

**First time:** `/portal/setup` asks you to create the first Admin (username + password of 12+ characters).
If `SETUP_TOKEN` is set in `.env.local` you must type it there. After that, the Admin creates the Sales and
Support users in **Users**. New users get a temporary password, must change it at first login, and must set up
an authenticator app (two-factor codes) - mandatory for everyone.

**Roles:**
- **Super Admin** - everything an Admin can do, plus: restore backups, and create/manage Admin and Super Admin accounts.
- **Admin** - users (Sales/Support only), settings, cancel invoices, backup (create/download), audit log.
- **Sales** - customers and invoices (create, issue, mark paid), enquiries.
- **Support** - view customers, invoices and enquiries only.
Create a Super Admin right after setup (the portal reminds you). It is your safety net: if the Admin loses their
phone or is locked out, the Super Admin can reset their 2FA/password or unlock them, and vice versa for Sales/Support.

**Login protection:** 3 wrong passwords/codes block that visitor (username + IP) for 15 minutes, so a stranger guessing
your username cannot lock the real owner out; the owner can still log in from another network. If wrong attempts keep
coming from many different IPs, the whole account locks after 12 (an Admin can *Unlock now* in Users, and a trusted device
- a browser that completed a full login in the last 30 days - can still sign in). Rate-limit counters and locks are kept on
disk in `data/ratelimit.db`, so they survive a restart. Set `TRUST_PROXY=true` only when the site runs behind your own reverse
proxy (Nginx etc.) - otherwise all visitors look like one IP.

**Backup & restore** (portal > Backup): automatic backup every 24 hours (newest 30 kept) in `data/backups`, *Back up now*,
and download. Only a Super Admin can restore (choose a saved backup or upload a .db file, type RESTORE, enter password).
A safety copy is taken before every restore, and everyone is logged out afterwards. Keep downloaded backups private and keep
`APP_SECRET` (or `data/app.secret`) safe - it is needed to use 2FA after restoring on another server.

**Invoices:** create a draft, then *Issue* - this assigns the next number (e.g. `SKY/2026-27/0001`, restarts each
1 April) and locks the invoice. Issued invoices are never deleted, only cancelled with a reason. GST is OFF by
default (not registered). When you register, switch it on in **Settings** and enter your GSTIN - invoices then show
CGST+SGST (same state) or IGST. Use *Print / PDF* and choose "Save as PDF".

**Data:** stored in `data/portal.db` (SQLite). Back this file up daily (copy the whole `data` folder). Keep `data/`
private - it is excluded from git.

**Security built in:** scrypt password hashing, mandatory TOTP two-factor, login lockout (3 wrong tries = 15 min per visitor),
session cookies that are HttpOnly/SameSite and expire (8h idle / 12h max), server-side permission checks on every
page and action, audit log, no-store caching, same-origin protection on all actions.

**Before going online:** use HTTPS only, set `NEXT_PUBLIC_SITE_URL=https://...`, set a long `APP_SECRET`,
set `SETUP_TOKEN`, run on a server with daily backups of `data/`, and keep Node.js updated.
