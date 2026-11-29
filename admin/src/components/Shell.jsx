import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { CalendarDays, ChevronDown, ExternalLink, Globe, LogOut, Menu, X } from "lucide-react";
import { FeedbackProvider, initials, installRipple, useReveal } from "./ui";

const LOGO = "/iitrpr-logo.png";

function UserMenu({ user, portal, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <div className="menu" ref={ref}>
      <button className="menu-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu">
        <span className="avatar">{user?.picture ? <img src={user.picture} alt="" referrerPolicy="no-referrer" /> : initials(user?.name)}</span>
        <span className="menu-btn-meta">
          <b>{user?.name || "Signed in"}</b>
          <span>{portal.role}</span>
        </span>
        <ChevronDown className="chev" />
      </button>
      {open && (
        <div className="menu-pop" role="menu">
          <div className="menu-head">
            <span className="avatar">{user?.picture ? <img src={user.picture} alt="" referrerPolicy="no-referrer" /> : initials(user?.name)}</span>
            <div className="min-w-0">
              <b>{user?.name}</b>
              <span>{user?.email}</span>
            </div>
          </div>
          <a className="menu-item" href="https://www.iitrpr.ac.in/" target="_blank" rel="noreferrer" role="menuitem"><Globe /> IIT Ropar website <ExternalLink className="ml-auto" style={{ width: 14, height: 14 }} /></a>
          <button className="menu-item danger" onClick={onLogout} role="menuitem"><LogOut /> Sign out</button>
        </div>
      )}
    </div>
  );
}

/* The shared application frame: dark campus sidebar, glass top bar, animated content area. */
export default function AppShell({ portal, user, onLogout, children }) {
  const { pathname, search } = useLocation();
  const [navOpen, setNavOpen] = useState(false);
  useEffect(() => { installRipple(); }, []);
  useEffect(() => { setNavOpen(false); window.scrollTo?.(0, 0); }, [pathname]);
  useReveal(pathname);

  const match = (n) => (n.end ? pathname === n.to : pathname === n.to || pathname.startsWith(n.to + "/"));
  const current = [...portal.nav].sort((a, b) => b.to.length - a.to.length).find(match) || portal.nav[0];
  const today = new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

  return (
    <FeedbackProvider>
      <div className={`app ${navOpen ? "nav-open" : ""}`}>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[999] btn btn-primary">Skip to content</a>

        <aside className="sb" aria-label="Main navigation">
          <div className="sb-bg" aria-hidden="true" />
          <Link to="/" className="sb-brand">
            <img className="sb-logo" src={LOGO} alt="IIT Ropar emblem" />
            <span className="sb-brand-text">
              <b>IIT Ropar</b>
              <span>Academic Calendar</span>
            </span>
          </Link>
          <span className="sb-role"><i /> {portal.workspace}</span>

          <div className="sb-label">Menu</div>
          <nav className="sb-nav">
            {portal.nav.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `sb-link ${isActive ? "active" : ""}`}>
                <n.icon /> <span>{n.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="sb-foot">
            <div className="sb-user">
              <span className="avatar">{user?.picture ? <img src={user.picture} alt="" referrerPolicy="no-referrer" /> : initials(user?.name)}</span>
              <div className="sb-user-meta">
                <b>{user?.name || "Signed in"}</b>
                <span>{user?.email}</span>
              </div>
              <button className="btn btn-glass btn-sm btn-icon" onClick={onLogout} aria-label="Sign out" title="Sign out"><LogOut /></button>
            </div>
          </div>
        </aside>
        <div className="sb-scrim" onClick={() => setNavOpen(false)} aria-hidden="true" />

        <div className="main">
          <header className="tb">
            <button className="btn btn-secondary btn-icon tb-menu" onClick={() => setNavOpen((o) => !o)} aria-label={navOpen ? "Close menu" : "Open menu"} aria-expanded={navOpen}>
              {navOpen ? <X /> : <Menu />}
            </button>
            <div className="tb-title">
              <span>{portal.name}</span>
              <b>{current.label}</b>
            </div>
            <div className="tb-right">
              <span className="tb-date"><CalendarDays /> {today}</span>
              {portal.topAction && pathname !== portal.topAction.to && (
                <Link to={portal.topAction.to} className="btn btn-primary btn-sm hidden sm:inline-flex"><portal.topAction.icon className="i-spin" /> <span className="label">{portal.topAction.label}</span></Link>
              )}
              <UserMenu user={user} portal={portal} onLogout={onLogout} />
            </div>
          </header>

          <main id="main" className="content">
            <div key={pathname + search} className="page-in">{children}</div>
          </main>

          <footer className="app-foot">
            <span>© {new Date().getFullYear()} Indian Institute of Technology Ropar · Rupnagar, Punjab</span>
            <span><a href="https://www.iitrpr.ac.in/" target="_blank" rel="noreferrer">iitrpr.ac.in</a> · {portal.name}</span>
          </footer>
        </div>

        {portal.bottomNav && (
          <nav className="bn" aria-label="Quick navigation">
            {portal.nav.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => (isActive ? "active" : "")}>
                <n.icon /> {n.short || n.label}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </FeedbackProvider>
  );
}
