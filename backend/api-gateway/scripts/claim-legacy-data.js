/**
 * Assigns data created before user accounts existed (no owner) to one user. Nothing is deleted.
 * Usage: npm run data:claim -- <email>
 */
import { User } from '../src/models/User.js';
import { claimLegacyData, countLegacyData } from '../src/services/legacyData.js';
import { fail, withDatabase } from './cli.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) fail('Usage: npm run data:claim -- <email>');

await withDatabase(async () => {
  const user = await User.findOne({ email });
  if (!user) fail(`No account for ${email}; create it first with npm run user:create`);
  const before = await countLegacyData();
  if (!before.total) {
    console.log('✔ No unowned data to claim.');
    return;
  }
  const claimed = await claimLegacyData(user.publicId);
  console.log(`✔ Assigned to ${user.email}:`, claimed);
});
