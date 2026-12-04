import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import Spinner from "../components/Spinner.jsx";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [params] = useSearchParams();

  async function submit(e) {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const data = await api("/auth/login", { method: "POST", body: JSON.stringify(form) });
      localStorage.setItem("token", data.token); localStorage.setItem("user", JSON.stringify(data.user));
      navigate("/dashboard", { replace: true });
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  return <main className="auth-page"><Link to="/" className="brand auth-brand"><span className="brand-mark">L</span><span>LandLedger<small>LAND RECORD MANAGEMENT</small></span></Link><section className="auth-card">
    <div className="eyebrow">WELCOME BACK</div><h1>Sign in to your workspace</h1><p className="muted">Use your registered account to continue.</p>
    {params.get("expired") && <div className="notice">Your session expired. Please sign in again.</div>}
    <form onSubmit={submit} className="form-stack"><label>Email address<input type="email" autoComplete="username" placeholder="you@example.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required /></label><label>Password<input type="password" autoComplete="current-password" placeholder="Enter your password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required /></label>
      {error && <div className="alert alert-error">{error}</div>}<button className="button button-primary button-full" disabled={loading}>{loading ? <Spinner label="Signing in..." small /> : "Sign in"}</button>
    </form><p className="auth-switch">New to LandLedger? <Link to="/register">Create an account</Link></p>
  </section><p className="auth-foot">Academic prototype · Never share your wallet recovery phrase.</p></main>;
}
