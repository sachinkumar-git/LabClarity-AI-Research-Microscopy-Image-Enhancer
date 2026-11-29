/**
 * Data ownership scoping. Every query on user data must state whose data it reads:
 * a user id, or SYSTEM for internal maintenance (cleanup, recovery). A missing scope throws,
 * so a forgotten argument fails closed instead of exposing every user's data.
 */
export const SYSTEM = Symbol('system-scope');

export function ownerFilter(owner) {
  if (owner === SYSTEM) return {};
  if (typeof owner === 'string' && owner.length > 0) return { ownerId: owner };
  throw new Error('Data access requires an owner scope');
}

/** The id to store on new documents (never SYSTEM). */
export function ownerIdFor(owner) {
  if (typeof owner === 'string' && owner.length > 0) return owner;
  throw new Error('Creating data requires a user owner');
}
