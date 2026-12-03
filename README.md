# Efteling Onderhoudskalender

This tool lets user subscribe to the Efteling Onderhoudskalendar in their calendar client.

### Endpoints

- `/feed`: Use this endpoint to import the calendar feed to your calendar client

# Development

### Install dependencies

```
pnpm install
```

### Run locally

```
pnpm dev
```

### Secrets

Store these as Worker secrets, not as dashboard variables: `wrangler deploy` replaces plain
variables with whatever `wrangler.toml` defines (none), but leaves secrets alone.

```
pnpm wrangler secret put RESEND_API_KEY
pnpm wrangler secret put NOTIFICATION_TO
pnpm wrangler secret put PING_API_KEY
```

`PING_API_KEY` is optional; without it no Ping notifications are sent. For local development,
put the same names in `.dev.vars` (gitignored). `pnpm dev` sends real emails through Resend, so
set `NOTIFICATION_TO` in `.dev.vars` to your own address.

### Deploy

```
pnpm deploy
```
