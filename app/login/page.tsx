"use client";

import { FormEvent } from "react";

import { signIn } from "next-auth/react";
import { useState } from "react";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("marketing@hvacrecruitment.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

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
          Sign in with the shared marketing team credentials to create a
          branded social graphic.
        </p>
        <form onSubmit={handleSharedSignIn} className="shared-login-form">
          <label htmlFor="shared-email">Team email</label>
          <input
            id="shared-email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <label htmlFor="shared-password">Shared password</label>
          <input
            id="shared-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          {error && <p role="alert" className="login-error">{error}</p>}
          <button className="microsoft-signin-button" type="submit" disabled={loading}>
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="login-help">
          Use the shared credentials provided by your app administrator.
        </p>
      </section>
    </main>
  );
}

