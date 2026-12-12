import { create } from "qrcode";

/** Generate locally: ticket credentials must never enter a third-party URL. */
export function localTicketQr(value: string): string {
  const { modules } = create(value || " ", { errorCorrectionLevel: "M" });
  const size = modules.size;
  const cells: string[] = [];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (modules.get(row, col)) cells.push(`M${col + 4} ${row + 4}h1v1h-1z`);
    }
  }
  // Only numeric coordinates enter markup; the input is encoded by the QR library.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size + 8} ${size + 8}" shape-rendering="crispEdges"><path fill="white" d="M0 0h${size + 8}v${size + 8}H0z"/><path fill="#0B0D12" d="${cells.join("")}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
