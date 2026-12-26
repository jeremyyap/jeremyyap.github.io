// Asks a site's API who is logged in, and whether they're one of its editors.

import { useEffect, useState } from "react";
import { ApiError } from "./request.mjs";

// getMe must keep its identity between renders, or it's called on each one.
export function useAccess(signedIn, getMe) {
  const [me, setMe] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!signedIn) return;
    let current = true;
    getMe().then(
      (result) => current && setMe(result),
      (e) =>
        current &&
        setError(e instanceof ApiError ? e.message : "Can't reach the site."),
    );
    return () => {
      current = false;
    };
  }, [signedIn, getMe]);

  return { me, error };
}
