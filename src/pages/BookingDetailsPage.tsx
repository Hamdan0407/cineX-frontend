import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { Check, Download, MapPin, Sparkles } from "lucide-react";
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
  const [booking, setBooking] = useState<UserBookingItem | null>((location.state as { booking?: UserBookingItem } | null)?.booking || null);
  const [loading, setLoading] = useState(!booking);
  const [ticketReady, setTicketReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setTicketReady(true), 2500);
    return () => window.clearTimeout(timer);
  }, []);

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

  const formattedDate = useMemo(() => {
    const parsed = new Date(details.date);
    return Number.isNaN(parsed.getTime()) ? details.date : parsed.toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "short" });
  }, [details.date]);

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
    <main className="district-booking-page">
      <div className="district-booking-content">
        <div className={`district-confirmed-icon${ticketReady ? " is-ready" : ""}`} aria-label={ticketReady ? "Booking confirmed" : "Creating ticket"}>
          {ticketReady ? <Check className="district-confirmed-check" size={30} strokeWidth={3} /> : <Sparkles className="district-ticket-spinner" size={32} strokeWidth={2.5} />}
        </div>
        <h1>{ticketReady ? "Booking confirmed" : "Preparing your ticket…"}</h1>
        <section className="district-movie-heading">
          {details.poster && <img src={details.poster} alt={details.movie} />}
          <div><h2>{details.movie}</h2><p>{[details.language || "English", "3D", "UA16+"].join("  |  ")}</p></div>
        </section>
        <section className="district-booking-card">
          <p>Booking ID: {details.id}</p><p>Booking code: {details.token}</p>
          <h3>{formattedDate} <span>|</span> {details.time}</h3>
          <div className="district-ticket-row"><img src={details.qr} alt="Ticket QR code" /><div><strong>{details.screen.toUpperCase()}</strong><span>{details.seats.length} {details.seats.length === 1 ? "ticket" : "tickets"}</span><span>{details.seats.join(", ")}</span></div></div>
          <div className="district-theatre"><MapPin size={17} /> {details.theatre}</div>
        </section>
        <button type="button" className="district-download" onClick={download}><Download size={21} /> Download ticket</button>
      </div>
    </main>
  );
};
