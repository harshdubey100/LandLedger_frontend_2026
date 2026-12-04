
import { useEffect, useState, useCallback } from "react";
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

const initialApplication = {
  stateCode: "",
  districtCode: "",
  tehsilCode: "",
  villageCode: "",
  surveyNumber: "",
  totalArea: "",
  areaUnit: "ACRE",
  landType: "AGRICULTURAL",
  landUse: "",
};

function Status({ value }) {
  const status = value || "UNKNOWN";

  return (
    <span className={`status-tag status-${status.toLowerCase()}`}>
      {status.replaceAll("_", " ")}
    </span>
  );
}

function PartyDetails({ title, name, ownerId, phone, address, kycStatus }) {
  return (
    <div className="party-details">
      <strong>{title}</strong>
      <div><b>Name:</b> {name || "—"}</div>
      <div><b>Owner reference:</b> {ownerId || "—"}</div>
      <div><b>Phone:</b> {phone || "—"}</div>
      <div><b>Address:</b> {address || "—"}</div>
      <div><b>KYC:</b> <Status value={kycStatus} /></div>
    </div>
  );
}

function SaleLandDetails({ sale }) {
  return (
    <div className="sale-land-details">
      <strong>Land parcel: {sale.landId || "—"}</strong>
      <div><b>Survey number:</b> {sale.surveyNumber || "—"}</div>
      <div>
        <b>Location:</b>{" "}
        {[
          sale.villageCode,
          sale.tehsilCode,
          sale.districtCode,
          sale.stateCode,
        ].filter(Boolean).join(", ") || "—"}
      </div>
      <div>
        <b>Area:</b> {sale.totalArea ?? "—"} {sale.areaUnit || ""}
      </div>
      <div>
        <b>Offer price:</b>{" "}
        {sale.salePrice == null
          ? "—"
          : `₹${Number(sale.salePrice).toLocaleString("en-IN")}`}
      </div>
      <div><b>Sale status:</b> <Status value={sale.status} /></div>
    </div>
  );
}

export default function Dashboard() {
  const user = currentUser();

  const role = String(user?.role || "")
    .replace(/^ROLE_/, "")
    .toUpperCase();

  const isOwner = role === "OWNER";
  const isBuyer = role === "BUYER";
  const isRegistrar = role === "REGISTRAR";

  const [lands, setLands] = useState([]);
  const [pending, setPending] = useState([]);
  const [incomingSales, setIncomingSales] = useState([]);
  const [outgoingSales, setOutgoingSales] = useState([]);
  const [acceptedSales, setAcceptedSales] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [application, setApplication] = useState(initialApplication);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");

  const [actionId, setActionId] = useState("");
  const [actionError, setActionError] = useState("");

  const refresh = useCallback(async () => {
    setError("");

    try {
      const records = await api("/lands");
      setLands(Array.isArray(records) ? records : []);

      if (isRegistrar) {
        const [applications, accepted] = await Promise.all([
          api("/lands/applications/pending"),
          api("/lands/sales/accepted"),
        ]);

        setPending(Array.isArray(applications) ? applications : []);
        setAcceptedSales(Array.isArray(accepted) ? accepted : []);
      }

      if (isBuyer) {
        const offers = await api("/lands/sales/incoming");
        setIncomingSales(Array.isArray(offers) ? offers : []);
      }

      if (isOwner) {
        const offers = await api("/lands/sales/outgoing");
        setOutgoingSales(Array.isArray(offers) ? offers : []);
      }
    } catch (e) {
      setError(e.message || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [isRegistrar, isBuyer, isOwner]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function changeApplication(e) {
    setApplication((old) => ({
      ...old,
      [e.target.name]: e.target.value,
    }));
  }

  async function submitApplication(e) {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");
    setMessage("");

    try {
      const payload = {
        ...application,
        totalArea: Number(application.totalArea),
      };

      if (!Number.isFinite(payload.totalArea) || payload.totalArea <= 0) {
        throw new Error("Enter a valid land area greater than zero.");
      }

      const result = await api("/lands/applications", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setMessage(
        `Application submitted successfully. Reference: ${
          result.applicationId || result.landId || "Submitted"
        }`
      );

      setApplication(initialApplication);
      await refresh();
    } catch (e) {
      setFormError(e.message || "Application could not be submitted.");
    } finally {
      setSubmitting(false);
    }
  }

  async function approveApplication(landId) {
    if (!window.confirm(`Approve application ${landId}?`)) return;

    setActionId(landId);
    setActionError("");

    try {
      await api(`/lands/applications/${encodeURIComponent(landId)}/approve`, {
        method: "POST",
        body: JSON.stringify({}),
      });

      setMessage(`Application ${landId} approved successfully.`);
      await refresh();
    } catch (e) {
      setActionError(e.message || "Approval failed.");
    } finally {
      setActionId("");
    }
  }

  async function rejectApplication(landId) {
    const reason = window.prompt("Enter the reason for rejection:");
    if (reason === null) return;

    if (!reason.trim()) {
      setActionError("Please enter a rejection reason.");
      return;
    }

    setActionId(landId);
    setActionError("");

    try {
      await api(`/lands/applications/${encodeURIComponent(landId)}/reject`, {
        method: "POST",
        body: JSON.stringify({ reason: reason.trim() }),
      });

      setMessage(`Application ${landId} rejected.`);
      await refresh();
    } catch (e) {
      setActionError(e.message || "Rejection failed.");
    } finally {
      setActionId("");
    }
  }

  async function acceptSale(landId) {
    if (!window.confirm("Accept this land purchase offer?")) return;

    setActionId(landId);
    setActionError("");
    setMessage("");

    try {
      await api(`/lands/${encodeURIComponent(landId)}/sale/accept`, {
        method: "POST",
        body: JSON.stringify({}),
      });

      setMessage(
        "Sale offer accepted. Ownership transfer is awaiting registrar registration."
      );

      await refresh();
    } catch (e) {
      setActionError(e.message || "Could not accept sale offer.");
    } finally {
      setActionId("");
    }
  }

  async function registerSale(landId) {
    if (
      !window.confirm(
        `Register ownership transfer for land ${landId}? This will complete the sale workflow.`
      )
    ) return;

    setActionId(landId);
    setActionError("");
    setMessage("");

    try {
      await api(`/lands/${encodeURIComponent(landId)}/sale/register`, {
        method: "POST",
        body: JSON.stringify({}),
      });

      setMessage(
        `Ownership transfer for ${landId} registered successfully.`
      );

      await refresh();
    } catch (e) {
      setActionError(e.message || "Could not register ownership transfer.");
    } finally {
      setActionId("");
    }
  }

  return (
    <div className="app-page">
      <header className="app-topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">L</span>
          <span>
            LandLedger
            <small>WORKSPACE</small>
          </span>
        </Link>

        <div className="account-area">
          <div className="avatar">
            {(user?.email || "U").slice(0, 1).toUpperCase()}
          </div>

          <div>
            <strong>{user?.email || "Account"}</strong>
            <small>{roleNames[role] || role || "User"}</small>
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
              {isRegistrar
                ? "Registrar dashboard"
                : isOwner
                  ? "Your land applications"
                  : isBuyer
                    ? "Buyer dashboard"
                    : "Land records overview"}
            </h1>

            <p className="muted">
              {isRegistrar
                ? "Review owner applications and complete ownership transfers."
                : isOwner
                  ? "Submit land details, track applications and review outgoing sale offers."
                  : isBuyer
                    ? "View land records and manage incoming purchase offers."
                    : "View land records and activity permitted for your role."}
            </p>
          </div>

          <Link to="/verify" className="button button-outline">
            Public verification ↗
          </Link>
        </div>

        <div className="stat-grid">
          <div className="stat-card">
            <span>{isRegistrar ? "TOTAL LAND RECORDS" : "YOUR RECORDS"}</span>
            <strong>{loading ? "—" : lands.length}</strong>
            <small>Records visible to this account</small>
          </div>

          <div className="stat-card">
            <span>YOUR ROLE</span>
            <strong className="role-value">
              {roleNames[role] || role || "User"}
            </strong>
            <small>Access is controlled by backend permissions</small>
          </div>

          <div className="stat-card">
            <span>
              {isRegistrar
                ? "PENDING APPLICATIONS"
                : isBuyer
                  ? "INCOMING OFFERS"
                  : "OWNER REFERENCE"}
            </span>

            <strong className="role-value">
              {loading
                ? "—"
                : isRegistrar
                  ? pending.length
                  : isBuyer
                    ? incomingSales.length
                    : user?.ownerId || user?.ownerID || "—"}
            </strong>

            <small>
              {isRegistrar
                ? "Applications awaiting your review"
                : isBuyer
                  ? "Purchase offers sent to your account"
                  : "Your account reference"}
            </small>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {actionError && <div className="alert alert-error">{actionError}</div>}
        {message && <div className="alert alert-success">{message}</div>}

        {isOwner && (
          <section className="section-card">
            <div className="section-heading">
              <div>
                <h2>Submit a land application</h2>
                <p className="muted">
                  Enter the land details. Your application will be sent to the
                  registrar for review.
                </p>
              </div>
            </div>

            <form className="land-create-form" onSubmit={submitApplication}>
              {[
                ["stateCode", "State"],
                ["districtCode", "District"],
                ["tehsilCode", "Tehsil"],
                ["villageCode", "Village"],
                ["surveyNumber", "Survey number"],
                ["totalArea", "Total area"],
                ["landUse", "Land use / purpose"],
              ].map(([name, label]) => (
                <label key={name}>
                  {label}
                  <input
                    name={name}
                    value={application[name]}
                    onChange={changeApplication}
                    required={name !== "landUse"}
                    type={name === "totalArea" ? "number" : "text"}
                    min={name === "totalArea" ? "0.0001" : undefined}
                    step={name === "totalArea" ? "0.0001" : undefined}
                    placeholder={`Enter ${label.toLowerCase()}`}
                  />
                </label>
              ))}

              <label>
                Area unit
                <select
                  name="areaUnit"
                  value={application.areaUnit}
                  onChange={changeApplication}
                >
                  <option value="ACRE">Acre</option>
                  <option value="HECTARE">Hectare</option>
                  <option value="SQFT">Square feet</option>
                </select>
              </label>

              <label>
                Land type
                <select
                  name="landType"
                  value={application.landType}
                  onChange={changeApplication}
                >
                  <option value="AGRICULTURAL">Agricultural</option>
                  <option value="RESIDENTIAL">Residential</option>
                  <option value="COMMERCIAL">Commercial</option>
                  <option value="INDUSTRIAL">Industrial</option>
                </select>
              </label>

              {formError && (
                <div className="alert alert-error span-all">{formError}</div>
              )}

              <button
                className="button button-primary"
                disabled={submitting}
                type="submit"
              >
                {submitting ? (
                  <Spinner label="Submitting application..." small />
                ) : (
                  "Submit for registrar approval"
                )}
              </button>
            </form>
          </section>
        )}

        {isBuyer && (
          <section className="section-card">
            <div className="section-heading">
              <div>
                <h2>Incoming purchase offers</h2>
                <p className="muted">
                  Review the land parcel and seller details before accepting.
                </p>
              </div>

              <span className="count-pill">
                {loading ? "Loading" : `${incomingSales.length} pending`}
              </span>
            </div>

            {loading ? (
              <div className="loading-panel">
                <Spinner label="Loading purchase offers..." />
              </div>
            ) : incomingSales.length === 0 ? (
              <div className="empty-state">
                <h3>No incoming offers</h3>
                <p>Sale offers sent to your account will appear here.</p>
              </div>
            ) : (
              <div className="sale-list">
                {incomingSales.map((offer) => (
                  <div className="section-card" key={offer.saleId}>
                    <SaleLandDetails sale={offer} />

                    <PartyDetails
                      title="Seller details"
                      name={offer.sellerName}
                      ownerId={offer.sellerOwnerId || offer.sellerId}
                      phone={offer.sellerPhone}
                      address={offer.sellerAddress}
                      kycStatus={offer.sellerKycStatus}
                    />

                    <div className="sale-actions">
                      <button
                        className="button button-primary"
                        disabled={actionId === offer.landId}
                        onClick={() => acceptSale(offer.landId)}
                      >
                        {actionId === offer.landId
                          ? "Working..."
                          : "Accept offer"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {isOwner && (
          <section className="section-card">
            <div className="section-heading">
              <div>
                <h2>Outgoing sale offers</h2>
                <p className="muted">
                  Track offers you have sent and review buyer details.
                </p>
              </div>

              <span className="count-pill">
                {loading ? "Loading" : `${outgoingSales.length} offers`}
              </span>
            </div>

            {loading ? (
              <div className="loading-panel">
                <Spinner label="Loading outgoing offers..." />
              </div>
            ) : outgoingSales.length === 0 ? (
              <div className="empty-state">
                <h3>No outgoing offers</h3>
                <p>Your initiated land sale offers will appear here.</p>
              </div>
            ) : (
              <div className="sale-list">
                {outgoingSales.map((offer) => (
                  <div className="section-card" key={offer.saleId}>
                    <SaleLandDetails sale={offer} />

                    <PartyDetails
                      title="Buyer details"
                      name={offer.buyerName}
                      ownerId={offer.buyerOwnerId || offer.buyerId}
                      phone={offer.buyerPhone}
                      address={offer.buyerAddress}
                      kycStatus={offer.buyerKycStatus}
                    />

                    <p className="muted">
                      Waiting for the buyer to accept this offer.
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {isRegistrar && (
          <>
            <section className="section-card">
              <div className="section-heading">
                <div>
                  <h2>Pending applications</h2>
                  <p className="muted">
                    Review submitted land details before registration.
                  </p>
                </div>

                <span className="count-pill">
                  {loading ? "Loading" : `${pending.length} pending`}
                </span>
              </div>

              {loading ? (
                <div className="loading-panel">
                  <Spinner label="Loading applications..." />
                </div>
              ) : pending.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">✓</div>
                  <h3>No pending applications</h3>
                  <p>New owner applications will appear here.</p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>APPLICATION ID</th>
                        <th>OWNER</th>
                        <th>SURVEY NUMBER</th>
                        <th>LOCATION</th>
                        <th>AREA</th>
                        <th>ACTIONS</th>
                      </tr>
                    </thead>

                    <tbody>
                      {pending.map((land) => (
                        <tr key={land.landId}>
                          <td>
                            <strong>{land.landId}</strong>
                            <small>
                              <Status value={land.currentStatus} />
                            </small>
                          </td>

                          <td>{land.currentOwnerId || "—"}</td>
                          <td>{land.surveyNumber || "—"}</td>

                          <td>
                            {[
                              land.villageCode,
                              land.tehsilCode,
                              land.districtCode,
                              land.stateCode,
                            ].filter(Boolean).join(", ") || "—"}
                          </td>

                          <td>
                            {land.totalArea ?? "—"} {land.areaUnit || ""}
                          </td>

                          <td>
                            <div className="account-area">
                              <button
                                className="button button-primary"
                                disabled={actionId === land.landId}
                                onClick={() => approveApplication(land.landId)}
                              >
                                {actionId === land.landId
                                  ? "Working..."
                                  : "Approve"}
                              </button>

                              <button
                                className="button button-outline"
                                disabled={actionId === land.landId}
                                onClick={() => rejectApplication(land.landId)}
                              >
                                Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="section-card">
              <div className="section-heading">
                <div>
                  <h2>Accepted sales awaiting registration</h2>
                  <p className="muted">
                    Verify seller, buyer and parcel details before completing
                    the ownership transfer.
                  </p>
                </div>

                <span className="count-pill">
                  {loading ? "Loading" : `${acceptedSales.length} awaiting`}
                </span>
              </div>

              {loading ? (
                <div className="loading-panel">
                  <Spinner label="Loading accepted sales..." />
                </div>
              ) : acceptedSales.length === 0 ? (
                <div className="empty-state">
                  <h3>No accepted sales awaiting registration</h3>
                  <p>Sales accepted by buyers will appear here.</p>
                </div>
              ) : (
                <div className="sale-list">
                  {acceptedSales.map((sale) => (
                    <div className="section-card" key={sale.saleId}>
                      <SaleLandDetails sale={sale} />

                      <div className="party-grid">
                        <PartyDetails
                          title="Seller details"
                          name={sale.sellerName}
                          ownerId={sale.sellerOwnerId || sale.sellerId}
                          phone={sale.sellerPhone}
                          address={sale.sellerAddress}
                          kycStatus={sale.sellerKycStatus}
                        />

                        <PartyDetails
                          title="Buyer details"
                          name={sale.buyerName}
                          ownerId={sale.buyerOwnerId || sale.buyerId}
                          phone={sale.buyerPhone}
                          address={sale.buyerAddress}
                          kycStatus={sale.buyerKycStatus}
                        />
                      </div>

                      <div className="sale-actions">
                        <button
                          className="button button-primary"
                          disabled={actionId === sale.landId}
                          onClick={() => registerSale(sale.landId)}
                        >
                          {actionId === sale.landId
                            ? "Registering..."
                            : "Register ownership transfer"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        <section className="section-card">
          <div className="section-heading">
            <div>
              <h2>
                {isOwner
                  ? "Your applications and land records"
                  : "Land parcels"}
              </h2>

              <p className="muted">
                Track the current status of each record.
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
                {isOwner
                  ? "Submit a land application above to get started."
                  : isBuyer
                    ? "You will see land parcels here after ownership is transferred to you."
                    : "There are no land parcels visible to this account yet."}
              </p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>LAND / APPLICATION ID</th>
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
                        <Status value={land.currentStatus} />
                      </td>

                      <td>
                        {land.currentStatus === "AVAILABLE" ? (
                          <Link
                            className="table-link"
                            to={`/land/${land.landId}`}
                          >
                            View record →
                          </Link>
                        ) : (
                          <span className="muted">Application status</span>
                        )}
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
