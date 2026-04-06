import React, { useEffect, useMemo, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { apiFetch } from "../../api";
import { keycloak, login } from "../../keycloak";
import { useToast } from "@shared/ui/Toast";
import ErrorBanner from "@shared/ui/ErrorBanner";
import Loader from "@shared/ui/Loader";
import Button from "@shared/ui/Button";
import {
  CustomerHeader,
  LiveTripMap,
  MorphingTripStepper,
  formatMoney,
  statusTone,
  tripHeadline,
} from "../components";

const ORDER = ["REQUESTED", "ASSIGNED", "ARRIVED", "STARTED", "COMPLETED", "CANCELED"];

function canCancel(status?: string) {
  return status === "REQUESTED" || status === "ASSIGNED";
}

function canPay(status?: string) {
  return status === "COMPLETED";
}

export default function Track() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [trip, setTrip] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [receipt, setReceipt] = useState<any>(null);
  const [auto, setAuto] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [tipAmount, setTipAmount] = useState("2");

  async function load() {
    if (!tripId) return;
    setErr("");
    if (!keycloak.authenticated) {
      setErr("Login required.");
      return;
    }
    setBusy(true);
    try {
      const t = await apiFetch<any>(`/v1/customer/trips/${tripId}`, { method: "GET" });
      setTrip(t);
      const ev = await apiFetch<any>(`/v1/customer/trips/${tripId}/events?limit=500`, { method: "GET" });
      setEvents(ev.items || []);
      if (t.status === "COMPLETED") {
        try {
          const r = await apiFetch<any>(`/v1/customer/trips/${tripId}/receipt`, { method: "GET" });
          setReceipt(r);
        } catch {
          setReceipt(null);
        }
      } else {
        setReceipt(null);
      }
      setLastUpdated(new Date());
    } catch (e: any) {
      setErr(e.message);
      toast.push(e.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    if (!tripId) return;
    setErr("");
    if (!keycloak.authenticated) {
      toast.push("Login required.", "info");
      login();
      return;
    }
    try {
      await apiFetch<any>(`/v1/customer/trips/${tripId}/cancel`, { method: "POST" });
      toast.push("Trip canceled", "success");
      await load();
    } catch (e: any) {
      setErr(e.message);
      toast.push(e.message, "error");
    }
  }

  async function complete() {
    if (!tripId) return;
    setErr("");
    try {
      await apiFetch<any>(`/v1/customer/trips/${tripId}/complete`, {
        method: "POST",
        body: JSON.stringify({ tip: Number(tipAmount || 0) }),
      });
      toast.push("Trip completed", "success");
      await load();
    } catch (e: any) {
      setErr(e.message);
      toast.push(e.message, "error");
    }
  }

  async function pay() {
    if (!tripId) return;
    setErr("");
    try {
      await apiFetch<any>(`/v1/customer/trips/${tripId}/pay`, {
        method: "POST",
        body: JSON.stringify({ tip: Number(tipAmount || 0) }),
      });
      toast.push("Payment completed", "success");
      await load();
    } catch (e: any) {
      setErr(e.message);
      toast.push(e.message, "error");
    }
  }

  useEffect(() => { load(); }, [tripId]);

  useEffect(() => {
    if (!auto) return;
    const id = window.setInterval(load, 3500);
    return () => window.clearInterval(id);
  }, [auto, tripId]);

  const username = (keycloak.tokenParsed as any)?.preferred_username || "customer";
  const headline = useMemo(() => tripHeadline(trip?.status), [trip?.status]);

  return (
    <div className="customerStage">
      <CustomerHeader username={username} />

      <div className="toolbarStrip glassCard">
        <div>
          <div className="sectionTitle">Ride tracking</div>
          <div className="sectionSub">Customer live view with route map, morphing status, and auto refresh.</div>
        </div>
        <div className="toolbarActions">
          <Button onClick={() => navigate("/trips")}>Back to trips</Button>
          <Button onClick={load} disabled={busy}>Refresh</Button>
          <button className={`togglePill ${auto ? "is-on" : ""}`} onClick={() => setAuto((v) => !v)}>
            {auto ? "Auto refresh ON" : "Auto refresh OFF"}
          </button>
        </div>
      </div>

      {!keycloak.authenticated && (
        <div className="glassCard emptyStateCard">
          <div>
            <div className="sectionTitle">Login required</div>
            <div className="sectionSub">You must login to track your trip.</div>
          </div>
          <Button variant="primary" onClick={() => login()}>Login</Button>
        </div>
      )}

      {busy && <Loader label="Refreshing trip…" />}
      <ErrorBanner message={err} />

      {trip && (
        <div className="dashboardGrid">
          <div className="dashboardMainCol">
            <div className="heroTripCard glassCard">
              <div className="heroTripTop">
                <div>
                  <div className="sectionTitle">{headline}</div>
                  <div className="sectionSub">Trip ID {tripId}</div>
                </div>
                <div className={`stateBadge tone-${statusTone(trip.status)}`}>{trip.status}</div>
              </div>

              <MorphingTripStepper current={trip.status} />

              <div className="metricGrid threeCols">
                <div className="metricCard">
                  <span className="miniMetricLabel">Price</span>
                  <strong>{formatMoney(trip.currency, trip.final_price ?? trip.estimated_price)}</strong>
                </div>
                <div className="metricCard">
                  <span className="miniMetricLabel">Driver</span>
                  <strong>{trip.driverUserId ? `${String(trip.driverUserId).slice(0, 8)}…` : "Waiting"}</strong>
                </div>
                <div className="metricCard">
                  <span className="miniMetricLabel">ETA</span>
                  <strong>{trip.duration_min ?? "-"} min</strong>
                </div>
              </div>

              <div className="heroTripActions">
                <Button variant="primary" onClick={cancel} disabled={!canCancel(trip.status) || busy}>Cancel trip</Button>
                <input value={tipAmount} onChange={(e) => setTipAmount(e.target.value)} className="tipInput" placeholder="Tip" />
                <Button variant="primary" onClick={complete} disabled={trip.status !== "STARTED" || busy}>Confirm arrival</Button>
                <Button variant="primary" onClick={pay} disabled={!canPay(trip.status) || receipt?.payment?.status === "CAPTURED" || busy}>Pay mission</Button>
              </div>

              <div className="eventTimelineList">
                {ORDER.map((step) => {
                  const ev = events.find((item) => item.to_status === step || item.status === step);
                  const reached = !!ev || trip.status === step || ORDER.indexOf(trip.status) > ORDER.indexOf(step);
                  return (
                    <div key={step} className={`eventTimelineItem ${reached ? "is-reached" : ""}`}>
                      <div className="eventTimelineDot" />
                      <div>
                        <div className="eventTimelineTitle">{step}</div>
                        <div className="eventTimelineTime">{ev?.created_at ? new Date(ev.created_at).toLocaleString() : "Waiting for update"}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="dashboardSideCol">
            <LiveTripMap pickup={trip.pickup} dropoff={trip.dropoff} status={trip.status} autoRefresh={auto} lastUpdated={lastUpdated} />
            <div className="glassCard sideInfoCard">
              <div className="sectionTitle">Latest updates</div>
              <div className="sectionSub">{lastUpdated ? `Last refresh ${lastUpdated.toLocaleTimeString()}` : "Waiting for sync"}</div>
              <div className="updatesTable">
                {events.slice().reverse().slice(0, 8).map((e: any) => (
                  <div key={e.id} className="updateRow">
                    <div>{e.from_status || "—"}</div>
                    <div>→</div>
                    <div>{e.to_status || e.status}</div>
                  </div>
                ))}
                {events.length === 0 && <div className="historyEmpty">No events yet.</div>}
              </div>
              {receipt && (
                <>
                  <div className="sectionTitle" style={{ marginTop: 18 }}>Receipt</div>
                  <div className="metricList">
                    <div className="metricRow"><span>Amount</span><strong>{formatMoney(receipt.currency, receipt.amount ?? receipt.total)}</strong></div>
                    <div className="metricRow"><span>Payment</span><strong>{receipt.payment?.status || "PENDING"}</strong></div>
                  </div>
                </>
              )}
              <Link to={`/trips/${tripId}`} className="plainLink">Open raw detail view →</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
