const theatreLogoEntries: Array<[string, string]> = [
  ["pvr", "/theatre-logos/pvr.svg"],
  ["inox", "/theatre-logos/inox.svg"],
  ["galaxy", "/theatre-logos/galaxy.svg"],
  ["sri vishnu", "/theatre-logos/vishnu.svg"],
  ["vishnu", "/theatre-logos/vishnu.svg"],
];

export function getTheatreLogo(theatreName?: string): string {
  const normalized = (theatreName || "").toLowerCase();
  return theatreLogoEntries.find(([name]) => normalized.includes(name))?.[1] || "/theatre-logos/cinema.svg";
}
