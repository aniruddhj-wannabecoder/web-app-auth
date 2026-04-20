# web-app-auth

A self-contained Supabase + Google OAuth authentication module for Next.js App Router projects, packaged as a [Claude Code](https://claude.com/claude-code) skill.

> **One sentence**: in any Next.js project, say *"add web-app-auth"* and Claude installs a complete, hardened auth flow (email + Google + forgot/reset password + email-domain restriction + DB trigger) in a couple of minutes.

## Install (for users)

```bash
git clone https://github.com/aniruddhj-wannabecoder/web-app-auth.git \
  ~/.claude/skills/web-app-auth
```

That's it. The skill is now available in every Claude Code session on your machine. To use it, open any Next.js App Router project in Claude Code and say:

- *"Install web-app-auth in this project"*, or
- *"Add Supabase auth here"*, or
- *"Set up authentication for this app"*

Claude will trigger the skill, ask for your Supabase URL/key/site URL/optional restricted email domain, copy 17 files into `src/`, install npm deps, and walk you through the dashboard configuration (SQL trigger, email templates, Google OAuth client).

### Updating

```bash
cd ~/.claude/skills/web-app-auth && git pull
```

Future installs into new projects use the latest version. Existing installs are file copies — re-run the skill in a host project to overwrite with the latest.

### Requirements in the host project

- Next.js 15+ with App Router
- TypeScript
- Tailwind CSS (the auth pages use Tailwind utility classes)
- `@/*` import alias (Next.js default)
- A Supabase project (free tier is fine)


## What you get

| Flow | URL | How it works |
|---|---|---|
| Email/password signup | `/login` (Sign up button) | Server Action → Supabase signUp → confirmation email → `/auth/confirm` → signed in |
| Email/password login | `/login` (Log in button) | Server Action → Supabase signInWithPassword → signed in |
| Google OAuth | `/login` (Continue with Google) | PKCE flow via `signInWithOAuth` → Google → `/auth/callback` → signed in |
| Forgot password | `/forgot-password` | Server Action → Supabase resetPasswordForEmail → email link → `/auth/confirm` → `/reset-password` |
| Reset password | `/reset-password` | Authenticated form → Supabase updateUser → signed in |
| Sign out | POST `/auth/signout` | Supabase signOut → `/login` |

Plus a session-refresh proxy on every request, validating the JWT against Supabase (not blind cookie trust).

## Architecture

### Layered defence for email-domain restriction

| Layer | Where | Catches | Strength |
|---|---|---|---|
| 1. Google `hd` parameter | Browser → Google | Personal Gmail at the picker | UX hint only |
| 2. Server Action validation | Next.js server | Email signup with wrong domain | Bypassable by curl-ing Supabase directly |
| 3. `/auth/callback` post-OAuth check | Next.js server | OAuth users with wrong domain | Bypassable if app code disabled |
| 4. **Postgres trigger on `auth.users`** | Database | All paths: app, OAuth, dashboard invite, REST API, future flows | True security — fires regardless of caller |

Layers 1–3 give friendly UX. Layer 4 is the actual security guarantee.

### Key security properties

- **PKCE for OAuth**: code-verifier in browser cookies, exchange happens server-side in `/auth/callback`.
- **Token-hash for email links**: cross-device safe. User can open email on phone, click link, complete on phone — works.
- **Open-redirect protection**: every `next` query param goes through `safeRelativePath()` which rejects `//`, `/\`, and absolute URLs.
- **Server-side JWT validation**: `proxy.ts` calls `getUser()` (validates JWT against Supabase) on every request. Never `getSession()`, which trusts the cookie blindly.
- **Cookies via `@supabase/ssr`**: Supabase sets HttpOnly + Secure (in prod) + SameSite=Lax. We don't override.
- **CSRF**: Next.js Server Actions enforce same-origin. Sign-out is POST-only.

### File structure (after install)

```
src/
├── lib/
│   ├── env.ts                    # Env var access with fail-fast on missing values
│   ├── safe-redirect.ts          # Open-redirect protection helper
│   ├── auth-restrictions.ts      # Email domain allowlist check
│   └── supabase/
│       ├── client.ts             # Browser client (used in 'use client' code)
│       └── server.ts             # Server client (used in Server Components, Actions, Route Handlers)
├── proxy.ts                      # Session refresh on every request
└── app/
    ├── login/
    │   ├── page.tsx              # Server Component: form + Google button + signed-in redirect
    │   ├── actions.ts            # Server Actions: login, signup
    │   └── google-button.tsx     # Client Component: Google OAuth init
    ├── forgot-password/
    │   ├── page.tsx              # Email input form
    │   └── actions.ts            # Server Action: requestReset
    ├── reset-password/
    │   ├── page.tsx              # New password form (requires recovery session)
    │   └── actions.ts            # Server Action: updatePassword
    └── auth/
        ├── callback/route.ts     # PKCE OAuth callback
        ├── confirm/route.ts      # Token-hash email verification
        └── signout/route.ts      # POST → signOut → redirect
```

## Configuration via env vars

| Var | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Publishable / anon key (safe for browser) |
| `NEXT_PUBLIC_SITE_URL` | recommended | Origin for outbound email links (e.g. `http://localhost:3000` or `https://yourapp.com`) |
| `NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN` | optional | Restrict signup/sign-in to one domain (e.g. `cars24.com`). Leave unset to allow any. |

## How to install in a future project

In Claude Code, in any Next.js project, say one of:

- *"Add the web-app-auth module to this project."*
- *"Install Supabase auth here."*
- *"Set up authentication for this app."*

Claude will trigger the skill, ask for your Supabase URL/key/site URL/optional domain, copy the files, install deps, and walk you through the dashboard config (SQL trigger, email templates, OAuth client setup).

## Customisation guide

### Restrict to multiple domains

Refactor `lib/env.ts` and `lib/auth-restrictions.ts` to accept comma-separated `NEXT_PUBLIC_ALLOWED_EMAIL_DOMAINS=cars24.com,cars24-internal.com`. Update the SQL trigger correspondingly.

### Add another OAuth provider (e.g. GitHub, Microsoft)

1. Add the provider in Supabase Dashboard → Authentication → Providers
2. Copy `google-button.tsx` → `github-button.tsx`, swap `provider: 'google'` → `'github'`, swap the SVG icon
3. Drop into `login/page.tsx`

### Restyle without forking the components

The components use Tailwind utility classes only. Override via your `tailwind.config.*` theme tokens (colours, border-radius). For deeper redesigns, copy the components into your design system.

### Skip Google OAuth

Delete `google-button.tsx` and remove the `<GoogleButton />` line from `login/page.tsx`. The rest of the module works without it.

### Add a "Magic link" sign-in option

`/auth/confirm` already accepts `type=magiclink`. Add a button on `/login` that calls `supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${origin}/auth/confirm` } })`. Update the Magic Link email template to use the token-hash format.

## Things to do at the platform layer

- **Enable RLS on every application table** you create. Without it, the anon key reads/writes everything.
- **Never expose `service_role` key** in `NEXT_PUBLIC_*` or any client-shipped code.
- **For production**: change Site URL to your prod domain, add prod redirect URL to allowlist, restrict Google OAuth origins to prod.

## Tests

The pure logic helpers (open-redirect protection, email-domain check) are tested with Node's built-in test runner — no `npm install` needed.

```bash
cd ~/.claude/skills/web-app-auth
node --test tests/*.test.ts
```

Coverage:
- **safe-redirect**: 7 tests including absolute URLs, protocol-relative (`//evil.com`), backslash escape (`/\evil.com`), `javascript:` schemes, custom fallbacks.
- **email-domain**: 7 tests including subdomain spoofing (`alice@foo.cars24.com` rejected), lookalike domains (`alice@evil-cars24.com` rejected), case-insensitivity, empty/null edge cases.

These two helpers are the security-critical bits of pure logic. The rest of the module is integration code (Supabase calls, redirects, cookies) which is tested by the manual end-to-end smoke test in `SKILL.md` after install.

## Versioning & updates

The canonical source for this module is `~/.claude/skills/web-app-auth/templates/src/`. To update:

1. Edit the template files
2. Re-run the skill in any host project — it copies the new versions over (you may want to back up first if the host has diverged)

For a production rollout, consider promoting the templates to a git repo or npm package so updates are version-controlled and CI-tested.
