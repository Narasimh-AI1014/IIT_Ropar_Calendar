import { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { PORTAL } from "../config/portal";
import LoginLayout from "../components/LoginLayout";

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export default function Login() {
  const { user, loginWithGoogle } = useAuth();
  const buttonRef = useRef(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) return;
    const start = () => {
      if (!window.google || !buttonRef.current) return;
      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: async (response) => {
          try {
            setError("");
            await loginWithGoogle(response.credential);
          } catch (e) {
            setError(e?.response?.data?.message || e?.response?.data?.error || e?.message || "Sign-in failed.");
          }
        },
      });
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: "outline", size: "large", text: "continue_with", shape: "pill", width: 320, logo_alignment: "left",
      });
    };
    if (window.google) { start(); return; }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = start;
    document.body.appendChild(script);
    return () => { if (script.parentNode) script.parentNode.removeChild(script); };
  }, [user, loginWithGoogle]);

  if (user) return <Navigate to="/" replace />;

  return (
    <LoginLayout portal={PORTAL} error={error}>
      <div data-gis ref={buttonRef} style={{ minHeight: 44, display: "flex", justifyContent: "center" }} />
    </LoginLayout>
  );
}
