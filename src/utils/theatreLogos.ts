const theatreLogoEntries: Array<[string, string]> = [
  ["pvr", "/theatre-logos/pvr.png"],
  ["inox", "/theatre-logos/inox.png"],
  ["cinepolis", "/theatre-logos/cinepolis.png"],
  ["miraj", "/theatre-logos/miraj-cinemas.png"],
  ["carnival", "/theatre-logos/carnival-cinemas.png"],
  ["mukta", "/theatre-logos/mukta-a2.png"],
  ["asian", "/theatre-logos/asian-cinemas.png"],
  ["spi", "/theatre-logos/spi-cinemas.png"],
  ["rajhans", "/theatre-logos/rajhans-cinemas.png"],
  ["wave", "/theatre-logos/wave-cinemas.png"],
  ["b18", "/theatre-logos/b18-cinemas.png"],
  ["1 cinemas", "/theatre-logos/1-cinemas.png"],
  ["galaxy", "/theatre-logos/galaxy-cinemas.png"],
  ["sri vishnu", "/theatre-logos/sri-vishnu-cinemas.png"],
  ["vishnu", "/theatre-logos/sri-vishnu-cinemas.png"],
];

export function getTheatreLogo(theatreName?: string): string {
  const normalized = (theatreName || "").toLowerCase();
  return theatreLogoEntries.find(([name]) => normalized.includes(name))?.[1] || "/theatre-logos/cinema.svg";
}
