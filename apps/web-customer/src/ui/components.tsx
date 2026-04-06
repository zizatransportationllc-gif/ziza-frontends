import React, { useMemo } from "react";
import Button from "@shared/ui/Button";

export const TRIP_ORDER = ["REQUESTED", "ASSIGNED", "ARRIVED", "STARTED", "COMPLETED"];

export function formatMoney(currency: string | undefined, amount: number | null | undefined) {
  const safeCurrency = currency || "USD";
  const safeAmount = Number(amount || 0);
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: safeCurrency }).format(safeAmount);
  } catch {
    return `${safeCurrency} ${safeAmount.toFixed(2)}`;
  }
}

export function initials(value: string | undefined) {
  const source = (value || "Ziza Rider").trim();
  const parts = source.split(/\s+/).slice(0, 2);
  return parts.map((x) => x[0]?.toUpperCase() || "").join("") || "ZR";
}

export function statusLabel(status?: string) {
  return status || "REQUESTED";
}

export function statusTone(status?: string) {
  switch (status) {
    case "COMPLETED":
      return "success";
    case "CANCELED":
      return "warning";
    case "STARTED":
      return "accent";
    default:
      return "neutral";
  }
}

export function tripHeadline(status?: string) {
  switch (status) {
    case "REQUESTED": return "Looking for a driver";
    case "ASSIGNED": return "Driver assigned";
    case "ARRIVED": return "Driver arrived at pickup";
    case "STARTED": return "On the way";
    case "COMPLETED": return "Trip completed";
    case "CANCELED": return "Trip canceled";
    default: return "Trip in progress";
  }
}

export function MorphingTripStepper({ current }: { current?: string }) {
  const activeIndex = Math.max(0, TRIP_ORDER.indexOf(current || "REQUESTED"));
  return (
    <div className="tripStepper" aria-label="Trip workflow">
      <div className="tripStepperRail" />
      <div className="tripStepperProgress" style={{ width: `${(activeIndex / (TRIP_ORDER.length - 1)) * 100}%` }} />
      <div className="tripStepperItems">
        {TRIP_ORDER.map((step, index) => {
          const active = index <= activeIndex;
          const currentStep = index === activeIndex;
          return (
            <div key={step} className={`tripStep ${active ? "is-active" : ""} ${currentStep ? "is-current" : ""}`}>
              <div className="tripStepDot" />
              <div className="tripStepLabel">{step}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CustomerHeader({ username }: { username?: string }) {
  return (
    <div className="zHeader glassCard">
      <div className="zHeaderBrand">
        <div className="zLogoMark">
          <span />
          <span />
          <span />
        </div>
        <div>
          <div className="zHeaderTitle">Ziza Transportation</div>
          <div className="zHeaderSub">Customer application</div>
        </div>
      </div>

      <div className="zAvatarWrap">
        <div className="zAvatar">{initials(username)}</div>
      </div>
    </div>
  );
}

export function LiveTripMap({
  pickup,
  dropoff,
  status,
  autoRefresh,
  lastUpdated,
}: {
  pickup?: { lat: number; lng: number };
  dropoff?: { lat: number; lng: number };
  status?: string;
  autoRefresh: boolean;
  lastUpdated?: Date | null;
}) {
  const center = useMemo(() => {
    if (pickup && dropoff) return { lat: (pickup.lat + dropoff.lat) / 2, lng: (pickup.lng + dropoff.lng) / 2 };
    return pickup || dropoff || { lat: 40.7357, lng: -74.1724 };
  }, [pickup, dropoff]);

  const bbox = useMemo(() => {
    if (!pickup || !dropoff) return undefined;
    const minLat = Math.min(pickup.lat, dropoff.lat);
    const maxLat = Math.max(pickup.lat, dropoff.lat);
    const minLng = Math.min(pickup.lng, dropoff.lng);
    const maxLng = Math.max(pickup.lng, dropoff.lng);
    const padLat = Math.max((maxLat - minLat) * 0.35, 0.01);
    const padLng = Math.max((maxLng - minLng) * 0.35, 0.01);
    return [minLng - padLng, minLat - padLat, maxLng + padLng, maxLat + padLat];
  }, [pickup, dropoff]);

  const mapSrc = useMemo(() => {
    const params: string[] = ["layer=mapnik"];
    if (bbox) {
      params.push(`bbox=${bbox[0].toFixed(6)}%2C${bbox[1].toFixed(6)}%2C${bbox[2].toFixed(6)}%2C${bbox[3].toFixed(6)}`);
    }
    params.push(`marker=${center.lat.toFixed(6)}%2C${center.lng.toFixed(6)}`);
    return `https://www.openstreetmap.org/export/embed.html?${params.join("&")}`;
  }, [bbox, center]);

  const driverProgress = useMemo(() => {
    switch (status) {
      case "REQUESTED": return { x: 16, y: 68, label: "Searching" };
      case "ASSIGNED": return { x: 28, y: 54, label: "Driver approaching" };
      case "ARRIVED": return { x: 22, y: 50, label: "Driver at pickup" };
      case "STARTED": return { x: 54, y: 50, label: "Trip started" };
      case "COMPLETED": return { x: 78, y: 50, label: "Destination reached" };
      default: return { x: 16, y: 68, label: "Trip idle" };
    }
  }, [status]);

  return (
    <div className="mapCard glassCard">
      <div className="mapCardHeader">
        <div>
          <div className="sectionTitle">Live route</div>
          <div className="sectionSub">OpenStreetMap embed + customer live state overlay</div>
        </div>
        <div className="mapPills">
          <span className={`softPill ${autoRefresh ? "is-live" : ""}`}>{autoRefresh ? "Auto refresh ON" : "Manual refresh"}</span>
          <span className="softPill">{lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Waiting for sync"}</span>
        </div>
      </div>

      <div className="mapFrameShell">
        <iframe title="ziza-live-map" src={mapSrc} loading="lazy" className="mapFrame" />
        <div className="mapOverlay" aria-hidden="true">
          <div className="mapRouteGhost" />
          <div className="mapPin pickupPin" style={{ left: "20%", top: "50%" }}>
            <span className="mapPinCore" />
            <span className="mapPinText">Pickup</span>
          </div>
          <div className="mapPin dropoffPin" style={{ left: "80%", top: "50%" }}>
            <span className="mapPinCore" />
            <span className="mapPinText">Dropoff</span>
          </div>
          <div className="driverMarker morphing" style={{ left: `${driverProgress.x}%`, top: `${driverProgress.y}%` }}>
            <span className="driverMarkerCore" />
            <span className="driverMarkerPulse" />
            <span className="driverMarkerLabel">{driverProgress.label}</span>
          </div>
        </div>
      </div>

      <div className="mapStatsGrid">
        <div className="miniMetric">
          <span className="miniMetricLabel">Pickup</span>
          <strong>{pickup ? `${pickup.lat.toFixed(4)}, ${pickup.lng.toFixed(4)}` : "Pending"}</strong>
        </div>
        <div className="miniMetric">
          <span className="miniMetricLabel">Dropoff</span>
          <strong>{dropoff ? `${dropoff.lat.toFixed(4)}, ${dropoff.lng.toFixed(4)}` : "Pending"}</strong>
        </div>
      </div>
    </div>
  );
}

export function OngoingTripCard({
  trip,
  onCancel,
  onRefresh,
  busy,
}: {
  trip: any;
  onCancel: () => void | Promise<void>;
  onRefresh: () => void | Promise<void>;
  busy?: boolean;
}) {
  const driverName = trip?.driver?.name || (trip?.driverUserId ? `Driver ${String(trip.driverUserId).slice(0, 6)}` : "Searching…");
  const carText = trip?.driver?.car || "Toyota Prius • ABC 1234";
  const etaText = trip?.status === "REQUESTED" ? "Matching soon" : trip?.status === "ASSIGNED" ? "ETA 8 mins" : trip?.status === "ARRIVED" ? "At pickup point" : trip?.status === "STARTED" ? "On the way" : "Trip updated";

  return (
    <div className="heroTripCard glassCard">
      <div className="heroTripTop">
        <div>
          <div className="sectionTitle">Ongoing Trip</div>
          <div className="sectionSub">{tripHeadline(trip?.status)}</div>
        </div>
        <div className={`stateBadge tone-${statusTone(trip?.status)}`}>{statusLabel(trip?.status)}</div>
      </div>

      <MorphingTripStepper current={trip?.status} />

      <div className="driverPanel">
        <div className="driverAvatar">{initials(driverName)}</div>
        <div className="driverMeta">
          <div className="driverName">Driver: {driverName}</div>
          <div className="driverSub">{carText}</div>
          <div className="driverSub">{etaText}</div>
        </div>
      </div>

      <div className="heroTripActions">
        <Button onClick={onRefresh} disabled={busy}>Refresh trip</Button>
        {(trip?.status === "REQUESTED" || trip?.status === "ASSIGNED") && (
          <Button variant="primary" onClick={onCancel} disabled={busy}>Cancel Trip</Button>
        )}
      </div>
    </div>
  );
}

export function TripHistoryCard({ items }: { items: any[] }) {
  return (
    <div className="historyCard glassCard">
      <div className="sectionTitle">Trip History</div>
      <div className="historyList">
        {items.length === 0 && <div className="historyEmpty">No trips yet.</div>}
        {items.map((item) => (
          <div key={item.tripId || item.id} className="historyItem">
            <div className={`historyIcon tone-${statusTone(item.status)}`} />
            <div className="historyMain">
              <div className="historyTitle"><strong>{statusLabel(item.status)}</strong> — {item.destinationLabel || item.destination || "Destination"}</div>
              <div className="historySub">{formatMoney(item.currency || "USD", item.final_price ?? item.estimated_price ?? 0)}</div>
            </div>
            <div className="historyTime">{item.created_at ? new Date(item.created_at).toLocaleString() : "—"}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TripPaymentCard({
  trip,
  tip,
  setTip,
  onComplete,
  onPay,
  busy,
  paymentStatus,
}: {
  trip: any;
  tip: number;
  setTip: (value: number) => void;
  onComplete: () => void | Promise<void>;
  onPay: () => void | Promise<void>;
  busy?: boolean;
  paymentStatus?: string;
}) {
  const status = trip?.status;
  const amount = Number(trip?.final_price ?? trip?.estimated_price ?? 0);
  const total = amount + Number(tip || 0);
  const presets = [0, 2, 5, 10];

  return (
    <div className="paymentShell">
      <div className="paymentCard glassCard">
        <div className="sectionTitle">Trip Completed</div>
        <div className="sectionSub">Confirm arrival, add a tip, then capture payment.</div>

        <div className="paymentMessage">Great, you've arrived!</div>
        <div className="paymentAmount">Total Price: {formatMoney(trip?.currency, total)}</div>

        <div className="tipGrid">
          {presets.map((value) => (
            <button key={value} className={`tipChip ${tip === value ? "is-selected" : ""}`} onClick={() => setTip(value)}>
              {value === 0 ? "No Tip" : `+$${value}`}
            </button>
          ))}
        </div>

        <div className="paymentActions">
          <Button variant="primary" onClick={onComplete} disabled={busy || status !== "STARTED"}>Confirm arrival</Button>
          <Button variant="primary" onClick={onPay} disabled={busy || status !== "COMPLETED" || paymentStatus === "CAPTURED"}>
            {paymentStatus === "CAPTURED" ? "Payment captured" : `Confirm & Pay ${formatMoney(trip?.currency, total)}`}
          </Button>
        </div>
      </div>

      <div className="receiptCard glassCard">
        <div className="receiptCarArt">
          <div className="carBody" />
          <div className="carShadow" />
        </div>
        <div className="receiptStats">
          <div className="receiptKpis">
            <span>32°</span>
            <span>🚕</span>
            <span>$17</span>
          </div>
          <div className="receiptStars">★★★★★</div>
        </div>
      </div>
    </div>
  );
}
