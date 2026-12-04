import { Link, NavLink } from "react-router-dom";
import { currentUser, logout } from "./api.js";

export default function App() {
  const user = currentUser();
  return <div className="site-shell">
    <header className="topbar">
      <Link to="/" className="brand"><span className="brand-mark">L</span><span>LandLedger<small>LAND RECORD MANAGEMENT</small></span></Link>
      <nav className="nav-links">
        <NavLink to="/verify">Public verification</NavLink>
        {user ? <><NavLink to="/dashboard">Workspace</NavLink><button className="button button-quiet" onClick={logout}>Sign out</button></> : <><Link to="/login">Sign in</Link><Link className="button button-primary" to="/register">Create account</Link></>}
      </nav>
    </header>
    <main className="landing">
      <section className="hero-copy">
        <div className="eyebrow"><span className="live-dot" /> DIGITAL LAND RECORDS · SEPOLIA TESTNET</div>
        <h1>Land records you can <em>verify.</em></h1>
        <p className="hero-lead">A transparent workspace for land ownership records, official actions and document integrity checks.</p>
        <div className="hero-actions"><Link className="button button-primary button-large" to={user ? "/dashboard" : "/login"}>{user ? "Open workspace" : "Get started"} <span>→</span></Link><Link className="button button-outline button-large" to="/verify">Verify a record</Link></div>
        <div className="hero-note"><span>●</span> PostgreSQL record management <span>●</span> Blockchain audit trail prototype</div>
      </section>
      <section className="hero-visual" aria-label="Land record preview">
        <div className="visual-glow" />
        <div className="record-card">
          <div className="record-top"><span>LAND RECORD</span><span className="status-pill">● AVAILABLE</span></div>
          <div className="parcel-art"><div className="parcel-grid"><span /><span /><span /><span /><span /><span /><span /><span /><span /></div><div className="parcel-label">PARCEL / 0452</div></div>
          <div className="record-id">MH-PUN-HAV-0452-01</div>
          <div className="record-meta"><div><small>RECORD STATUS</small><strong>Integrity check ready</strong></div><div><small>NETWORK</small><strong>Sepolia</strong></div></div>
          <div className="hash-line"><span>RECORD HASH</span><code>0x8f2a...c91d</code><span className="verified-mark">✓</span></div>
        </div>
        <div className="float-chip chip-one"><span className="chip-icon">✓</span><span><strong>Audit trail</strong><small>Events recorded</small></span></div>
        <div className="float-chip chip-two"><span className="chip-icon chain-icon">⌘</span><span><strong>On-chain proof</strong><small>Sepolia testnet</small></span></div>
      </section>
    </main>
    <section className="feature-strip"><div><span>01</span><strong>Role-based workspace</strong><small>Separate workflows for owners and officials</small></div><div><span>02</span><strong>Record integrity</strong><small>Check stored record hashes</small></div><div><span>03</span><strong>Audit history</strong><small>Review important land events</small></div></section>
    <footer className="footer"><span>LandLedger · Academic prototype</span><span>Blockchain actions depend on network and wallet configuration.</span></footer>
  </div>;
}
