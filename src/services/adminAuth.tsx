"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { LockKeyhole, Loader2 } from "lucide-react";
import { clientAuth, firebaseClientReady } from "@/lib/firebaseClient";

interface Ctx {
  user: User;
  /** fetch con el token de administradora ya puesto */
  api: (path: string, init?: RequestInit) => Promise<Response>;
  logout: () => Promise<void>;
}
const AuthCtx = createContext<Ctx | null>(null);

export function useAdminAuth() {
  const c = useContext(AuthCtx);
  if (!c) throw new Error("useAdminAuth fuera de AdminAuthGate");
  return c;
}

/** Bloquea el panel hasta que entra una cuenta de administradora. */
export function AdminAuthGate({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    if (!firebaseClientReady) return setUser(null);
    return onAuthStateChanged(clientAuth(), (u) => setUser(u));
  }, []);

  const api = useCallback(
    async (path: string, init?: RequestInit) => {
      const token = await user!.getIdToken();
      return fetch(path, {
        ...init,
        headers: { ...(init?.headers ?? {}), Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        cache: "no-store",
      });
    },
    [user],
  );

  if (user === undefined)
    return (
      <div className="a-login">
        <Loader2 className="spin" />
      </div>
    );
  if (!user) return <Login />;
  return <AuthCtx.Provider value={{ user, api, logout: () => signOut(clientAuth()) }}>{children}</AuthCtx.Provider>;
}

function Login() {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseClientReady) return setMsg("El acceso se está activando. Vuelve a intentarlo en unos minutos.");
    setBusy(true);
    setMsg(null);
    try {
      await signInWithEmailAndPassword(clientAuth(), email.trim(), pass);
    } catch {
      setMsg("Email o contraseña incorrectos.");
    }
    setBusy(false);
  };
  const google = async () => {
    setMsg(null);
    try {
      await signInWithPopup(clientAuth(), new GoogleAuthProvider());
    } catch {
      setMsg("No se pudo entrar con Google. Inténtalo de nuevo.");
    }
  };
  const reset = async () => {
    if (!email.trim()) return setMsg("Escribe tu email y vuelve a pulsar.");
    try {
      await sendPasswordResetEmail(clientAuth(), email.trim());
      setMsg("Te hemos enviado un email para crear una contraseña nueva.");
    } catch {
      setMsg("No se pudo enviar el email.");
    }
  };

  return (
    <div className="a-login">
      <form className="a-login-card" onSubmit={submit}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="a-login-logo" src="/img/wordmark-dark.webp" alt="O Millo Rebelde" width={160} height={90} />
        <p className="a-sub">Panel de gestión · solo administración</p>
        <button type="button" className="a-login-btn a-login-google" onClick={google}>
          Entrar con Google
        </button>
        <p className="a-login-or">o con email y contraseña</p>
        <label className="a-field">
          <span>Email</span>
          <input className="a-input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="a-field">
          <span>Contraseña</span>
          <input className="a-input" type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} required />
        </label>
        {msg && <p className="a-login-msg">{msg}</p>}
        <button className="a-login-btn" disabled={busy}>
          {busy ? "Entrando…" : "Entrar"}
        </button>
        <button type="button" className="a-link" onClick={reset}>
          He olvidado mi contraseña
        </button>
      </form>
    </div>
  );
}
