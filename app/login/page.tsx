"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    setLoading(true);
    await signIn("microsoft-entra-id", { redirectTo: "/" });
    setLoading(false);
  };

  return (
    <main className="login-page">
      <section className="login-card">
        <img
          className="login-logo"
          src="/assets/hvac-logo-white.png"
          alt="HVAC Recruitment"
        />
        <p className="login-eyebrow">STAFF ACCESS</p>
        <h1>HVAC Social Generator</h1>
        <p className="login-copy">
          Sign in with your approved company Microsoft 365 account to create a
          branded social graphic.
        </p>
        <button
          className="microsoft-signin-button"
          type="button"
          disabled={loading}
          onClick={handleSignIn}
        >
          {loading ? "Connecting to Microsoft…" : "Sign in with Microsoft 365"}
        </button>
        <p className="login-help">
          If your company account is not enabled yet, contact the app admin.
        </p>
      </section>
    </main>
  );
}
