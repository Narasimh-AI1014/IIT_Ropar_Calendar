import { useEffect } from "react";
import { Check, Globe, Mail } from "lucide-react";
import { Alert, installRipple } from "./ui";

/*
 * Full-screen login with the campus photograph, a large IIT Ropar emblem and the
 * trilingual institute name. The actual Google sign-in control is passed in as
 * `children`, so each app keeps its own working sign-in logic.
 */
export default function LoginLayout({ portal, error, children }) {
  useEffect(() => { installRipple(); }, []);
  const L = portal.login;
  const RoleIcon = L.icon;

  return (
    <div className="lg">
      <div className="lg-bg" aria-hidden="true" />

      <header className="lg-top">
        <span className="lg-gov">An Institute of National Importance · Ministry of Education, Govt. of India</span>
        <nav className="lg-top-links" aria-label="Links">
          <a href="https://www.iitrpr.ac.in/" target="_blank" rel="noreferrer"><Globe /> iitrpr.ac.in</a>
          <a href="https://mail.google.com/a/iitrpr.ac.in" target="_blank" rel="noreferrer"><Mail /> Webmail</a>
        </nav>
      </header>

      <main className="lg-main">
        <section>
          <div className="lg-brand">
            <div className="lg-logo"><img src="/iitrpr-logo.png" alt="IIT Ropar emblem" /></div>
            <div className="lg-names">
              <span className="pa" lang="pa">ਭਾਰਤੀ ਤਕਨਾਲੋਜੀ ਸੰਸਥਾ ਰੋਪੜ</span>
              <span className="hi" lang="hi">भारतीय प्रौद्योगिकी संस्थान रोपड़</span>
              <span className="en">Indian Institute of Technology Ropar</span>
            </div>
          </div>
          <h1 className="lg-title">
            Academic
            <em>Calendar</em>
          </h1>
          <p className="lg-lead">{L.lead}</p>
          <div className="lg-role"><i><RoleIcon /></i> {portal.name}</div>
        </section>

        <section className="lg-card" aria-labelledby="signin-title">
          <div className="lg-card-ico"><RoleIcon /></div>
          <h2 id="signin-title">{L.cardTitle}</h2>
          <p>{L.cardText}</p>
          <div className="gbtn">{children}</div>
          {error && <div className="mt-4"><Alert>{error}</Alert></div>}
          <ul className="lg-notes">
            <li><Check /> <span>Use your <b>@iitrpr.ac.in</b> institute Google account.</span></li>
            {L.notes.map((n) => <li key={n}><Check /> <span>{n}</span></li>)}
          </ul>
          <div className="lg-switch">
            <span>Other portals:</span>
            {portal.otherPortals.map((p) => <a key={p.label} href={p.href}>{p.label}</a>)}
          </div>
        </section>
      </main>

      <footer className="lg-foot">
        <span>© {new Date().getFullYear()} Indian Institute of Technology Ropar · Rupnagar, Punjab 140001</span>
        <span>Academic Calendar · {portal.name}</span>
      </footer>
    </div>
  );
}
