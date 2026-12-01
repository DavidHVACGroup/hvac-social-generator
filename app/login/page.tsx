"use client";

import { FormEvent } from "react";

import { signIn } from "next-auth/react";
import { useState } from "react";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("marketing@hvacrecruitment.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSignIn = async () => {
    setLoading(true);
    await signIn("microsoft-entra-id", { redirectTo: "/" });
    setLoading(false);
  };

  const handleSharedSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    const result = await signIn("marketing", { email, password, redirect: false });
    setLoading(false);
    if (result?.error) {
      setError("Those access details were not recognised.");
      return;
    }
    window.location.assign("/");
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
        <form onSubmit={handleSharedSignIn} className="shared-login-form">
          <label htmlFor="shared-email">Team email</label>
          <input id="shared-email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <label htmlFor="shared-password">Shared password</label>
          <input id="shared-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          {error && <p role="alert" className="login-error">{error}</p>}
          <button className="microsoft-signin-button" type="submit" disabled={loading}>
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="login-help">Temporary team access while Microsoft 365 sign-in is being configured.</p>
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

