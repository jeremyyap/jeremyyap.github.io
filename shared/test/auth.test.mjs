import assert from "node:assert/strict";
import { before, test } from "node:test";
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from "jose";
import { createVerifier, list, tokenFrom } from "../lambda/auth.mjs";

const NEW = "https://login.example.com/";
const OLD = "https://tenant.example.com/";
const SITE = "https://api.site.example.com";
let signingKey;
let verify;

before(async () => {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  signingKey = privateKey;
  const keys = createLocalJWKSet({ keys: [await exportJWK(publicKey)] });
  verify = createVerifier({ issuer: `${NEW}, ${OLD}`, audience: SITE, keys });
});

const token = ({
  issuer = NEW,
  audience = SITE,
  expires = "1h",
  key = signingKey,
} = {}) =>
  new SignJWT({})
    .setProtectedHeader({ alg: "RS256" })
    .setSubject("google-oauth2|1")
    .setIssuer(issuer)
    .setAudience(audience)
    .setExpirationTime(expires)
    .sign(key);

test("a valid token from either domain gives the account's ID", async () => {
  assert.equal(await verify(await token()), "google-oauth2|1");
  assert.equal(await verify(await token({ issuer: OLD })), "google-oauth2|1");
});

test("tokens for another site, issuer or time are refused", async () => {
  const other = "https://other.example.com/";
  assert.equal(await verify(await token({ audience: other })), null);
  assert.equal(await verify(await token({ issuer: other })), null);
  assert.equal(await verify(await token({ expires: "-1h" })), null);
});

test("a token signed with another key is refused", async () => {
  const { privateKey } = await generateKeyPair("RS256");
  assert.equal(await verify(await token({ key: privateKey })), null);
});

test("a missing or malformed token is refused", async () => {
  assert.equal(await verify(null), null);
  assert.equal(await verify("nonsense"), null);
});

test("missing settings stop it, rather than skip a check", () => {
  const jwksUri = "https://x.example/jwks";
  assert.throws(() => createVerifier({ issuer: "", audience: SITE, jwksUri }));
  assert.throws(() => createVerifier({ issuer: NEW, jwksUri }));
});

test("reads the token header and comma-separated lists", () => {
  assert.equal(tokenFrom({ headers: { "x-auth-token": "t" } }), "t");
  assert.equal(tokenFrom({}), null);
  assert.deepEqual(list(" a, b,,"), ["a", "b"]);
  assert.deepEqual(list(), []);
});
