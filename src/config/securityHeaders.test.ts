import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

describe("hosting security configuration", () => {
  const vercel = JSON.parse(readFileSync("vercel.json", "utf8"));
  const nginx = readFileSync("nginx.conf", "utf8");
  const headers = vercel.headers[0].headers as { key: string; value: string }[];

  it("keeps Vercel and Nginx security policies identical", () => {
    expect(vercel.headers[0].source).toBe("/(.*)");
    for (const { key, value } of headers) {
      expect(nginx).toContain(`add_header ${key} "${value}" always;`);
    }
  });
  it("enforces object, base, and framing restrictions while staging script enforcement", () => {
    const enforced = headers.find(h => h.key === "Content-Security-Policy")!.value;
    expect(enforced).toContain("object-src 'none'");
    expect(enforced).toContain("base-uri 'self'");
    expect(enforced).toContain("frame-ancestors 'self'");
    const candidate = headers.find(h => h.key === "Content-Security-Policy-Report-Only")!.value;
    expect(candidate).toContain("script-src 'self'");
    expect(candidate).not.toContain("'unsafe-eval'");
    expect(candidate.split("script-src ")[1].split(";")[0]).not.toContain("'unsafe-inline'");
  });
  it("does not mask server security headers inside the static asset location", () => {
    const assetLocation = nginx.match(/location ~\*[^]*?\n {4}}/)?.[0];
    expect(assetLocation).toBeTruthy();
    expect(assetLocation).not.toMatch(/^\s*add_header /m);
  });
  it("has no external QR generation endpoint in ticket views", () => {
    for (const file of ["src/App.tsx", "src/pages/ProfilePage.tsx", "src/pages/BookingDetailsPage.tsx"]) {
      expect(readFileSync(file, "utf8")).not.toContain("api.qrserver.com");
    }
  });
});
