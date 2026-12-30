# discord-bot-template-ts

Discord bot starter: discord.js, Drizzle + Postgres, Turborepo. No build step, Node runs the `.ts` files directly.

Needs Node 24+, pnpm 12+ and Docker (or your own Postgres).

## Setup

1. Create an application in the [Discord Developer Portal](https://discord.com/developers/applications). Use a separate one for development, never the one your production bot uses.
2. On its **Bot** page, copy the token and turn on **Message Content Intent**.
3. On its **OAuth2** page, select the scopes `bot` and `applications.commands` and the bot permissions **View Channels** and **Send Messages**. Open the generated URL to invite the bot to your test server.
4. Copy the settings file:

   ```bash
   cp .env.example .env
   ```

5. In `.env`, set `DISCORD_TOKEN` to the token and `DEV_GUILD_ID` to the ID of your test server. To copy the ID, turn on Developer Mode in Discord under **Settings > Advanced**, then right-click the server.
6. Start the database and the bot:

   ```bash
   pnpm install
   docker compose up -d --wait postgres
   pnpm -F @repo/db migrate
   pnpm dev
   ```

7. Run `/ping` in your test server.

`pnpm dev` deploys slash commands only to `DEV_GUILD_ID`. Without it, no commands are deployed. `DEV_GLOBAL_COMMANDS=true` deploys them globally instead, which replaces every global command of the application. `pnpm -F bot commands:clear` removes the commands from the test server.

## Production

```bash
cp .env.production.example .env.production
docker compose up -d --build
```

Put the production token in `.env.production` first. The migrations run before the bot starts, and the bot does not start if they fail. Slash commands are deployed globally.

The database password is `postgres`, and the database only accepts connections from the same machine. To use another one, set `POSTGRES_PASSWORD` in `.env` (letters and digits only) before the first start. Later, change it in the database as well.

Without Docker, set `NODE_ENV=production` and run `pnpm -F @repo/db migrate`, then `pnpm -F bot start`.

## Make it yours

- Name and version in every `package.json`. Releases continue from the current version.
- `LICENSE` and this README.
- Pushing a `v*` tag publishes the image as `ghcr.io/<owner>/<repository>`.

## Layout

- `apps/bot` – the bot. Each folder in `src/features` is one feature, registered in `src/index.ts`.
- `packages/core` – `createBot`, command/event handling, logger.
- `packages/db` – schema and queries, one folder per table.

## Commands

```ts
export const pingCommand = {
  name: "ping",
  description: "Pong!",
  async runSlash(interaction) {
    await interaction.reply("Pong!");
  },
  async runPrefix(message) {
    await message.reply("Pong!");
  },
} satisfies Command;
```

Add it to a feature's `commands` array. Use `runSlash`, `runPrefix` or both.

`guildOnly` and `defaultMemberPermissions` work for both. A command with permissions is also server-only, and an empty list means administrators only. Server admins can change who may use a slash command under **Server Settings > Integrations**. That does not change the prefix version.

If a slash command waits for a database or another service, call `interaction.deferReply()` first, as `/prefix` does. Discord only waits 3 seconds.

Events work the same way: `{ name: Events.X, run() {} } satisfies BotEvent<Events.X>` in the feature's `events` array. Buttons, menus, modals and autocomplete have no handler yet: answer them in an `Events.InteractionCreate` event.

Prefix commands do not run in DMs. To allow them, add `GatewayIntentBits.DirectMessages` to `intents` and `clientOptions: { partials: [Partials.Channel] }` in `src/index.ts`.

## Scripts

- `pnpm dev` – run with watch
- `pnpm typecheck`
- `pnpm test`
- `pnpm check` / `pnpm fix` – lint and format
- `pnpm release` – bump, tag, push
- `pnpm -F @repo/db generate | migrate | studio`
- `pnpm -F @repo/db push` – throwaway databases only, it can drop columns without asking

After changing a schema, run `generate` and commit the migration it writes.

Commits follow [Conventional Commits](https://www.conventionalcommits.org).

## Updating a bot made from 0.0.3 or older

- Migrations replace `push`. The first `migrate` adopts a database that `push` created and keeps its data. If you changed the schema, first run `generate` and commit the migration. If you already pushed that change to a database, add `IF NOT EXISTS` to the migration.
- Development no longer deploys global commands. Set `DEV_GUILD_ID`.
- The published image has a new name and Postgres only listens on `127.0.0.1`.

Based on [appujet](https://github.com/appujet)'s template.
