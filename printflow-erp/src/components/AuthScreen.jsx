import React, { useState } from "react";
import { ShieldCheck, LogIn, UserPlus } from "lucide-react";
import {
  loginWithEmail,
  loginWithGoogle,
  registerAdminWithGoogle,
} from "../authService";

export default function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState("login"); // "login" | "register_admin"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const run = async (action) => {
    setError("");
    setLoading(true);
    try {
      onAuthenticated(await action());
    } catch (err) {
      if (err.code === "auth/popup-closed-by-user" || err.code === "auth/cancelled-popup-request") {
        return;
      }
      if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password" || err.code === "auth/user-not-found") {
        setError("Correo o contraseña incorrectos.");
      } else if (err.code === "auth/weak-password") {
        setError("La contraseña debe tener al menos 6 caracteres.");
      } else {
        setError(err.message || "Error de autenticación.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    run(() => loginWithEmail(email, password));
  };

  const googleButton = (label, action) => (
    <button
      type="button"
      disabled={loading}
      onClick={() => run(action)}
      className="w-full py-2.5 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-50 text-slate-900 font-semibold text-sm transition flex items-center justify-center gap-2"
    >
      <span className="font-bold text-base leading-none">G</span> {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl">
        <div className="mb-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
            <ShieldCheck className="w-3.5 h-3.5" /> PrintFlow ERP • Acceso
          </span>
          <h1 className="text-2xl font-bold mt-3">Control de Producción</h1>
          <p className="text-sm text-slate-400 mt-1">
            Entra con tu cuenta o crea tu espacio de trabajo como administrador con Google.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800 mb-5">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition ${
              mode === "login"
                ? "bg-cyan-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <LogIn className="w-4 h-4" /> Entrar
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register_admin");
              setError("");
            }}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition ${
              mode === "register_admin"
                ? "bg-cyan-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <UserPlus className="w-4 h-4" /> Crear espacio
          </button>
        </div>

        {mode === "register_admin" ? (
          <div className="space-y-4">
            <p className="text-xs text-slate-400">
              Tu cuenta de Google será el único administrador de este espacio.
              Todos los datos quedan asociados a ella y desde "Usuarios y Roles"
              podrás crear las cuentas de tu equipo y asignarles su rol.
            </p>
            {googleButton("Crear espacio con Google", registerAdminWithGoogle)}
          </div>
        ) : (
          <div className="space-y-4">
            {googleButton("Entrar con Google", loginWithGoogle)}
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <div className="flex-1 h-px bg-slate-800" /> o con correo{" "}
              <div className="flex-1 h-px bg-slate-800" />
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Correo electrónico"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm focus:outline-none focus:border-cyan-500"
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Contraseña"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-semibold text-sm transition"
              >
                {loading ? "Procesando..." : "Iniciar sesión"}
              </button>
            </form>
          </div>
        )}

        {error && (
          <div className="mt-4 text-xs text-rose-300 bg-rose-950/60 border border-rose-800/70 rounded-xl p-3">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}