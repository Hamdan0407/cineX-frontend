import { Fragment, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactElement } from "react";
import { TransformComponent, TransformWrapper, type ReactZoomPanPinchRef } from "react-zoom-pan-pinch";

export type ShowSeat = {
  seatId: number;
  seatNumber: string;
  seatType: string;
  status: "AVAILABLE" | "BOOKED";
  price: number;
  rowLabel?: string;
  rowIndex?: number;
  columnIndex?: number;
  wheelchairAccessible?: boolean;
};

type SeatMapProps = {
  seats: ShowSeat[];
  selectedSeatIds: Set<number>;
  liveSeatStatus: Record<string, { status: "HELD" | "BOOKED" | "AVAILABLE"; userId?: string }>;
  currentUserId?: string;
  onToggleSeat: (seatNumber: string, price: number, seatId: number) => void;
};

function seatLabel(seatNumber: string): string {
  const match = seatNumber.match(/\d+$/);
  return match ? match[0] : seatNumber;
}

// eslint-disable-next-line react-refresh/only-export-components
export function rowKeyForSeat(seat: ShowSeat): string {
  if (seat.rowLabel) return seat.rowLabel;
  const fromNumber = seat.seatNumber.match(/^[A-Za-z]+/)?.[0];
  if (fromNumber) return fromNumber.toUpperCase();
  if (seat.rowIndex != null) return String.fromCharCode(65 + seat.rowIndex);
  return "Row";
}

function categoryTitle(seatType?: string): string {
  const upper = (seatType || "CLASSIC").toUpperCase();
  if (upper === "VIP" || upper === "ROYALE" || upper === "PREMIUM") return "PREMIUM";
  if (upper === "EXECUTIVE" || upper === "CLUB") return "CLUB";
  return "CLASSIC";
}

function seatTypeClass(seatType?: string): string {
  const upper = (seatType || "CLASSIC").toUpperCase();
  if (upper === "VIP" || upper === "ROYALE" || upper === "PREMIUM") return "seat-vip";
  if (upper === "EXECUTIVE" || upper === "CLUB") return "seat-exec";
  return "seat-std";
}

export function SeatMap({
  seats,
  selectedSeatIds,
  liveSeatStatus,
  currentUserId,
  onToggleSeat,
}: SeatMapProps) {
  const transformRef = useRef<ReactZoomPanPinchRef | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const movedRef = useRef(false);
  const [transformState, setTransformState] = useState({ scale: 1, positionX: 0, positionY: 0 });
  const [mapSize, setMapSize] = useState({ width: 1, height: 1 });
  const [viewportSize, setViewportSize] = useState({ width: 1, height: 1 });

  const rowsMap = new Map<string, ShowSeat[]>();
  for (const seat of seats) {
    const label = seat.rowLabel || seat.seatNumber.replace(/\d+$/, "") || "A";
    const list = rowsMap.get(label) || [];
    list.push(seat);
    rowsMap.set(label, list);
  }

  const sortedRows = [...rowsMap.entries()].sort((a, b) => {
    const ai = a[1][0]?.rowIndex;
    const bi = b[1][0]?.rowIndex;
    if (ai != null && bi != null && ai !== bi) return ai - bi;
    return a[0].localeCompare(b[0]);
  });

  useEffect(() => {
    const updateSize = () => {
      if (contentRef.current) setMapSize({ width: contentRef.current.offsetWidth || 1, height: contentRef.current.offsetHeight || 1 });
      if (viewportRef.current) setViewportSize({ width: viewportRef.current.clientWidth || 1, height: viewportRef.current.clientHeight || 1 });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    if (contentRef.current) observer.observe(contentRef.current);
    if (viewportRef.current) observer.observe(viewportRef.current);
    return () => observer.disconnect();
  }, [seats.length]);

  const viewportWidth = viewportSize.width;
  const viewportHeight = viewportSize.height;
  const visibleWidthPct = Math.min(100, (viewportWidth / (mapSize.width * transformState.scale)) * 100);
  const visibleHeightPct = Math.min(100, (viewportHeight / (mapSize.height * transformState.scale)) * 100);
  const leftPct = Math.min(100 - visibleWidthPct, Math.max(0, (-transformState.positionX / (mapSize.width * transformState.scale)) * 100));
  const topPct = Math.min(100 - visibleHeightPct, Math.max(0, (-transformState.positionY / (mapSize.height * transformState.scale)) * 100));

  const moveFromMinimap = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const targetX = ((e.clientX - rect.left) / rect.width) * mapSize.width * transformState.scale;
    const targetY = ((e.clientY - rect.top) / rect.height) * mapSize.height * transformState.scale;
    const nextX = viewportWidth / 2 - targetX;
    const nextY = viewportHeight / 2 - targetY;
    transformRef.current?.setTransform(nextX, nextY, transformState.scale, 120);
  };

  return (
    <div
      ref={viewportRef}
      className="cx-seat-map-viewport"
      onPointerDown={(e) => {
        pointerStartRef.current = { x: e.clientX, y: e.clientY };
        movedRef.current = false;
      }}
      onPointerMove={(e) => {
        if (pointerStartRef.current && (Math.abs(e.clientX - pointerStartRef.current.x) > 8 || Math.abs(e.clientY - pointerStartRef.current.y) > 8)) movedRef.current = true;
      }}
      onPointerUp={() => {
        // Do not let a previous pan gesture suppress the next seat click.
        pointerStartRef.current = null;
        movedRef.current = false;
      }}
      onPointerCancel={() => {
        pointerStartRef.current = null;
        movedRef.current = false;
      }}
    >
      <div className="cx-seat-minimap" aria-label="Auditorium navigator" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); moveFromMinimap(e); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) moveFromMinimap(e); }}>
        <div className="cx-seat-minimap-screen" />
        <div className="cx-seat-minimap-seats" aria-hidden="true">
          {seats.map((seat) => {
            const row = seat.rowIndex ?? sortedRows.findIndex(([label]) => label === (seat.rowLabel || seat.seatNumber.replace(/\d+$/, "")));
            const col = seat.columnIndex ?? Number(seat.seatNumber.match(/\d+$/)?.[0] || 0);
            const maxCols = Math.max(1, ...seats.map((s) => s.columnIndex ?? Number(s.seatNumber.match(/\d+$/)?.[0] || 0)));
            return <span key={seat.seatId} className={`cx-seat-minimap-dot ${selectedSeatIds.has(seat.seatId) ? "selected" : ""}`} style={{ left: `${(col / maxCols) * 88 + 6}%`, top: `${((row + 1) / Math.max(1, sortedRows.length + 1)) * 82 + 8}%` }} />;
          })}
        </div>
        <div className="cx-seat-minimap-viewport" style={{ width: `${visibleWidthPct}%`, height: `${visibleHeightPct}%`, left: `${leftPct}%`, top: `${topPct}%` }} />
      </div>

      <TransformWrapper
        ref={transformRef}
        initialScale={1}
        minScale={1}
        maxScale={3.5}
        centerOnInit
        limitToBounds
        wheel={{ step: 0.12, activationKeys: [] }}
        pinch={{ step: 3 }}
        doubleClick={{ mode: "zoomIn", step: 1.6, animationType: "easeOut" }}
        panning={{ velocityDisabled: false }}
        onTransform={(_ref, state) => {
          setTransformState({
            scale: state.scale,
            positionX: state.positionX,
            positionY: state.positionY,
          });
        }}
      >
        <TransformComponent
          wrapperStyle={{ width: "100%", height: "100%", overflow: "visible", touchAction: "none" }}
          contentStyle={{ width: "100%", display: "flex", justifyContent: "center" }}
        >
          <div ref={contentRef} className="cx-seat-map">
            {sortedRows.map(([rowLabel, rowSeats], rowIndex) => {
              const sorted = [...rowSeats].sort((a, b) => {
                const ac = a.columnIndex ?? 0;
                const bc = b.columnIndex ?? 0;
                if (ac !== bc) return ac - bc;
                return a.seatNumber.localeCompare(b.seatNumber, undefined, { numeric: true });
              });
              const category = categoryTitle(sorted.find((s) => !s.wheelchairAccessible)?.seatType || sorted[0]?.seatType);
              const previousCategory = rowIndex === 0 ? undefined : categoryTitle(sortedRows[rowIndex - 1]?.[1].find((s) => !s.wheelchairAccessible)?.seatType || sortedRows[rowIndex - 1]?.[1][0]?.seatType);
              const showTier = category !== previousCategory;
              let prevCol = Number.NaN;

              return (
                <Fragment key={rowLabel}>
                  {showTier && <div className="cx-seat-tier-title">{category}</div>}
                  <div className="seat-row">
                    <div className="row-label">{rowLabel}</div>
                    <div className="seats-group">
                      {sorted.map((seat, idx) => {
                        // Older websocket/REST payloads used the numeric seat id,
                        // while the initial map uses the human-readable number.
                        // Accept both keys so held/booked updates cannot be bypassed.
                        const live = liveSeatStatus[String(seat.seatId)] || liveSeatStatus[seat.seatNumber];
                        const isBooked = seat.status === "BOOKED" || live?.status === "BOOKED";
                        const isHeld = live?.status === "HELD" && live.userId !== currentUserId;
                        const isSelected = selectedSeatIds.has(seat.seatId);
                        const disabled = isBooked || isHeld;
                        const typeClass = seat.wheelchairAccessible ? "seat-wheelchair" : seatTypeClass(seat.seatType);
                        const col = seat.columnIndex ?? idx + 1;
                        const hasAisleGap = !Number.isNaN(prevCol) && col - prevCol > 1;
                        prevCol = col;

                        const elements: ReactElement[] = [];
                        if (hasAisleGap) {
                          elements.push(<span key={`aisle-${seat.seatId}`} className="seat-aisle" aria-hidden="true" />);
                        }
                        elements.push(
                          <button
                            key={seat.seatId}
                            type="button"
                            disabled={disabled}
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              pointerStartRef.current = { x: e.clientX, y: e.clientY };
                              movedRef.current = false;
                            }}
                            onPointerUp={(e) => e.stopPropagation()}
                            onPointerCancel={() => {
                              pointerStartRef.current = null;
                              movedRef.current = false;
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (pointerStartRef.current) {
                                const dx = Math.abs(e.clientX - pointerStartRef.current.x);
                                const dy = Math.abs(e.clientY - pointerStartRef.current.y);
                                if (dx > 8 || dy > 8 || movedRef.current) {
                                  pointerStartRef.current = null;
                                  movedRef.current = false;
                                  return;
                                }
                              }
                              pointerStartRef.current = null;
                              movedRef.current = false;
                              onToggleSeat(seat.seatNumber, seat.price, seat.seatId);
                            }}
                            title={`${seat.seatNumber} · ${seat.seatType} · ₹${seat.price}`}
                            aria-label={`Seat ${seat.seatNumber}, ${seat.seatType}, ₹${seat.price}, ${isBooked ? "booked" : isHeld ? "held" : isSelected ? "selected" : "available"}`}
                            className={`seat-btn ${typeClass} ${isBooked ? "booked" : ""} ${isHeld && !isBooked ? "held" : ""} ${isSelected ? "selected" : ""}`}
                          >
                            {seat.wheelchairAccessible ? "♿" : seatLabel(seat.seatNumber)}
                          </button>,
                        );
                        return <Fragment key={seat.seatId}>{elements}</Fragment>;
                      })}
                    </div>
                    <div className="row-label">{rowLabel}</div>
                  </div>
                </Fragment>
              );
            })}
          </div>
        </TransformComponent>
      </TransformWrapper>
    </div>
  );
}
