import React, { useEffect, useMemo, useState } from "react";
import Button from "@shared/ui/Button";
import ErrorBanner from "@shared/ui/ErrorBanner";
import Loader from "@shared/ui/Loader";
import { useToast } from "@shared/ui/Toast";
import { Link } from "react-router-dom";
import { apiFetch } from "../../api";
import { keycloak, login } from "../../keycloak";
import {
  CustomerHeader,
  LiveTripMap,
  OngoingTripCard,
  TripHistoryCard,
  TripPaymentCard,
} from "../components";

function sortTrips(items: any[]) {
  return [...items].sort((a, b) => {
    const da = new Date(a.created_at || 0).getTime();
    const db = new Date(b.created_at || 0).getTime();
    return db - da;
  });
}

export default function Dashboard() {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [trips, setTrips] = useState<any[]>([]);
  const [activeTrip, setActiveTrip] = useState<any>(null);
  const [receipt, setReceipt] = useState<any>(null);
  const [tip, setTip] = useState(2);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const username = (keycloak.tokenParsed as any)?.preferred_username || "customer";

  async function load() {
    setErr("");
    if (!keycloak.authenticated) return;
    setLoading(true);
    try {
      const res = await apiFetch<any>("/v1/customer/trips?limit=20&offset=0", { method: "GET" });
      const items = sortTrips(res.items || []);
      setTrips(items);

      const active = items.find((x) => ["REQUESTED", "ASSIGNED", "ARRIVED", "STARTED", "COMPLETED"].includes(x.status)) || null;
      if (active?.tripId) {
        const detail = await apiFetch<any>(`/v1/customer/trips/${active.tripId}`, { method: "GET" });
        setActiveTrip(detail);
        if (detail.status === "COMPLETED") {
          try {
            const receiptRes = await apiFetch<any>(`/v1/customer/trips/${active.tripId}/receipt`, { method: "GET" });
            setReceipt(receiptRes);
          } catch {
            setReceipt(null);
          }
        } else {
          setReceipt(null);
        }
      } else {
        setActiveTrip(null);
        setReceipt(null);
      }

      setLastUpdated(new Date());
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!autoRefresh || !keycloak.authenticated) return;
    const id = window.setInterval(load, 5000);
    return () => window.clearInterval(id);
  }, [autoRefresh]);

  async function cancelTrip() {
    if (!activeTrip?.tripId) return;
    setBusy(true);
    setErr("");
    try {
      await apiFetch<any>(`/v1/customer/trips/${activeTrip.tripId}/cancel`, { method: "POST" });
      toast.push("Trip canceled", "success");
      await load();
    } catch (e: any) {
      setErr(e.message);
      toast.push(e.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function confirmArrival() {
    if (!activeTrip?.tripId) return;
    setBusy(true);
    setErr("");
    try {
      await apiFetch<any>(`/v1/customer/trips/${activeTrip.tripId}/complete`, {
        method: "POST",
        body: JSON.stringify({ tip }),
      });
      toast.push("Trip completed", "success");
      await load();
    } catch (e: any) {
      setErr(e.message);
      toast.push(e.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function payMission() {
    if (!activeTrip?.tripId) return;
    setBusy(true);
    setErr("");
    try {
      await apiFetch<any>(`/v1/customer/trips/${activeTrip.tripId}/pay`, {
        method: "POST",
        body: JSON.stringify({ tip }),
      });
      toast.push("Payment captured", "success");
      await load();
    } catch (e: any) {
      setErr(e.message);
      toast.push(e.message, "error");
    } finally {
      setBusy(false);
    }
  }

  const historyItems = useMemo(() => trips.slice(0, 6), [trips]);

  if (!keycloak.authenticated) {
    return (
      <div className="customerStage">
        <CustomerHeader username={username} />
        <div className="glassCard emptyStateCard">
          <div>
            <div className="sectionTitle">Welcome to Ziza</div>
            <div className="sectionSub">Login to request rides, track trips, and manage payment.</div>
          </div>
          <Button variant="primary" onClick={() => login()}>Login</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="customerStage">
      <CustomerHeader username={username} />

      <div className="toolbarStrip glassCard">
        <div>
          <div className="sectionTitle">Customer dashboard</div>
          <div className="sectionSub">Production-style customer experience with auto refresh and live map.</div>
        </div>
        <div className="toolbarActions">
          <Link to="/estimate"><Button variant="primary">Request a trip</Button></Link>
          <Link to="/trips"><Button>View all trips</Button></Link>
          <button className={`togglePill ${autoRefresh ? "is-on" : ""}`} onClick={() => setAutoRefresh((v) => !v)}>
            {autoRefresh ? "Auto refresh ON" : "Auto refresh OFF"}
          </button>
        </div>
      </div>

      <ErrorBanner message={err} />
      {loading && <Loader label="Refreshing dashboard…" />}

      {activeTrip ? (
        <>
          <div className="dashboardGrid">
            <div className="dashboardMainCol">
              <OngoingTripCard trip={activeTrip} onCancel={cancelTrip} onRefresh={load} busy={busy || loading} />
              <TripHistoryCard items={historyItems} />
              <TripPaymentCard
                trip={activeTrip}
                tip={tip}
                setTip={setTip}
                onComplete={confirmArrival}
                onPay={payMission}
                busy={busy || loading}
                paymentStatus={receipt?.payment?.status}
              />
            </div>
            <div className="dashboardSideCol">
              <LiveTripMap
                pickup={activeTrip.pickup}
                dropoff={activeTrip.dropoff}
                status={activeTrip.status}
                autoRefresh={autoRefresh}
                lastUpdated={lastUpdated}
              />
              <div className="glassCard sideInfoCard">
                <div className="sectionTitle">Mission summary</div>
                <div className="metricList">
                  <div className="metricRow"><span>Status</span><strong>{activeTrip.status}</strong></div>
                  <div className="metricRow"><span>Estimated price</span><strong>{activeTrip.currency} {activeTrip.final_price ?? activeTrip.estimated_price}</strong></div>
                  <div className="metricRow"><span>Distance</span><strong>{activeTrip.distance_km ?? "-"} km</strong></div>
                  <div className="metricRow"><span>Duration</span><strong>{activeTrip.duration_min ?? "-"} min</strong></div>
                </div>
                {activeTrip.tripId && (
                  <Link to={`/track/${activeTrip.tripId}`} className="plainLink">Open live tracking page →</Link>
                )}
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="glassCard emptyStateCard">
          <div>
            <div className="sectionTitle">No active trip</div>
            <div className="sectionSub">Create a trip request to see the live workflow, morphing status, payment card, and route view.</div>
          </div>
          <Link to="/estimate"><Button variant="primary">Start a trip</Button></Link>
        </div>
      )}
    </div>
  );
}
