import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Download, MapPin, QrCode } from "lucide-react";
import { toast } from "sonner";
import { api, downloadAuthenticatedFile, getApiErrorMessage } from "../api/apiClient";
import type { UserBookingItem } from "./ProfilePage";

const posterUrl = (path?: string) => {
  if (!path) return undefined;
  return path.startsWith("http") ? path : `https://image.tmdb.org/t/p/w300${path}`;
};

export const BookingDetailsPage: React.FC = () => {
  const { bookingId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [booking, setBooking] = useState<UserBookingItem | null>((location.state as { booking?: UserBookingItem } | null)?.booking || null);
  const [loading, setLoading] = useState(!booking);

  useEffect(() => {
    if (booking || !bookingId) return;
    api.get(`/api/bookings/${bookingId}`)
      .then((res) => setBooking(res.data))
      .catch((err) => toast.error("Unable to load booking", { description: getApiErrorMessage(err, "Booking details could not be loaded.") }))
      .finally(() => setLoading(false));
  }, [booking, bookingId]);

  const details = useMemo(() => {
    const b = booking || {};
    const seats = Array.isArray(b.seatNumbers) ? b.seatNumbers : Array.isArray(b.seats) ? b.seats : [String(b.seatNumbers || b.seats || "")].filter(Boolean);
    const id = b.bookingId || b.id || bookingId || "";
    const token = b.ticketToken || String(id);
    return {
      movie: b.movieTitle || b.movie || "Cinema Feature",
      poster: posterUrl(b.posterPath || b.poster),
      theatre: b.theatreName || b.theatre || "CineX Theatre",
      screen: b.screenName || "Screen 1",
      language: b.screeningLanguage || "",
      date: b.showDate || b.date || "Show date unavailable",
      time: b.showTime || b.time || "Showtime unavailable",
      seats,
      amount: b.totalAmount ?? b.total ?? 0,
      status: b.bookingStatus || b.status || "CONFIRMED",
      id,
      token,
      qr: b.ticketQrUrl || `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(token)}&color=0B0D12&bgcolor=FFFFFF`,
    };
  }, [booking, bookingId]);

  const download = async () => {
    try {
      const path = booking?.ticketToken ? `/api/tickets/download/${booking.ticketToken}` : `/api/tickets/download-by-booking/${details.id}`;
      await downloadAuthenticatedFile(path, `CineX-Ticket-CNX-${details.id}.pdf`);
    } catch (err) {
      toast.error("Download failed", { description: getApiErrorMessage(err, "Unable to download ticket PDF.") });
    }
  };

  if (loading) return <div className="cx-page" style={{ padding: "3rem", textAlign: "center" }}>Loading booking details…</div>;
  if (!booking && !bookingId) return <div className="cx-page" style={{ padding: "3rem", textAlign: "center" }}>Booking not found.</div>;

  return (
    <main className="cx-page" style={{ maxWidth: 920, paddingTop: "2rem", paddingBottom: "4rem" }}>
      <button type="button" className="btn-outline" onClick={() => navigate(-1)} style={{ marginBottom: "2rem" }}><ArrowLeft size={16} /> Back to bookings</button>
      <section className="cx-ticket-card" style={{ padding: "1.5rem", borderRadius: 22 }}>
        <div style={{ display: "flex", gap: "1rem", alignItems: "center", marginBottom: "1.5rem" }}>
          {details.poster && <img src={details.poster} alt={details.movie} style={{ width: 110, height: 160, objectFit: "cover", borderRadius: 12 }} />}
          <div>
            <h1 style={{ margin: 0, fontSize: "clamp(1.4rem, 3vw, 2.1rem)" }}>{details.movie}</h1>
            <p style={{ color: "var(--text2)", margin: ".5rem 0" }}>{[details.language, "3D"].filter(Boolean).join(" • ")}</p>
            <span className="ticket-status-badge">✓ {details.status}</span>
          </div>
        </div>
        <div className="cx-ticket-grid">
          <div><span>BOOKING ID</span><strong>CNX-{details.id}</strong></div>
          <div><span>DATE</span><strong>{details.date}</strong></div>
          <div><span>SHOWTIME</span><strong>{details.time}</strong></div>
          <div><span>THEATRE</span><strong><MapPin size={13} style={{ display: "inline" }} /> {details.theatre}</strong></div>
          <div><span>SCREEN</span><strong>{details.screen}</strong></div>
          <div><span>TICKETS</span><strong>{details.seats.length}</strong></div>
          <div style={{ gridColumn: "1 / -1" }}><span>SEATS</span><strong className="cx-ticket-seats">{details.seats.join(", ") || "Seat details unavailable"}</strong></div>
          <div><span>TOTAL PAID</span><strong>₹{details.amount}</strong></div>
        </div>
        <div style={{ display: "flex", justifyContent: "center", margin: "1.75rem 0" }}>
          <div style={{ background: "#fff", padding: 10, borderRadius: 12 }}><img src={details.qr} alt="Ticket QR code" style={{ width: 180, height: 180, display: "block" }} /></div>
        </div>
        <div style={{ display: "flex", gap: ".75rem", flexWrap: "wrap" }}>
          <button type="button" className="btn-primary" onClick={download}><Download size={16} /> Download ticket</button>
          <button type="button" className="btn-outline" onClick={() => toast.info("Show this QR code at the theatre entrance.")}><QrCode size={16} /> Show QR pass</button>
        </div>
      </section>
    </main>
  );
};
