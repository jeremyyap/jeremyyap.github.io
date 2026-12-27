// Add a project by adding one line to `projects`.
//   url: a path on this site ("/snake/"), a full URL ("https://puzzle.jeremyy.dev"),
//        or "" to show a "coming soon" card.
export type Project = {
  title: string;
  blurb: string;
  tag: string;
  url: string;
};

export const projects: Project[] = [
  { title: "Callsign", blurb: "Give one-word clues and find your agents before the assassin finds you.", tag: "PARTY", url: "/callsign/" },
  { title: "Xword SG (wip)", blurb: "Mini crosswords with a Singapore flavour.", tag: "PUZZLE", url: "https://xword.jeremyy.dev" },
  { title: "Noted with Thanks (demo)", blurb: "A bullet hell in a Singapore office. Every shot you fire comes back as pushback.", tag: "ARCADE", url: "/noted-with-thanks/" },
  { title: "Cryptic SG (wip)", blurb: "A cryptic clue a day with a local twist, and hints when you're stuck.", tag: "PUZZLE", url: "https://cryptic.jeremyy.dev" },
  { title: "", blurb: "Still in the workshop.", tag: "SOON", url: "" },
];

export type SocialLink = { label: string; url: string };

export const socials: SocialLink[] = [
  { label: "GitHub", url: "https://github.com/jeremyyap" },
  { label: "LinkedIn", url: "https://www.linkedin.com/in/jeremy-yap" },
  { label: "Instagram", url: "https://www.instagram.com/jeremyy.dev" },
];
