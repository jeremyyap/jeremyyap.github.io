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
  { title: "Codenames", blurb: "Give one-word clues and find your agents before the assassin finds you.", tag: "PARTY", url: "/codenames/" },
  { title: "", blurb: "Insert coin to continue.", tag: "SOON", url: "" },
  { title: "", blurb: "Still in the workshop.", tag: "SOON", url: "" },
];

export type SocialLink = { label: string; url: string };

export const socials: SocialLink[] = [
  { label: "GitHub", url: "https://github.com/jeremyyap" },
];
