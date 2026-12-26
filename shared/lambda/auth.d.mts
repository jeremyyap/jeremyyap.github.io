import type { JWTVerifyGetKey } from "jose";

export function list(text?: string): string[];
export function tokenFrom(event: {
  headers?: Record<string, string | undefined>;
}): string | null;
export function createVerifier(options: {
  issuer: string;
  audience: string;
  jwksUri?: string;
  keys?: JWTVerifyGetKey;
}): (token: string | null | undefined) => Promise<string | null>;
