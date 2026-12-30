import type { Command } from "./command.ts";

export interface CommandRegistry {
  readonly commands: readonly Command[];
  /** Ignores upper and lower case. */
  find: (nameOrAlias: string) => Command | undefined;
}

export function createCommandRegistry(commands: readonly Command[]): CommandRegistry {
  const byName = new Map<string, Command>();

  for (const command of commands) {
    for (const name of [command.name, ...(command.aliases ?? [])]) {
      const key = name.toLowerCase();
      if (byName.has(key) && byName.get(key) !== command) {
        throw new Error(`Duplicate command name or alias: "${key}"`);
      }
      byName.set(key, command);
    }
  }

  return {
    commands,
    find: (nameOrAlias) => byName.get(nameOrAlias.toLowerCase()),
  };
}
