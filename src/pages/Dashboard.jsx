import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, currentUser, logout } from "../api.js";
import Spinner from "../components/Spinner.jsx";

const roleNames = {
  OWNER: "Land owner",
  BUYER: "Buyer",
  REGISTRAR: "Registrar",
  REVENUE: "Revenue officer",
  BANK: "Bank",
  COURT: "Court",
  ADMIN: "Administrator",
};
export default function Dashboard() {
  const [lands, setLands] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createMessage, setCreateMessage] = useState("");
  const [newLand, setNewLand] = useState({
    landId: "",
    stateCode: "",
    districtCode: "",
    tehsilCode: "",
    villageCode: "",
    surveyNumber: "",
    totalArea: "",
    areaUnit: "ACRE",
    landType: "AGRICULTURAL",
    landUse: "",
    currentOwnerId: "",
    boundaries: "{}",
  });
  const user = currentUser();
  useEffect(() => {
    let active = true;
    api("/lands")
      .then((data) => {
        if (active) setLands(data);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const isOfficial = user && !["OWNER", "BUYER"].includes(user.role);
  async function createLand(e) {
    e.preventDefault();
    setCreating(true);
    setCreateError("");
    setCreateMessage("");
    try {
      const payload = { ...newLand, totalArea: Number(newLand.totalArea) };
      try {
        payload.boundaries = JSON.parse(newLand.boundaries || "{}");
      } catch {
        throw new Error(
          'Boundaries must be valid JSON, for example {"north":"Plot 1"}.',
        );
      }
      const created = await api("/lands", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setCreateMessage(`Land record ${created.landId} created.`);
      setNewLand({
        landId: "",
        stateCode: "",
        districtCode: "",
        tehsilCode: "",
        villageCode: "",
        surveyNumber: "",
        totalArea: "",
        areaUnit: "ACRE",
        landType: "AGRICULTURAL",
        landUse: "",
        currentOwnerId: "",
        boundaries: "{}",
      });
      const refreshed = await api("/lands");
      setLands(refreshed);
    } catch (e) {
      setCreateError(e.message);
    } finally {
      setCreating(false);
    }
  }
  function changeLand(e) {
    setNewLand((v) => ({ ...v, [e.target.name]: e.target.value }));
  }
  return (
    <div className="app-page">
      <header className="app-topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">L</span>
          <span>
            LandLedger<small>WORKSPACE</small>
          </span>
        </Link>
        <div className="account-area">
          <div className="avatar">
            {(user?.email || "U").slice(0, 1).toUpperCase()}
          </div>
          <div>
            <strong>{user?.email || "Account"}</strong>
            <small>{roleNames[user?.role] || user?.role}</small>
          </div>
          <button className="button button-quiet" onClick={logout}>
            Sign out
          </button>
        </div>
      </header>
      <main className="workspace">
        <div className="page-heading">
          <div>
            <div className="eyebrow">YOUR WORKSPACE</div>
            <h1>
              {isOfficial ? "Land records overview" : "Your land records"}
            </h1>
            <p className="muted">
              {isOfficial
                ? "Review records and carry out actions permitted for your role."
                : "View parcels associated with your account and review their activity."}
            </p>
          </div>
          <Link to="/verify" className="button button-outline">
            Public verification ↗
          </Link>
        </div>
        <div className="stat-grid">
          <div className="stat-card">
            <span>VISIBLE RECORDS</span>
            <strong>{loading ? "—" : lands.length}</strong>
            <small>Land parcels available to this account</small>
          </div>
          <div className="stat-card">
            <span>YOUR ROLE</span>
            <strong className="role-value">
              {roleNames[user?.role] || user?.role || "User"}
            </strong>
            <small>Access is controlled by backend permissions</small>
          </div>
          <div className="stat-card">
            <span>
              {user?.ownerId ? "YOUR OWNER REFERENCE" : "NETWORK MODE"}
            </span>
            <strong className="role-value">
              {user?.ownerId || "Database mode"}
            </strong>
            <small>
              {user?.ownerId
                ? "Share this reference with the other party for a sale request"
                : "Blockchain writes are disabled until wallet signing is configured"}
            </small>
          </div>
        </div>
        {user?.role === "REGISTRAR" && (
          <section className="section-card">
            <div className="section-heading">
              <div>
                <h2>Register a land parcel</h2>
                <p className="muted">
                  Create a record and assign it to an existing owner reference.
                </p>
              </div>
            </div>
            <form className="land-create-form" onSubmit={createLand}>
              {[
                ["landId", "Land ID"],
                ["stateCode", "State code"],
                ["districtCode", "District code"],
                ["tehsilCode", "Tehsil code"],
                ["villageCode", "Village code"],
                ["surveyNumber", "Survey number"],
                ["totalArea", "Total area"],
                ["currentOwnerId", "Owner reference ID"],
                ["landUse", "Land use"],
              ].map(([name, label]) => (
                <label key={name}>
                  {label}
                  <input
                    name={name}
                    value={newLand[name]}
                    onChange={changeLand}
                    required={!["landUse"].includes(name)}
                    type={name === "totalArea" ? "number" : "text"}
                    min={name === "totalArea" ? "0.0001" : undefined}
                    step={name === "totalArea" ? "0.0001" : undefined}
                  />
                </label>
              ))}
              <label>
                Area unit
                <select
                  name="areaUnit"
                  value={newLand.areaUnit}
                  onChange={changeLand}
                >
                  <option>ACRE</option>
                  <option>HECTARE</option>
                  <option>SQFT</option>
                </select>
              </label>
              <label>
                Land type
                <select
                  name="landType"
                  value={newLand.landType}
                  onChange={changeLand}
                >
                  <option>AGRICULTURAL</option>
                  <option>RESIDENTIAL</option>
                  <option>COMMERCIAL</option>
                  <option>INDUSTRIAL</option>
                </select>
              </label>
              <label className="span-all">
                Boundaries (JSON)
                <input
                  name="boundaries"
                  value={newLand.boundaries}
                  onChange={changeLand}
                />
              </label>
              {createError && (
                <div className="alert alert-error span-all">{createError}</div>
              )}
              {createMessage && (
                <div className="alert alert-success span-all">
                  {createMessage}
                </div>
              )}
              <button className="button button-primary" disabled={creating}>
                {creating ? (
                  <Spinner label="Saving land record..." small />
                ) : (
                  "Create land record"
                )}
              </button>
            </form>
          </section>
        )}
        <section className="section-card">
          <div className="section-heading">
            <div>
              <h2>Land parcels</h2>
              <p className="muted">
                Select a record to view details and event history.
              </p>
            </div>
            <span className="count-pill">
              {loading ? "Loading" : `${lands.length} records`}
            </span>
          </div>
          {loading ? (
            <div className="loading-panel">
              <Spinner label="Loading land records..." />
            </div>
          ) : error ? (
            <div className="alert alert-error">{error}</div>
          ) : lands.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">⌂</div>
              <h3>No land records found</h3>
              <p>
                {user?.role === "OWNER" || user?.role === "BUYER"
                  ? "No parcels are currently linked to your account."
                  : "There are no land parcels in the database yet."}
              </p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>LAND ID</th>
                    <th>SURVEY NUMBER</th>
                    <th>AREA</th>
                    <th>STATUS</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {lands.map((land) => (
                    <tr key={land.landId}>
                      <td>
                        <strong>{land.landId}</strong>
                        <small>{land.villageCode || "Land parcel"}</small>
                      </td>
                      <td>{land.surveyNumber || "—"}</td>
                      <td>
                        {land.totalArea ?? "—"} {land.areaUnit || ""}
                      </td>
                      <td>
                        <span
                          className={`status-tag status-${(land.currentStatus || "unknown").toLowerCase()}`}
                        >
                          {land.currentStatus || "UNKNOWN"}
                        </span>
                      </td>
                      <td>
                        <Link
                          className="table-link"
                          to={`/land/${land.landId}`}
                        >
                          View record →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
