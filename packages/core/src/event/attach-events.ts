import type { Client, ClientEvents } from "discord.js";
import { logger } from "../logger/logger.ts";
import type { AnyBotEvent, BotEvent } from "./bot-event.ts";

async function runEvent<Name extends keyof ClientEvents>(event: BotEvent<Name>, args: ClientEvents[Name]) {
  try {
    await event.run(...args);
  } catch (error) {
    logger.error(error, `Event "${event.name}" failed`);
  }
}

/** Returns a function that ignores new events and waits for the handlers that are still running. */
export function attachEvents(client: Client, events: readonly AnyBotEvent[]): () => Promise<void> {
  const running = new Set<Promise<void>>();
  let isStopped = false;

  const attachEvent = <Name extends keyof ClientEvents>(event: BotEvent<Name>) => {
    const listener = async (...args: ClientEvents[Name]) => {
      if (isStopped) {
        return;
      }
      const run = runEvent(event, args);
      running.add(run);
      await run;
      running.delete(run);
    };

    if (event.once) {
      client.once(event.name, listener);
    } else {
      client.on(event.name, listener);
    }
  };

  for (const event of events) {
    attachEvent(event);
  }

  return async () => {
    isStopped = true;
    await Promise.all(running);
  };
}
