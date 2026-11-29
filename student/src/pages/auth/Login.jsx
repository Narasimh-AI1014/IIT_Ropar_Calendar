import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { Loader2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { PORTAL } from "../../config/portal";
import LoginLayout from "../../components/LoginLayout";

export default function Login() {
  const { user, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;

  const handleSuccess = async (response) => {
    setError(""); setBusy(true);
    try { await loginWithGoogle(response.credential); navigate("/"); }
    catch (err) { setError(err.response?.data?.message || err.message || "Sign-in failed. Please try again."); }
    finally { setBusy(false); }
  };

  return (
    <LoginLayout portal={PORTAL} error={error}>
      {busy ? (
        <div className="gbtn-busy"><Loader2 className="spin" size={20} /> Signing you in…</div>
      ) : (
        <GoogleLogin
          onSuccess={handleSuccess}
          onError={() => setError("Google sign-in failed. Please try again.")}
          theme="outline"
          size="large"
          text="continue_with"
          shape="pill"
          width="320"
        />
      )}
    </LoginLayout>
  );
}
