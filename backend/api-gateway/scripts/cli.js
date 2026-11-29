/** Shared helpers for operator CLI scripts: DB lifecycle and hidden password prompts. */
import { createInterface } from 'node:readline';
import { config } from '../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';

export async function withDatabase(fn) {
  await connectDatabase(config.mongoUri);
  try {
    return await fn();
  } finally {
    await disconnectDatabase();
  }
}

/** Reads a password without echoing it (TTY), or one line from stdin when piped. */
export function promptHidden(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
    if (process.stdin.isTTY) {
      rl._writeToOutput = (text) => {
        if (text.includes(question)) process.stdout.write(question);
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (process.stdin.isTTY) process.stdout.write('\n');
      resolve(answer);
    });
  });
}

export function fail(message) {
  console.error(`✖ ${message}`);
  process.exit(1);
}
