import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CircleCheck, Info, Loader2, X } from "lucide-react";

/* ------------------------------------------------------------------ helpers */

export const initials = (name = "") =>
  name.replace(/^((dr|prof|mr|ms|mrs)\.?\s+)+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "IR";

/* First name without an honorific: "Dr. Ananya Verma" -> "Ananya". */
export const firstName = (name = "") => name.replace(/^((dr|prof|mr|ms|mrs|shri|smt)\.?\s+)+/i, "").split(/\s+/)[0] || "";

export const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

const isoOf = (n) => `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
export const todayISO = () => isoOf(new Date());
export const addDaysISO = (days) => { const n = new Date(); n.setDate(n.getDate() + days); return isoOf(n); };

/* Parses "yyyy-MM-dd" as a local date (no UTC shift). */
export function toDate(iso) {
  if (!iso) return null;
  const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
}
export const longDate = (iso) => toDate(iso)?.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) ?? "";
export const monthLabel = (iso) => toDate(iso)?.toLocaleDateString("en-IN", { month: "long", year: "numeric" }) ?? "No date";
export const daysFromToday = (iso) => {
  const d = toDate(iso); if (!d) return null;
  const t = toDate(todayISO());
  return Math.round((d - t) / 86400000);
};
export const relDay = (iso) => {
  const n = daysFromToday(iso);
  if (n === null) return "";
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  return n > 0 ? `In ${n} days` : `${-n} days ago`;
};

/* --------------------------------------------------------- ripple (global) */

let rippleInstalled = false;
/* Adds an expanding ink ripple to every .btn on press. Safe to call many times. */
export function installRipple() {
  if (rippleInstalled || typeof document === "undefined") return;
  rippleInstalled = true;
  document.addEventListener("pointerdown", (e) => {
    const btn = e.target.closest?.(".btn");
    if (!btn || btn.disabled || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = btn.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2.2;
    const s = document.createElement("span");
    s.className = "ripple";
    s.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
    btn.appendChild(s);
    setTimeout(() => s.remove(), 650);
  });
}

/* ---------------------------------------------------- scroll reveal (global) */

/* Fades .reveal elements in as they scroll into view. Re-scans when the page changes. */
export function useReveal(dep) {
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }),
      { rootMargin: "0px 0px -40px 0px", threshold: 0.05 }
    );
    const scan = () => document.querySelectorAll(".reveal:not(.in)").forEach((el) => io.observe(el));
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, [dep]);
}

/* ----------------------------------------------------------------- Button */

export function Button({ variant = "primary", size, icon: Icon, iconRight: IconRight, iconClass = "i-pop", loading, block, className = "", children, ...rest }) {
  const cls = ["btn", `btn-${variant}`, size && `btn-${size}`, block && "btn-block", loading && "is-loading", !children && "btn-icon", className].filter(Boolean).join(" ");
  return (
    <button className={cls} disabled={loading || rest.disabled} aria-busy={loading || undefined} {...rest}>
      {loading ? <Loader2 className="spin" /> : Icon && <Icon className={iconClass} />}
      {children && <span className="label">{children}</span>}
      {IconRight && !loading && <IconRight className="i-move" />}
    </button>
  );
}

export function ButtonLink({ to, variant = "primary", size, icon: Icon, iconRight: IconRight, className = "", children, ...rest }) {
  const cls = ["btn", `btn-${variant}`, size && `btn-${size}`, className].filter(Boolean).join(" ");
  return (
    <Link to={to} className={cls} {...rest}>
      {Icon && <Icon className="i-pop" />}
      <span className="label">{children}</span>
      {IconRight && <IconRight className="i-move" />}
    </Link>
  );
}

/* ------------------------------------------------------------ Page pieces */

export function PageHero({ crumbs = [], eyebrow, title, lead, actions, aside, children }) {
  return (
    <section className="hero rise">
      <span className="hero-orb o1" aria-hidden="true" />
      <span className="hero-orb o2" aria-hidden="true" />
      <div className="hero-grid">
        <div className="hero-main">
          {crumbs.length > 0 && (
            <nav className="hero-crumbs" aria-label="Breadcrumb">
              {crumbs.map((c, i) => (c.to && i < crumbs.length - 1 ? <Link key={c.label} to={c.to}>{c.label}</Link> : <span key={c.label} aria-current={i === crumbs.length - 1 ? "page" : undefined}>{c.label}</span>))}
            </nav>
          )}
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          {title && <h1>{title}</h1>}
          {lead && <p className="lead">{lead}</p>}
          {children}
        </div>
        {actions && <div className="hero-actions">{actions}</div>}
        {aside}
      </div>
    </section>
  );
}

export function SectionTitle({ title, children }) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

export function Card({ title, sub, action, children, className = "", bodyClass = "card-body", ...rest }) {
  return (
    <section className={`card ${className}`} {...rest}>
      {(title || action) && (
        <div className="card-head">
          <div className="min-w-0">
            {title && <h2>{title}</h2>}
            {sub && <p>{sub}</p>}
          </div>
          {action}
        </div>
      )}
      {bodyClass ? <div className={bodyClass}>{children}</div> : children}
    </section>
  );
}

const ALERT_ICON = { bad: AlertTriangle, warn: AlertTriangle, ok: CircleCheck, info: Info };
export function Alert({ tone = "bad", icon, children, action }) {
  const Icon = icon || ALERT_ICON[tone] || Info;
  return (
    <div className={`alert alert-${tone}`} role={tone === "bad" ? "alert" : "status"}>
      <Icon />
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}

export function Field({ label, optional, hint, children }) {
  return (
    <label className="field">
      <span className="field-label">{label} {optional && <em>optional</em>}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function EmptyState({ icon: Icon = Info, title, children, action }) {
  return (
    <div className="empty">
      <div className="empty-ico"><Icon /></div>
      {title && <h3>{title}</h3>}
      {children && <p>{children}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function SuccessCard({ title, children, action }) {
  return (
    <div className="card success">
      <div className="success-ico">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
      </div>
      <h2>{title}</h2>
      <p>{children}</p>
      {action && <div className="mt-6 flex flex-wrap justify-center gap-2.5">{action}</div>}
    </div>
  );
}

/* Animated number that counts up when it first appears. */
export function CountUp({ value, duration = 900 }) {
  const [shown, setShown] = useState(typeof value === "number" ? 0 : value);
  useEffect(() => {
    if (typeof value !== "number") { setShown(value); return; }
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setShown(value); return; }
    let raf; const t0 = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / duration);
      setShown(Math.round(value * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return typeof shown === "number" ? shown.toLocaleString("en-IN") : shown;
}

export function Stat({ label, value, sub, icon: Icon, color, progress, i = 0, loading }) {
  return (
    <div className="stat rise" style={{ "--i": i, ...(color ? { "--c": color } : {}) }}>
      <div className="stat-top">
        <span>{label}</span>
        {Icon && <span className="stat-ico"><Icon /></span>}
      </div>
      <div className="stat-val" style={typeof value === "string" ? { fontSize: 20, lineHeight: 1.3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } : undefined}>{loading ? <span className="skel inline-block h-8 w-16 align-middle" /> : <CountUp value={value} />}</div>
      {sub && <div className="stat-sub">{sub}</div>}
      {typeof progress === "number" && <div className="stat-bar"><i style={{ width: `${Math.max(4, Math.min(100, progress))}%` }} /></div>}
    </div>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function DateBlock({ date, past }) {
  const d = toDate(date);
  return (
    <div className={`date ${past ? "past" : ""}`} aria-hidden="true">
      <span className="date-m">{d ? MONTHS[d.getMonth()] : "—"}</span>
      <span className="date-d">{d ? d.getDate() : "?"}</span>
      <span className="date-w">{d ? WEEKDAYS[d.getDay()] : ""}</span>
    </div>
  );
}

export function SkeletonRows({ rows = 4 }) {
  return (
    <div aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="row">
          <div className="skel" style={{ width: 58, height: 70, borderRadius: 14 }} />
          <div className="flex-1 space-y-2 pt-1">
            <div className="skel" style={{ height: 16, width: `${60 - i * 7}%` }} />
            <div className="skel" style={{ height: 12, width: "40%" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonPage() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="skel" style={{ height: 180, borderRadius: 28 }} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="skel" style={{ height: 120, borderRadius: 20 }} />)}
      </div>
      <div className="skel" style={{ height: 320, borderRadius: 20 }} />
    </div>
  );
}

/* ------------------------------------------------------------------ Modal */

export function Modal({ open, onClose, title, sub, icon: Icon, tone = "acc", wide, children, footer, labelledBy = "modal-title" }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
      if (e.key === "Tab" && ref.current) {
        const f = ref.current.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])");
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    setTimeout(() => ref.current?.querySelector("[data-autofocus], input, select, textarea, .modal-foot .btn:last-child")?.focus(), 30);
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; prev?.focus?.(); };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div className={`modal ${wide ? "wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby={labelledBy} ref={ref}>
        <button className="btn btn-ghost btn-sm btn-icon round modal-x" onClick={onClose} aria-label="Close"><X /></button>
        <div className="modal-head">
          {Icon && <div className={`modal-ico ${tone}`}><Icon /></div>}
          <div className="min-w-0 pr-8">
            <h2 id={labelledBy}>{title}</h2>
            {sub && <p>{sub}</p>}
          </div>
        </div>
        {children && <div className="modal-body">{children}</div>}
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/* ------------------------------------------- Confirm dialog + toast provider */

const FeedbackCtx = createContext({ confirm: async () => window.confirm("Are you sure?"), toast: () => {} });

export function FeedbackProvider({ children }) {
  const [dlg, setDlg] = useState(null);
  const [toasts, setToasts] = useState([]);

  const confirm = useCallback(
    (opts) => new Promise((resolve) => setDlg({ confirmLabel: "Confirm", cancelLabel: "Keep it", tone: "danger", ...opts, resolve })),
    []
  );
  const close = (v) => { dlg?.resolve(v); setDlg(null); };

  const toast = useCallback((message, tone = "ok") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const TIcon = { ok: CircleCheck, bad: AlertTriangle, info: Info };

  return (
    <FeedbackCtx.Provider value={{ confirm, toast }}>
      {children}
      <Modal
        open={!!dlg}
        onClose={() => close(false)}
        title={dlg?.title}
        sub={dlg?.message}
        icon={dlg?.icon || AlertTriangle}
        tone={dlg?.tone === "danger" ? "danger" : "acc"}
        labelledBy="confirm-title"
        footer={
          <>
            <Button variant="secondary" onClick={() => close(false)}>{dlg?.cancelLabel}</Button>
            <Button variant={dlg?.tone === "danger" ? "danger-solid" : "primary"} onClick={() => close(true)} data-autofocus>{dlg?.confirmLabel}</Button>
          </>
        }
      />
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => {
          const I = TIcon[t.tone] || Info;
          return <div key={t.id} className={`toast toast-${t.tone}`}><I /> <span>{t.message}</span></div>;
        })}
      </div>
    </FeedbackCtx.Provider>
  );
}

export const useConfirm = () => useContext(FeedbackCtx).confirm;
export const useToast = () => useContext(FeedbackCtx).toast;
