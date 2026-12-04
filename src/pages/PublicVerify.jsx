import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import Spinner from "../components/Spinner.jsx";

export default function PublicVerify() {
  const [landId, setLandId] = useState(""); const [result, setResult] = useState(null); const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  async function check(e) { e.preventDefault(); setLoading(true); setError(""); setResult(null); try { setResult(await api(`/lands/${encodeURIComponent(landId.trim())}/verify`)); } catch (err) { setError(err.message); } finally { setLoading(false); } }
  return <main className="auth-page"><Link to="/" className="brand auth-brand"><span className="brand-mark">L</span><span>LandLedger<small>PUBLIC RECORD CHECK</small></span></Link><section className="auth-card"><div className="eyebrow">OPEN VERIFICATION</div><h1>Check a land record</h1><p className="muted">Enter a parcel ID to check whether its stored database record hash matches the current record.</p><form onSubmit={check} className="form-stack"><label>Land record ID<input value={landId} onChange={e => setLandId(e.target.value)} placeholder="e.g. MH-PUN-HAV-0452-01" required /></label><button className="button button-primary button-full" disabled={loading || !landId.trim()}>{loading ? <Spinner label="Checking record..." small /> : "Check record integrity"}</button></form>
    {error && <div className="alert alert-error">{error}</div>}{result && <div className={`verify-result ${result.verified ? "verify-good" : "verify-bad"}`}><div className="verify-symbol">{result.verified ? "✓" : "!"}</div><div><strong>{result.verified ? "Stored record hash matches" : "Record integrity check failed"}</strong><p>{result.landId} · {result.currentStatus}</p><small>Lien: {result.lienFlag ? "Active" : "None"} · Dispute: {result.disputeFlag ? "Active" : "None"}</small></div></div>}
    <div className="notice">This endpoint checks the application database hash only. It is not a legal title search or an independent on-chain verification.</div><p className="auth-switch"><Link to="/">← Back to home</Link></p>
  </section><p className="auth-foot">LandLedger academic prototype · Not an official government service.</p></main>;
}
