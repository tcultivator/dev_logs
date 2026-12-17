"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { loginErrorMessage } from "@/lib/login-error";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || typeof data?.id !== "string") {
        setError(
          typeof data?.error === "string"
            ? data.error
            : "Could not create the account."
        );
        return;
      }

      const result = await signIn("credentials", {
        userId: data.id,
        redirect: false,
      });
      if (result?.error) {
        setError(loginErrorMessage(result.code));
        router.push("/login");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Could not create the account.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-card">
        <div className="masthead-brand">
          <span className="masthead-mark" aria-hidden>
            &lt;/&gt;
          </span>
          <span>
            <strong>DevLog</strong>
            <span>New account</span>
          </span>
        </div>

        <h1>Create an account</h1>
        <p className="auth-lead">
          Name and email are enough. You’ll show up on the sign-in list.
        </p>

        {error ? <div className="error">{error}</div> : null}

        <form onSubmit={onSubmit}>
          <label className="field" htmlFor="signup-name">
            <span>Name</span>
            <input
              id="signup-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              required
              maxLength={191}
            />
          </label>
          <label className="field" htmlFor="signup-email">
            <span>Email</span>
            <input
              id="signup-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
              maxLength={191}
            />
          </label>
          <button className="btn auth-submit" type="submit" disabled={busy}>
            {busy ? "Creating…" : "Create account"}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
