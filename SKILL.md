---
name: web-app-auth
description: Install a complete Supabase auth module (email/password + Google OAuth + forgot/reset password + email-domain restriction + DB trigger) into a Next.js App Router project. Use when the user wants to add authentication, login, signup, OAuth, or Supabase auth to a project. Triggers on phrases like "add auth", "set up authentication", "install supabase auth", "add login to this project".
---

# Web App Auth — Installation

You install a self-contained authentication module into a Next.js App Router project. The module lives at `~/.claude/skills/web-app-auth/templates/` and gets copied into the host project's `src/`.

## Prerequisites — verify before installing

Run these checks. **Stop and tell the user** if any fail rather than guessing.

1. **Project is Next.js 15+ App Router**: `cat package.json | grep next` and confirm version. Confirm `app/` directory exists (under `src/` or root).
2. **TypeScript**: `tsconfig.json` exists.
3. **Tailwind CSS**: `tailwind.config.*` or `@tailwindcss/postcss` in package.json. The auth pages use Tailwind classes.
4. **`@/` import alias**: check tsconfig `paths`. If missing, fix before proceeding.
5. **Source layout**: detect if the project uses `src/app/` (with src dir) or just `app/`. The templates assume `src/`. Adjust copy destinations accordingly.

## Information to gather from the user

Ask for these in a single batched message — don't ask one at a time:

1. **Supabase project URL** (looks like `https://abc123.supabase.co`)
2. **Supabase publishable/anon key** (the new format is `sb_publishable_...`; old JWT format also works)
3. **Site URL** for outbound emails (default: `http://localhost:3000`, or 3001 if 3000 is occupied — check with `lsof -nP -iTCP:3000 -sTCP:LISTEN`)
4. **Email domain restriction** — optional. If they want only `@company.com` emails to sign up, ask for the domain. Otherwise leave blank.
5. **Google OAuth** — confirm they want it enabled. If yes, they'll need to configure the Google Cloud Console + Supabase dashboard separately (see post-install steps).

## Install steps

### 1. Install dependencies

```bash
cd <project_root>
npm install @supabase/ssr @supabase/supabase-js
```

### 2. Copy template files

The skill's templates live at `~/.claude/skills/web-app-auth/templates/src/`. Mirror that structure into the host project's `src/`. Use Bash `cp -r`:

```bash
SKILL=~/.claude/skills/web-app-auth
PROJECT_SRC=<project_root>/src   # or <project_root>/app if no src/

mkdir -p $PROJECT_SRC/lib/supabase \
         $PROJECT_SRC/app/login \
         $PROJECT_SRC/app/forgot-password \
         $PROJECT_SRC/app/reset-password \
         $PROJECT_SRC/app/auth/callback \
         $PROJECT_SRC/app/auth/confirm \
         $PROJECT_SRC/app/auth/signout

cp -r $SKILL/templates/src/* $PROJECT_SRC/
```

If the project uses `app/` at root (no `src/`), set `PROJECT_SRC=<project_root>` and the copy still lands correctly because the templates are organised under `src/`. Wait — check whether the project actually wants `app/` at root vs `src/app/`. If root, you'll need to copy `templates/src/app/*` to `<root>/app/` and `templates/src/lib/*` to `<root>/lib/`, and `templates/src/proxy.ts` to `<root>/proxy.ts`. Don't blindly cp; map paths to the project's convention.

### 3. Append env vars

Read `~/.claude/skills/web-app-auth/env.example.snippet` and:
- Append it to `<project_root>/.env.example` (if exists; otherwise create).
- Create `<project_root>/.env.local` with the actual values gathered from the user.
- Verify `.env.local` is gitignored (it is by default in Next.js).

### 4. Boot the dev server and smoke test

```bash
npm run dev
```

Hit these URLs and confirm they respond:
- `/` → 200 (host's home page, unaffected)
- `/login` → 200
- `/forgot-password` → 200
- `/auth/confirm` → 307 (redirects to `/login?error=...` because no token)
- `/auth/callback` → 307 (same reason)

If anything fails to compile, read the error and fix; common issues:
- Missing `@/` alias → fix in `tsconfig.json`
- React/Next version mismatch → confirm Next 15+
- The cookies/proxy convention may differ in older Next versions — the templates assume Next 15+ async `cookies()` and `proxy.ts` (renamed from `middleware.ts` in Next 16). For Next 15, rename `proxy.ts` → `middleware.ts` and `export function proxy(...)` → `export function middleware(...)`. Read `node_modules/next/dist/docs/` if uncertain.

### 5. Apply the database trigger (instruct the user)

Print the SQL from `~/.claude/skills/web-app-auth/sql/001_enforce_email_domain.sql`. Tell the user to:
- Open Supabase Dashboard → SQL Editor → New Query
- Paste the SQL (replacing `cars24.com` placeholder if their domain is different — the SQL has a placeholder `__ALLOWED_DOMAIN__` you must substitute before showing it to the user)
- Run it
- Verify by inviting `test@gmail.com` from Auth → Users → Invite — should fail

If they didn't set a domain restriction, skip this step entirely.

### 6. Update Supabase email templates (instruct the user)

Three templates need updating in Supabase Dashboard → Authentication → Emails → Templates:

**Confirm signup:**
```html
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">Confirm your email</a>
```

**Reset Password:**
```html
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password">Reset password</a>
```

**Magic Link** (only if they plan to use it):
```html
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=magiclink">Sign in</a>
```

Without these template changes, email links use Supabase's default PKCE flow which fails when the email is opened in a different browser/device. The token-hash flow is cross-device safe.

### 7. Configure Supabase URL allowlist (instruct the user)

Supabase Dashboard → Authentication → URL Configuration:
- **Site URL** = exactly the value they put in `NEXT_PUBLIC_SITE_URL`
- **Redirect URLs** = add `<site_url>/**`. Do NOT add bare `**` or `*` — that's an open redirect for OAuth.

### 8. Configure Google OAuth (only if they want Google sign-in)

Two places to configure, both interactive in dashboards:

**Google Cloud Console** (https://console.cloud.google.com):
- Create a project (or use existing)
- APIs & Services → OAuth consent screen → External → fill basics → add user as Test user
- APIs & Services → Credentials → Create Credentials → OAuth Client ID → Web application
- Authorized JavaScript origins: their site URL (e.g. `http://localhost:3001`)
- Authorized redirect URIs: `https://<their-supabase-ref>.supabase.co/auth/v1/callback`
- Copy Client ID + Secret

**Supabase Dashboard** → Authentication → Providers → Google:
- Enable
- Paste Client ID + Secret
- Save

## After install — what to tell the user

- Show the URL where their auth pages live: `<site_url>/login`, `/forgot-password`
- Remind them to test all four flows: email signup, email login, Google OAuth, password reset
- If they set a domain restriction: confirm the DB trigger is the security guarantee, code-side checks are UX
- Point them at the README at `~/.claude/skills/web-app-auth/README.md` for deeper architecture details

## Files this skill creates in the host project

```
src/lib/env.ts
src/lib/safe-redirect.ts
src/lib/auth-restrictions.ts
src/lib/supabase/client.ts
src/lib/supabase/server.ts
src/proxy.ts                         (or middleware.ts on Next 15)
src/app/login/page.tsx
src/app/login/actions.ts
src/app/login/google-button.tsx
src/app/forgot-password/page.tsx
src/app/forgot-password/actions.ts
src/app/reset-password/page.tsx
src/app/reset-password/actions.ts
src/app/auth/callback/route.ts
src/app/auth/confirm/route.ts
src/app/auth/signout/route.ts
```

Plus appended: `.env.example`, `.env.local`.
Plus instructions for: Supabase SQL trigger, email templates, URL allowlist, Google OAuth.

## What this skill does NOT do

- Doesn't write a home page. Host app provides its own `/`.
- Doesn't write a root layout. Host app provides `app/layout.tsx`.
- Doesn't auto-execute SQL on Supabase (no MCP assumed). Always instructs the user to paste in dashboard.
- Doesn't configure Google Cloud Console (interactive UI flow only).
- Doesn't add tests to the host project. Tests live in this skill's repo for QA but aren't copied.
