import { describe, expect, it } from "vitest";
import { isYouTubeEmbedUrl } from "./trailerUrl";
import { localTicketQr } from "./ticketQr";

describe("untrusted media and ticket payloads", () => {
  it.each([
    "https://evil.example/youtube.com/embed/abc",
    "https://youtube.com.evil.example/embed/abc",
    "https://youtube.com@evil.example/embed/abc",
    "http://youtube.com/embed/abc",
    "javascript:alert('youtube.com/embed/abc')",
    "https://youtube.com:8443/embed/abc",
  ])("rejects spoofed YouTube embed %s", url => {
    expect(isYouTubeEmbedUrl(url)).toBe(false);
  });
  it.each(["https://www.youtube.com/embed/abc_123", "https://www.youtube-nocookie.com/embed/abc-123?autoplay=1"])("allows real embed %s", url => {
    expect(isYouTubeEmbedUrl(url)).toBe(true);
  });
  it("encodes ticket credentials in a local image without inserting raw markup", () => {
    const payload = '<script>alert("ticket-secret")</script>';
    const source = localTicketQr(payload);
    expect(source).toMatch(/^data:image\/svg\+xml,/);
    const svg = decodeURIComponent(source.split(",")[1]);
    expect(svg).not.toContain(payload);
    expect(svg).not.toContain("ticket-secret");
    expect(svg).not.toContain("<script");
    expect(localTicketQr("different-ticket")).not.toBe(source);
  });
});
