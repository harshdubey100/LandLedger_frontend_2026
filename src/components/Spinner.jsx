export default function Spinner({ label = "Loading...", small = false }) {
  return <span className={`spinner-wrap ${small ? "spinner-small" : ""}`} role="status" aria-live="polite">
    <span className="spinner" aria-hidden="true" />{label}
  </span>;
}
