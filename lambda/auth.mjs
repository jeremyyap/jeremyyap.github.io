// Checks Auth0 access tokens in a Lambda behind CloudFront.

import { createRemoteJWKSet, jwtVerify } from "jose";

// "a, b" -> ["a", "b"], for lists kept in environment variables.
export const list = (text = "") =>
  text
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

// The token comes in X-Auth-Token, because CloudFront uses Authorization to
// sign its request to the function URL.
export const tokenFrom = (event) => event.headers?.["x-auth-token"] ?? null;

/**
 * Returns verify(token), which gives the account's ID (sub), or null if the
 * token isn't valid for this site.
 *
 * issuer may list several domains, comma-separated, for one Auth0 tenant
 * that's reached through more than one. keys stands in for the tenant's
 * signing keys in tests.
 */
export function createVerifier({ issuer, audience, jwksUri, keys }) {
  const issuers = list(issuer);
  // jose skips a check whose setting is missing, so refuse to start instead.
  if (issuers.length === 0 || !audience) {
    throw new Error("createVerifier needs an issuer and an audience");
  }
  const jwks = keys ?? createRemoteJWKSet(new URL(jwksUri));

  return async function verify(token) {
    if (!token) return null;
    try {
      const { payload } = await jwtVerify(token, jwks, {
        issuer: issuers,
        audience,
        algorithms: ["RS256"],
      });
      return typeof payload.sub === "string" ? payload.sub : null;
    } catch (err) {
      console.log("token rejected:", err.code ?? err.message);
      return null;
    }
  };
}
