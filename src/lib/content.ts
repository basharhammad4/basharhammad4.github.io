import profile from '../content/profile.json';

export { profile };

/** A field that still needs your input. Starts with "TODO" in profile.json. */
export const isTodo = (value: unknown): boolean =>
  typeof value === 'string' && value.trim().startsWith('TODO');

/**
 * TODO fields are visible while you run `npm run dev` and left out of the
 * published site, so a visitor never sees a placeholder.
 */
export const visible = (value: unknown): boolean => import.meta.env.DEV || !isTodo(value);
