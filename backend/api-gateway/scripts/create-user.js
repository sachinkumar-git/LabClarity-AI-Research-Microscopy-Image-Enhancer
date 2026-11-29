/**
 * Creates a user account (the way to add users when REGISTRATION_MODE=closed, the production default).
 * Usage: npm run user:create -- <email> [--admin]
 * The password is prompted for (hidden) or read from stdin; it is never accepted as an argument,
 * so it cannot leak into shell history or process listings.
 */
import { createAuthService } from '../src/services/authService.js';
import { config } from '../src/config/env.js';
import { ROLES } from '../src/models/User.js';
import { fail, promptHidden, withDatabase } from './cli.js';

const args = process.argv.slice(2);
const email = args.find((a) => !a.startsWith('--'));
if (!email) fail('Usage: npm run user:create -- <email> [--admin]');

const password = await promptHidden('Password (min 12 characters): ');
if (process.stdin.isTTY && (await promptHidden('Repeat password: ')) !== password) fail('Passwords do not match');

await withDatabase(async () => {
  const auth = createAuthService(config.auth);
  try {
    const user = await auth.createUser({ email, password, role: args.includes('--admin') ? ROLES.ADMIN : undefined });
    console.log(`✔ Created ${user.role} account ${user.email} (id ${user.publicId})`);
  } catch (err) {
    fail(err.details?.join('; ') || err.message);
  }
});
