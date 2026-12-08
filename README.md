# dictionary

A Discord `/dict` command deployed as a Cloudflare Worker. It uses Discord's HTTP interactions endpoint, so it does not need a persistent bot process or a gateway connection.

## Requirements

- Bun
- A Cloudflare account
- A Discord application with a bot token

## Configure Discord

1. In the Discord Developer Portal, create an application and add a bot.
2. Copy the application ID, bot token, and application public key.
3. Add the application ID and bot token to the root `.env` file:

   ```dotenv
   DISCORD_APPLICATION_ID=your_application_id
   DISCORD_TOKEN=your_bot_token
   ```

4. Install dependencies and register the slash command:

   ```sh
   bun install
   bun run register
   ```

## Deploy

1. Install and authenticate Wrangler:

   ```sh
   bunx wrangler login
   ```

2. Set the application's public key as a Worker secret:

   ```sh
   bunx wrangler secret put DISCORD_PUBLIC_KEY
   ```

3. Deploy the Worker:

   ```sh
   bun run deploy
   ```

4. In the Discord Developer Portal, set **Interactions Endpoint URL** to:

   ```text
   https://dictionary.<your-subdomain>.workers.dev/interactions
   ```

   Discord validates this URL with a signed ping when you save it.
5. Add the application to a server with the `applications.commands` scope.

## Local development

Copy `.dev.vars.example` to `.dev.vars`, set `DISCORD_PUBLIC_KEY` to the application's public key, then run:

```sh
bun run dev
```

`wrangler dev` serves the Worker locally. Discord's endpoint validation requires a public HTTPS URL; for end-to-end testing, deploy the Worker and use its `workers.dev` URL.
