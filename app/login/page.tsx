"use client";

import { getProviders, signIn } from "next-auth/react";
import { useEffect, useState } from "react";

type SignInProvider = {
  id: string;
  name: string;
};

export default function LoginPage() {
  const [provider, setProvider] = useState<SignInProvider | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const error = new URLSearchParams(window.location.search).get("error");
    if (error === "AccessDenied") {
      setMessage("This Microsoft 365 account is not enabled for the generator yet. Contact the app administrator.");
    } else if (error) {
      setMessage("Microsoft sign-in could not be completed. Please try again or contact the app administrator.");
    }

    getProviders()
      .then((availableProviders) => {
        const entra = availableProviders?.["microsoft-entra-id"];
        setProvider(entra ? { id: entra.id, name: entra.name } : null);
      })
      .catch(() => setProvider(null))
      .finally(() => setLoading(false));
  }, []);

  const handleSignIn = async () => {
    if (!provider) return;
    setSigningIn(true);
    await signIn(provider.id, { redirectTo: "/" });
    setSigningIn(false);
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
          Sign in with your HVAC Recruitment Microsoft 365 account to create a branded social post.
        </p>

        {message && <p role="alert" className="login-error">{message}</p>}

        {provider ? (
          <button
            className="microsoft-signin-button"
            type="button"
            disabled={signingIn}
            onClick={handleSignIn}
          >
            {signingIn ? "Connecting to Microsoft…" : "Sign in with Microsoft 365"}
          </button>
        ) : (
          <p className="login-help">
            {loading
              ? "Checking Microsoft sign-in…"
              : "Microsoft sign-in is not configured yet. Check the Entra settings in .env.local, then restart the app."}
          </p>
        )}
        <p className="login-help">
          Use your company account. Access is limited to approved staff accounts.
        </p>
      </section>
    </main>
  );
}
