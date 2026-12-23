/**
 * Session unlock for the adult section, kept apart from the gate screen so
 * the router can check it without loading the gate chunk. In memory only:
 * closing the app re-locks.
 */
let unlocked = false;

export function isParentUnlocked(): boolean {
  return unlocked;
}

export function unlockParent(): void {
  unlocked = true;
}

export function lockParent(): void {
  unlocked = false;
}
