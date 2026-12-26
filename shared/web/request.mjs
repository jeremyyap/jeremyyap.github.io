// Calls from a page to its own API, a Lambda behind CloudFront.

export class ApiError extends Error {
  constructor(status, message, errors = []) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export async function sha256Hex(text) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

// The Auth0 access token goes in X-Auth-Token, because CloudFront uses
// Authorization to sign its own requests.
export const createRequest =
  (baseUrl, getToken) => async (method, path, body) => {
    const token = await getToken();
    if (!token) {
      throw new ApiError(401, "Log in first.");
    }
    const headers = { Accept: "application/json", "X-Auth-Token": token };
    let text;
    if (body !== undefined) {
      text = JSON.stringify(body);
      headers["Content-Type"] = "application/json";
      // CloudFront signs requests to the function URL and needs the hash.
      headers["x-amz-content-sha256"] = await sha256Hex(text);
    }
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: text,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new ApiError(
        response.status,
        data.error ?? `The request failed (${response.status}).`,
        data.errors ?? [],
      );
    }
    return data;
  };
