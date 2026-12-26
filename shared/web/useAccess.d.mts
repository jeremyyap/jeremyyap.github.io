export type Me = { sub: string; admin: boolean };
export function useAccess(
  signedIn: boolean,
  getMe: () => Promise<Me>,
): { me: Me | null; error: string | null };
