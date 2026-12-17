"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { loginErrorMessage } from "@/lib/login-error";

type SelectUser = {
  id: string;
  email: string;
  name: string | null;
  role: "user" | "admin";
};

export default function AuthScreen() {
  const router = useRouter();
  const [users, setUsers] = useState<SelectUser[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/auth/users");
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          if (!cancelled) {
            setError(
              typeof data?.error === "string"
                ? data.error
                : "Could not load users."
            );
          }
          return;
        }
        if (!cancelled) {
          setUsers(Array.isArray(data) ? data : []);
        }
      } catch {
        if (!cancelled) setError("Could not load users.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function selectUser(user: SelectUser) {
    setError("");
    setBusyId(user.id);
    try {
      const result = await signIn("credentials", {
        userId: user.id,
        redirect: false,
      });
      if (result?.error) {
        setError(loginErrorMessage(result.code));
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Could not switch to that user.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-card auth-card-select">
        <div className="masthead-brand">
          <span className="masthead-mark" aria-hidden>
            &lt;/&gt;
          </span>
          <span>
            <strong>DevLog</strong>
            <span>Choose who you are</span>
          </span>
        </div>

        <h1>Who&apos;s logging?</h1>
        <p className="auth-lead">
          Pick a user to continue. No email or password needed.
        </p>

        {error ? <div className="error">{error}</div> : null}

        {loading ? (
          <p className="auth-note">Loading users…</p>
        ) : users.length === 0 ? (
          <p className="auth-note">No users yet. Create an account to start.</p>
        ) : (
          <ul className="user-select-list">
            {users.map((user) => {
              const label = user.name?.trim() || user.email;
              const busy = busyId === user.id;
              return (
                <li key={user.id}>
                  <button
                    type="button"
                    className="user-select-item"
                    disabled={busyId !== null}
                    onClick={() => void selectUser(user)}
                  >
                    <span className="user-select-avatar" aria-hidden>
                      {label.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="user-select-copy">
                      <strong>{label}</strong>
                      {user.name?.trim() ? <span>{user.email}</span> : null}
                    </span>
                    <span className="user-select-meta">
                      {busy ? "Opening…" : user.role === "admin" ? "Admin" : "Continue"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <p className="auth-switch">
          New here? <Link href="/signup">Create an account</Link>
        </p>
      </section>
    </main>
  );
}
