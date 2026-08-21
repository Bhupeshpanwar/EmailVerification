import React, { useState, useEffect, useRef } from "react";
import "./App.css";

const API_BASE = "http://localhost:5000/api";

export default function App() {
  // step: "email" -> "otp" -> "verified"
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null); // { type: "success" | "error", message }
  const [resendTimer, setResendTimer] = useState(0);
  const toastTimeoutRef = useRef(null);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setInterval(() => setResendTimer((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [resendTimer]);

  function showToast(type, message) {
    setToast({ type, message });
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToast(null), 4000);
  }

  async function sendOtp(e) {
    e?.preventDefault();
    setError("");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.message || "Failed to send OTP.");
        return;
      }

      setStep("otp");
      setResendTimer(30);
      showToast("success", "OTP sent! Check your inbox.");
    } catch (err) {
      setError("Could not reach the server. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e) {
    e?.preventDefault();
    setError("");

    if (otp.trim().length !== 6) {
      setError("Enter the 6-digit code sent to your email.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.message || "Verification failed.");
        return;
      }

      setStep("verified");
      showToast("success", "Email verified successfully!");
    } catch (err) {
      setError("Could not reach the server. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }

  async function resendOtp() {
    if (resendTimer > 0) return;
    setOtp("");
    await sendOtp();
  }

  function startOver() {
    setStep("email");
    setEmail("");
    setOtp("");
    setError("");
    setResendTimer(0);
  }

  return (
    <div className="page">
      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.type === "success" ? "✅" : "⚠️"} {toast.message}
        </div>
      )}

      <div className="card">
        <h1 className="title">Email Verification</h1>

        {step === "email" && (
          <form onSubmit={sendOtp} className="form">
            <p className="subtitle">Enter your email to receive a one-time code.</p>
            <label className="label" htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
              autoFocus
            />
            {error && <p className="error">{error}</p>}
            <button type="submit" className="button" disabled={loading}>
              {loading ? "Sending..." : "Send OTP"}
            </button>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={verifyOtp} className="form">
            <p className="subtitle">
              We sent a 6-digit code to <strong>{email}</strong>
            </p>
            <label className="label" htmlFor="otp">Verification code</label>
            <input
              id="otp"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="123456"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              className="input otp-input"
              autoFocus
            />
            {error && <p className="error">{error}</p>}
            <button type="submit" className="button" disabled={loading}>
              {loading ? "Verifying..." : "Verify Email"}
            </button>

            <div className="row">
              <button
                type="button"
                className="link-button"
                onClick={resendOtp}
                disabled={resendTimer > 0}
              >
                {resendTimer > 0 ? `Resend OTP in ${resendTimer}s` : "Resend OTP"}
              </button>
              <button type="button" className="link-button" onClick={startOver}>
                Change email
              </button>
            </div>
          </form>
        )}

        {step === "verified" && (
          <div className="verified-box">
            <div className="check-circle">✓</div>
            <h2>Email Verified!</h2>
            <p className="subtitle">
              <strong>{email}</strong> has been successfully verified.
            </p>
            <button className="button" onClick={startOver}>
              Verify another email
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
