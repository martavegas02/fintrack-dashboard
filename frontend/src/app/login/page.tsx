"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: { client_id: string; callback: (response: { credential: string }) => void }) => void;
          renderButton: (element: HTMLElement | null, options?: Record<string, unknown>) => void;
          prompt: () => void;
        };
      };
    };
  }
}

export default function LoginPage() {
  const router = useRouter();
  const { login, loginGoogle } = useAuth();
  const [email, setEmail] = useState("demo@fintrack.app");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = useCallback(
    async (response: { credential: string }) => {
      try {
        setLoading(true);
        setError("");
        await loginGoogle(response.credential);
        router.push("/");
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo iniciar sesión con Google");
      } finally {
        setLoading(false);
      }
    },
    [loginGoogle, router]
  );

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) {
      return;
    }

    const existingScript = document.getElementById("google-identity-script");
    const initGoogleButton = () => {
      if (!window.google) {
        return;
      }

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleGoogleLogin,
      });

      const buttonContainer = document.getElementById("google-signin-button");
      if (buttonContainer) {
        window.google.accounts.id.renderButton(buttonContainer, {
          theme: "outline",
          size: "large",
          width: "100%",
          text: "continue_with",
          shape: "pill",
        });
      }
    };

    if (existingScript) {
      initGoogleButton();
      return;
    }

    const script = document.createElement("script");
    script.id = "google-identity-script";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = initGoogleButton;
    document.body.appendChild(script);
  }, [handleGoogleLogin]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      await login(email, password);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl shadow-slate-950/40">
        <div className="mb-6">
          <p className="text-sm uppercase tracking-[0.2em] text-cyan-400">FinTrack</p>
          <h1 className="mt-3 text-3xl font-bold">Inicia sesión</h1>
        </div>

        <div className="mb-5 space-y-3">
          <div id="google-signin-button" className="min-h-[44px]" />
          {!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && (
            <p className="text-xs text-amber-300">Configura NEXT_PUBLIC_GOOGLE_CLIENT_ID para activar Google Sign-In.</p>
          )}
        </div>

        <div className="mb-4 flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-slate-500">
          <span className="h-px flex-1 bg-slate-700" />
          o
          <span className="h-px flex-1 bg-slate-700" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-2 block text-sm text-slate-300">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-slate-100 outline-none ring-0 transition focus:border-cyan-500"
              placeholder="tu@correo.com"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">Contraseña</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-slate-100 outline-none ring-0 transition focus:border-cyan-500"
              placeholder="••••••••"
              required
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-cyan-500 px-4 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-sm text-slate-300">
          Usuario de prueba: <span className="font-medium text-cyan-300">demo@fintrack.app</span>
          <br />
          Contraseña: <span className="font-medium text-cyan-300">password123</span>
        </div>
      </div>
    </main>
  );
}
