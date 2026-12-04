import { useState } from "react";
import { connectRegistry, hashReference, requireBytes32, ROLE } from "../blockchain.js";

const roleNames = ["PUBLIC WALLET", "REGISTRAR", "REVENUE", "BANK", "COURT", "ADMIN"];

export default function OnChainActions({ landId }) {
  const [session, setSession] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({ recordHash: "", ownerRef: "", ownerSalt: "", ownerWallet: "", buyerWallet: "", buyerRef: "", buyerSalt: "", paymentRef: "", paymentSalt: "" });
  const [chainLand, setChainLand] = useState(null);
  const [sale, setSale] = useState(null);
  const [audit, setAudit] = useState([]);
  const set = (key) => (e) => setForm(v => ({ ...v, [key]: e.target.value }));

  async function run(label, fn) {
    setBusy(true); setError(""); setMessage("");
    try {
      const s = session || await connectRegistry();
      setSession(s);
      const tx = await fn(s.contract, s);
      if (tx?.wait) {
        setMessage(`${label}: transaction submitted ${tx.hash}. Waiting for confirmation...`);
        const receipt = await tx.wait();
        if (receipt.status !== 1) throw new Error("Transaction reverted.");
        setMessage(`${label}: confirmed on Sepolia. Transaction ${tx.hash}`);
      } else setMessage(`${label}: completed.`);
      await refresh(s);
    } catch (e) { setError(e.shortMessage || e.reason || e.message || String(e)); }
    finally { setBusy(false); }
  }

  async function refresh(s = session) {
    if (!s) return;
    try {
      const l = await s.contract.getLand(landId);
      const saleData = await s.contract.getSale(landId);
      setChainLand({ recordHash: l[0], ownerRefHash: l[1], status: Number(l[2]), lien: l[3], dispute: l[4], frozen: l[5] });
      setSale({ buyerRefHash: saleData[0], expectedBuyerWallet: saleData[2], buyerWallet: saleData[3], status: Number(saleData[4]), revenueConfirmed: saleData[7] });
      const count = Number(await s.contract.getAuditCount(landId));
      const entries = [];
      for (let i = Math.max(0, count - 8); i < count; i++) {
        const a = await s.contract.getAuditEntry(landId, i);
        entries.push({ action: a.action, actor: a.actor, timestamp: Number(a.timestamp) });
      }
      setAudit(entries.reverse());
    } catch (e) { setChainLand(null); setSale(null); setAudit([]); }
  }

  async function connect() {
    setBusy(true); setError(""); setMessage("");
    try { const s = await connectRegistry(); setSession(s); setMessage(`Connected ${s.wallet} · ${roleNames[s.role] || "Unknown role"}`); await refresh(s); }
    catch (e) { setError(e.shortMessage || e.message || String(e)); }
    finally { setBusy(false); }
  }

  const role = session?.role;
  const ownerHash = () => hashReference(form.ownerRef, form.ownerSalt);
  const buyerHash = () => hashReference(form.buyerRef, form.buyerSalt);
  const paymentHash = () => hashReference(form.paymentRef, form.paymentSalt);
  return <section className="section-card onchain-panel">
    <div className="section-heading"><div><h2>Sepolia smart contract</h2><p className="muted">Transactions are signed by the connected role wallet in MetaMask.</p></div><button className="button button-outline" onClick={connect} disabled={busy}>{session ? "Reconnect wallet" : "Connect MetaMask"}</button></div>
    {session && <div className="flag-row"><span className="flag">{roleNames[role] || "Unknown role"}</span><span className="flag">{session.wallet.slice(0, 8)}…{session.wallet.slice(-6)}</span><span className="flag">Sepolia · 11155111</span></div>}
    {message && <div className="alert alert-success">{message}</div>}{error && <div className="alert alert-error">{error}</div>}
    {session && <div className="action-form">
      {role === ROLE.REGISTRAR && <><h3>Registrar operations</h3><label>Record hash<input value={form.recordHash} onChange={set("recordHash")} placeholder="SHA-256 / record digest" /></label><label>Owner reference<input value={form.ownerRef} onChange={set("ownerRef")} placeholder="Private owner reference" /></label><label>Owner salt (keep private)<input value={form.ownerSalt} onChange={set("ownerSalt")} type="password" /></label><label>Owner MetaMask address<input value={form.ownerWallet} onChange={set("ownerWallet")} placeholder="0x..." /></label><button className="button button-primary" disabled={busy || !form.recordHash || !form.ownerWallet || !form.ownerRef || !form.ownerSalt} onClick={() => run("Land registered", (c) => c.registerLand(landId, form.recordHash, ownerHash(), form.ownerWallet))}>Register land on-chain</button><button className="button button-outline" disabled={busy || !form.recordHash} onClick={() => run("Record hash updated", c => c.updateRecordHash(landId, form.recordHash))}>Update record hash</button></>}
      {(role === ROLE.NONE || role === ROLE.ADMIN) && <><h3>Owner / buyer operations</h3><label>Buyer reference (owner enters buyer's reference; buyer enters their own)<input value={form.buyerRef} onChange={set("buyerRef")} placeholder="Owner or buyer reference" /></label><label>Private salt<input type="password" value={form.buyerSalt} onChange={set("buyerSalt")} /></label><label>Buyer MetaMask address<input value={form.buyerWallet} onChange={set("buyerWallet")} placeholder="0x..." /></label><button className="button button-primary" disabled={busy || !form.buyerRef || !form.buyerSalt || !form.buyerWallet} onClick={() => run("Sale initiated", c => c.initiateSale(landId, buyerHash(), form.buyerWallet))}>Initiate sale (current owner)</button><button className="button button-outline" disabled={busy || !form.buyerRef || !form.buyerSalt} onClick={() => run("Buyer accepted", c => c.acceptSale(landId, buyerHash()))}>Accept sale (buyer)</button><button className="button button-outline" disabled={busy} onClick={() => run("Owner consent recorded", c => c.consentToSale(landId))}>Give owner consent</button><button className="button button-quiet" disabled={busy} onClick={() => run("Sale cancelled", c => c.cancelSale(landId))}>Cancel sale</button></>}
      {role === ROLE.REVENUE && <><h3>Revenue officer</h3><label>Payment / challan reference<input value={form.paymentRef} onChange={set("paymentRef")} /></label><label>Private salt<input type="password" value={form.paymentSalt} onChange={set("paymentSalt")} /></label><button className="button button-primary" disabled={busy || !form.paymentRef || !form.paymentSalt} onClick={() => run("Revenue confirmed", c => c.confirmRevenue(landId, paymentHash()))}>Confirm revenue payment</button></>}
      {role === ROLE.REGISTRAR && <button className="button button-primary" disabled={busy} onClick={() => run("Sale finalized", c => c.finalizeSale(landId))}>Finalize ownership transfer</button>}
      {role === ROLE.BANK && <><h3>Bank operations</h3><button className="button button-primary" disabled={busy} onClick={() => run("Lien activated", c => c.setLien(landId, true))}>Create lien</button><button className="button button-outline" disabled={busy} onClick={() => run("Lien released", c => c.setLien(landId, false))}>Release lien</button></>}
      {role === ROLE.COURT && <><h3>Court operations</h3><button className="button button-danger" disabled={busy} onClick={() => run("Dispute flagged", c => c.setDispute(landId, true))}>Flag dispute</button><button className="button button-outline" disabled={busy} onClick={() => run("Dispute cleared", c => c.setDispute(landId, false))}>Clear dispute</button><button className="button button-danger" disabled={busy} onClick={() => run("Land frozen", c => c.setFrozen(landId, true))}>Freeze land</button><button className="button button-outline" disabled={busy} onClick={() => run("Land unfrozen", c => c.setFrozen(landId, false))}>Unfreeze land</button></>}
      {role === ROLE.ADMIN && <p className="helper-text">ADMIN can manage role assignments through Remix or a separate admin console. Operational land actions remain restricted to their designated roles.</p>}
      <button className="button button-quiet" disabled={busy} onClick={() => refresh()}>Refresh on-chain state</button>
    </div>}
    {chainLand && <><div className="detail-fields"><div><small>ON-CHAIN STATUS</small><strong>{["NONE","AVAILABLE","SALE_PENDING","MORTGAGED","DISPUTED","FROZEN"][chainLand.status]}</strong></div><div><small>LIEN</small><strong>{chainLand.lien ? "ACTIVE" : "NONE"}</strong></div><div><small>DISPUTE</small><strong>{chainLand.dispute ? "ACTIVE" : "NONE"}</strong></div><div><small>FROZEN</small><strong>{chainLand.frozen ? "YES" : "NO"}</strong></div><div className="span-all"><small>ON-CHAIN OWNER REFERENCE HASH</small><strong className="hash-text">{chainLand.ownerRefHash}</strong></div></div><p className="helper-text">Sale state: {sale ? ["NONE","INITIATED","BUYER_ACCEPTED","OWNER_CONSENTED","READY_FOR_REGISTRAR","COMPLETED","CANCELLED"][sale.status] : "Unknown"} · Revenue confirmed: {sale?.revenueConfirmed ? "Yes" : "No"}</p><div className="timeline">{audit.map((a,i)=><div className="timeline-item" key={`${a.action}-${i}`}><span className="timeline-dot"/><div><strong>{a.action}</strong><p>{a.actor} · {new Date(a.timestamp*1000).toLocaleString()}</p></div></div>)}</div></>}
    <p className="helper-text">Only hashes and wallet addresses are written on-chain. Never enter Aadhaar numbers, names, document contents, or other personal data. Keep the salts private and backed up.</p>
  </section>;
}
