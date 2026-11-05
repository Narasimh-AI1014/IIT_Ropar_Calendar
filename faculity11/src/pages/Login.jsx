import { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { useAuth } from "../context/AuthContext";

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
            setError(e?.response?.data?.message || e?.message || "Sign-in failed.");
          }
        },
      });
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: "outline",
        size: "large",
        text: "signin_with",
        width: 280,
      });
    };

    if (window.google) {
      start();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = start;
    document.body.appendChild(script);
  }, [user]);

  if (user) return <Navigate to="/" replace />;

  return (
    <div className="grid min-h-screen place-items-center bg-slate-900 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-2xl">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-600 text-white">
          <GraduationCap className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-gray-900">Faculty portal</h1>
        <p className="mb-6 mt-1 text-sm text-gray-500">
          IIT Ropar. Post quizzes, class changes and announcements.
        </p>
        <div className="flex justify-center" ref={buttonRef} />
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}
