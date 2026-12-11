// 8x8 sprites: "#" is a filled pixel, "." is empty. Drawn in currentColor.
export const sprites: Record<string, string[]> = {
  invader: ["..#..#..", "...##...", "..####..", ".##..##.", "########", "#.####.#", "#.#..#.#", "...##..."],
  heart: [".##..##.", "########", "########", "########", ".######.", "..####..", "...##...", "........"],
  ghost: ["..####..", ".######.", "##.##.##", "##.##.##", "########", "########", "########", "#.#..#.#"],
  star: ["...##...", "...##...", "########", ".######.", "..####..", ".##..##.", ".#....#.", "........"],
  mystery: ["..####..", ".##..##.", ".....##.", "....##..", "...##...", "...##...", "........", "...##..."],
};

export const playableSprites = ["invader", "heart", "ghost", "star"];

export default function PixelSprite({ name }: { name: string }) {
  const rows = sprites[name] ?? sprites.mystery;
  return (
    <svg
      className="sprite"
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {rows.flatMap((row, y) =>
        [...row].map((c, x) =>
          c === "#" ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" /> : null,
        ),
      )}
    </svg>
  );
}
