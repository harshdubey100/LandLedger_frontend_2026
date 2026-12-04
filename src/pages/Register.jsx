import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import Spinner from "../components/Spinner.jsx";

export default function Register() {
  const [form, setForm] = useState({ email: "", password: "", fullName: "", role: "OWNER", phone: "", address: "", walletAddress: "" });
  const [error, setError] = useState(""); const [loading, setLoading] = useState(false); const navigate = useNavigate();
  function change(e) { setForm(v => ({ ...v, [e.target.name]: e.target.value })); }
  async function submit(e) {
    e.preventDefault(); setError(""); setLoading(true);
    try { const data = await api("/auth/register", { method: "POST", body: JSON.stringify(form) }); localStorage.setItem("token", data.token); localStorage.setItem("user", JSON.stringify(data.user)); navigate("/dashboard", { replace: true }); }
    catch (err) { setError(err.message); } finally { setLoading(false); }
  }
  return <main className="auth-page"><Link to="/" className="brand auth-brand"><span className="brand-mark">L</span><span>LandLedger<small>LAND RECORD MANAGEMENT</small></span></Link><section className="auth-card auth-card-wide">
    <div className="eyebrow">CREATE YOUR ACCOUNT</div><h1>Join LandLedger</h1><p className="muted">Create a land owner or buyer account. Official accounts are provisioned separately.</p>
    <form onSubmit={submit} className="form-stack"><label>Full name<input name="fullName" placeholder="Your full name" value={form.fullName} onChange={change} required /></label><label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={change} required /></label><div className="form-grid"><label>Password<input name="password" type="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" value={form.password} onChange={change} required /></label><label>Account type<select name="role" value={form.role} onChange={change}><option value="OWNER">Land owner</option><option value="BUYER">Buyer</option></select></label></div><div className="form-grid"><label>Phone (optional)<input name="phone" placeholder="Phone number" value={form.phone} onChange={change} /></label><label>Wallet address (optional)<input name="walletAddress" placeholder="0x..." value={form.walletAddress} onChange={change} /></label></div><label>Address (optional)<input name="address" placeholder="City, state" value={form.address} onChange={change} /></label>
      <div className="notice">Your account is created for the application. Wallet ownership and government identity verification are not performed by this demo form.</div>
      {error && <div className="alert alert-error">{error}</div>}<button className="button button-primary button-full" disabled={loading}>{loading ? <Spinner label="Creating account..." small /> : "Create account"}</button>
    </form><p className="auth-switch">Already registered? <Link to="/login">Sign in</Link></p>
  </section><p className="auth-foot">Academic prototype · Keep your account credentials private.</p></main>;
}
