// Gets another daily game ready, so that switching to it shows no blank page.
// Its site has to allow this one to, with the headers Supports-Loading-Mode and
// Access-Control-Allow-Origin.

const preloaded = new Set();

// url is the game's home page, ending in a slash.
export async function preloadGame(url) {
  if (preloaded.has(url)) {
    return;
  }
  preloaded.add(url);

  // Chrome and Edge load the page in the background and show it at once. There
  // is no "prefetch" rule, because Safari 27.3 can get stuck on a blank page
  // after one.
  const rules = document.createElement("script");
  rules.type = "speculationrules";
  rules.textContent = JSON.stringify({
    prerender: [{ source: "list", urls: [url] }],
  });
  document.head.append(rules);

  // Other browsers get the page's scripts and fonts into their cache, which the
  // two sites share.
  try {
    const page = await (await fetch(url)).text();
    for (const [, file] of page.matchAll(/(?:src|href)="\/(assets\/[^"]+)"/g)) {
      void fetch(url + file, { mode: "no-cors" }).catch(() => {});
    }
  } catch {
    // It's only a head start: the link works without it.
  }
}
