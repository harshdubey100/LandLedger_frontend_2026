import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, currentUser } from "../api.js";
import Spinner from "../components/Spinner.jsx";
import OnChainActions from "../components/OnChainActions.jsx";

export default function LandDetails() {
  const { landId } = useParams(); const user = currentUser();
  const [land, setLand] = useState(null); const [events, setEvents] = useState([]); const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(""); const [message, setMessage] = useState(""); const [error, setError] = useState("");
  const [buyerId, setBuyerId] = useState(""); const [salePrice, setSalePrice] = useState(""); const [loanAmount, setLoanAmount] = useState(""); const [loanReference, setLoanReference] = useState(""); const [bankUserId, setBankUserId] = useState(""); const [mutationNote, setMutationNote] = useState("");
  const load = useCallback(async () => {
    const [details, history] = await Promise.all([api(`/lands/${encodeURIComponent(landId)}`), api(`/lands/${encodeURIComponent(landId)}/events`)]);
    setLand(details.land); setEvents(history);
  }, [landId]);
  useEffect(() => { let active = true; setLoading(true); load().catch(e => { if (active) setError(e.message); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [load]);

  async function action(path, body = {}) {
    setBusy(path); setError(""); setMessage("");
    try {
      const result = await api(`/lands/${encodeURIComponent(landId)}${path}`, { method: "POST", body: JSON.stringify(body) });
      setMessage(result.chainTxId ? `Request accepted. Transaction: ${result.chainTxId}` : (result.message || "Action completed in the application database."));
      await load();
    } catch (e) { setError(e.message); }
    finally { setBusy(""); }
  }
  if (loading) return <main className="workspace"><div className="loading-panel"><Spinner label="Loading land record..." /></div></main>;
  if (!land) return <main className="workspace"><div className="alert alert-error">{error || "Land record not found."}</div><Link to="/dashboard">← Back to workspace</Link></main>;
  const role = user?.role;
  return <div className="app-page"><header className="app-topbar"><Link to="/" className="brand"><span className="brand-mark">L</span><span>LandLedger<small>WORKSPACE</small></span></Link><Link to="/dashboard" className="back-link">← All land records</Link></header><main className="workspace">
    <div className="page-heading"><div><div className="eyebrow">LAND RECORD / DETAILS</div><h1>{land.landId}</h1><p className="muted">Survey number {land.surveyNumber} · {land.villageCode || "Village not specified"}</p></div><span className={`status-tag status-${(land.currentStatus || "unknown").toLowerCase()}`}>{land.currentStatus}</span></div>
    {message && <div className="alert alert-success">{message}</div>}{error && <div className="alert alert-error">{error}</div>}
    <div className="detail-grid"><section className="section-card"><div className="section-heading"><div><h2>Parcel information</h2><p className="muted">Current database record</p></div></div><div className="detail-fields"><div><small>OWNER REFERENCE</small><strong>{land.currentOwnerId || "Not assigned"}</strong></div><div><small>SURVEY NUMBER</small><strong>{land.surveyNumber || "—"}</strong></div><div><small>TOTAL AREA</small><strong>{land.totalArea ?? "—"} {land.areaUnit || ""}</strong></div><div><small>LAND TYPE</small><strong>{land.landType || "—"}</strong></div><div><small>LAND USE</small><strong>{land.landUse || "—"}</strong></div><div><small>CREATED</small><strong>{land.createdAt ? new Date(land.createdAt).toLocaleDateString() : "—"}</strong></div></div><div className="flag-row"><span className={land.lienFlag ? "flag flag-warning" : "flag"}>Lien: {land.lienFlag ? "Active" : "None"}</span><span className={land.disputeFlag ? "flag flag-danger" : "flag"}>Dispute: {land.disputeFlag ? "Active" : "None"}</span></div><div className="hash-box"><small>DATABASE RECORD INTEGRITY</small><strong>{land.recordVerified ? "✓ Hash matches stored record" : "! Hash mismatch or missing hash"}</strong><p>This check compares the stored database record hash. It does not independently verify the deployed contract state.</p></div></section>
      <section className="section-card"><div className="section-heading"><div><h2>Available actions</h2><p className="muted">Actions shown for your account role: {role || "Unknown"}</p></div></div>
        {role === "OWNER" && <div className="action-form"><h3>Initiate a sale</h3><label>Buyer owner reference<input value={buyerId} onChange={e => setBuyerId(e.target.value)} placeholder="Buyer owner ID" /></label><label>Sale price<input type="number" min="1" value={salePrice} onChange={e => setSalePrice(e.target.value)} placeholder="Amount" /></label><button className="button button-primary button-full" disabled={!!busy || !buyerId.trim() || !salePrice || Number(salePrice) <= 0} onClick={() => action("/sale/initiate", { buyerId: buyerId.trim(), salePrice: Number(salePrice) })}>{busy === "/sale/initiate" ? <Spinner label="Submitting..." small /> : "Submit sale request"}</button><label>Bank account user ID<input value={bankUserId} onChange={e => setBankUserId(e.target.value)} placeholder="Bank user ID" /></label><button className="button button-outline button-full" disabled={!!busy || !bankUserId.trim()} onClick={() => action("/consent", { grantedTo: bankUserId.trim(), purpose: "LOAN_APPLICATION" })}>Grant bank consent</button></div>}
        {role === "BUYER" && <button className="button button-primary button-full" disabled={!!busy} onClick={() => action("/sale/accept")}>{busy ? <Spinner label="Processing..." small /> : "Accept sale request"}</button>}
        {role === "REGISTRAR" && <><button className="button button-primary button-full" disabled={!!busy || land.currentStatus !== "SALE_PENDING"} onClick={() => action("/sale/register")}>{busy === "/sale/register" ? <Spinner label="Submitting transfer..." small /> : "Register accepted transfer"}</button><p className="helper-text">New parcel registration is available through the registrar API. This page currently focuses on existing records.</p></>}
        {role === "BANK" && <div className="action-form"><h3>Create lien</h3><label>Loan reference<input value={loanReference} onChange={e => setLoanReference(e.target.value)} placeholder="Loan reference" /></label><label>Loan amount<input type="number" min="1" value={loanAmount} onChange={e => setLoanAmount(e.target.value)} placeholder="Amount" /></label><button className="button button-primary button-full" disabled={!!busy || !loanReference.trim() || !loanAmount || Number(loanAmount) <= 0} onClick={() => action("/lien", { loanReference, loanAmount: Number(loanAmount) })}>{busy === "/lien" ? <Spinner label="Submitting..." small /> : "Create lien"}</button><button className="button button-outline button-full" disabled={!!busy} onClick={() => action("/lien/release")}>Release active lien</button></div>}
        {role === "COURT" && <div className="action-form"><button className="button button-danger button-full" disabled={!!busy} onClick={() => action("/dispute", { reason: "Court dispute recorded" })}>{busy === "/dispute" ? <Spinner label="Submitting..." small /> : "Flag dispute"}</button><button className="button button-outline button-full" disabled={!!busy} onClick={() => action("/dispute/clear")}>Clear dispute</button></div>}
        {role === "REVENUE" && <div className="action-form"><h3>Record a mutation note</h3><label>Mutation details<input value={mutationNote} onChange={e => setMutationNote(e.target.value)} placeholder="Enter mutation reference or note" /></label><button className="button button-primary button-full" disabled={!!busy || !mutationNote.trim()} onClick={() => action("/mutation", { note: mutationNote.trim() })}>{busy === "/mutation" ? <Spinner label="Saving mutation..." small /> : "Record mutation"}</button></div>}
        {role === "ADMIN" && <p className="helper-text">Administrator access is intended for account and system administration. Operational actions remain restricted to their designated roles.</p>}
        {!["OWNER", "BUYER", "REGISTRAR", "BANK", "COURT", "REVENUE", "ADMIN"].includes(role) && <p className="helper-text">Your role does not have an action configured for this record.</p>}
      </section></div>
    <OnChainActions landId={landId} />
    <section className="section-card history-card"><div className="section-heading"><div><h2>Activity history</h2><p className="muted">Recorded application events for this parcel.</p></div><span className="count-pill">{events.length} events</span></div>{events.length === 0 ? <div className="empty-state compact"><p>No activity has been recorded yet.</p></div> : <div className="timeline">{events.map(event => <div className="timeline-item" key={event.eventId}><span className="timeline-dot"/><div><strong>{event.eventType}</strong><p>{event.initiatedBy || "System"} · {event.timestamp ? new Date(event.timestamp).toLocaleString() : "Time unavailable"}</p>{event.chainTxId && <a href={`https://sepolia.etherscan.io/tx/${event.chainTxId}`} target="_blank" rel="noreferrer">View Sepolia transaction ↗</a>}</div></div>)}</div>}</section>
    <p className="disclaimer">Prototype notice: do not use this application as an official land registry. Blockchain transaction submission is currently disabled by default until the role-specific wallet signing flow is configured.</p>
  </main></div>;
}
