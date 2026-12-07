import React, { useEffect, useState } from "react";
import { Users, UserPlus, X, ShieldCheck } from "lucide-react";
import {
  TEAM_ROLES,
  createTeamMemberAsAdmin,
  fetchWorkspaceUsers,
  updateUserRole,
} from "../authService";

const ROLE_LABELS = {
  admin: "Administrador",
  preprensa: "Preprensa",
  taller: "Taller",
  ventas: "Ventas",
};

export default function RoleManagerModal({ currentUser, onClose }) {
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("preprensa");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const list = await fetchWorkspaceUsers(currentUser.ownerUid);
      setUsers(list);
    } catch (err) {
      setFeedback({
        type: "error",
        text: "No se pudo cargar la lista de usuarios.",
      });
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreateMember = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", text: "" });
    setSubmitting(true);
    try {
      const created = await createTeamMemberAsAdmin({
        name,
        email,
        password,
        role,
        ownerUid: currentUser.ownerUid,
      });
      setUsers((prev) => [...prev, created]);
      setName("");
      setEmail("");
      setPassword("");
      setRole("preprensa");
      setFeedback({
        type: "success",
        text: `Usuario ${created.name} creado con rol ${ROLE_LABELS[created.role]}.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err.code === "auth/email-already-in-use"
            ? "Ese correo ya está registrado."
            : err.message || "Error al crear usuario.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (targetUid, newRole) => {
    setFeedback({ type: "", text: "" });
    try {
      await updateUserRole(targetUid, newRole);
      setUsers((prev) =>
        prev.map((u) => (u.uid === targetUid ? { ...u, role: newRole } : u))
      );
      setFeedback({
        type: "success",
        text: `Rol actualizado a ${ROLE_LABELS[newRole]}.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: "No se pudo actualizar el rol.",
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="text-lg font-bold text-white">
                Gestión de Usuarios y Roles
              </h2>
              <p className="text-xs text-slate-400">
                Crea cuentas del equipo y asigna permisos de planta
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          <form
            onSubmit={handleCreateMember}
            className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-cyan-300">
              <UserPlus className="w-4 h-4" /> Registrar nuevo integrante
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nombre completo"
                className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Correo electrónico"
                className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Contraseña (mín. 6 caracteres)"
                className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500"
              >
                {TEAM_ROLES.map((r) => (
                  <option key={r} value={r}>
                    Rol: {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-semibold text-sm transition"
              >
                {submitting ? "Creando..." : "Crear cuenta y asignar rol"}
              </button>
            </div>
          </form>

          {feedback.text && (
            <div
              className={`text-xs rounded-xl p-3 border ${
                feedback.type === "error"
                  ? "text-rose-300 bg-rose-950/60 border-rose-800"
                  : "text-emerald-300 bg-emerald-950/60 border-emerald-800"
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div>
            <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400" /> Equipo registrado
            </h3>

            {loadingUsers ? (
              <p className="text-sm text-slate-400">Cargando usuarios...</p>
            ) : (
              <div className="divide-y divide-slate-800 border border-slate-800 rounded-xl overflow-hidden">
                {users.map((u) => {
                  const isSelf = u.uid === currentUser?.uid;
                  return (
                    <div
                      key={u.uid}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 bg-slate-950/40"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">
                          {u.name}{" "}
                          {isSelf && (
                            <span className="text-xs text-cyan-400">(Tú)</span>
                          )}
                        </p>
                        <p className="text-xs text-slate-400">{u.email}</p>
                      </div>

                      {u.role === "admin" ? (
                        <span className="px-3 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-300">
                          Administrador
                        </span>
                      ) : (
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.uid, e.target.value)}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 disabled:opacity-60 focus:outline-none focus:border-cyan-500"
                      >
                        {TEAM_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS[r]}
                          </option>
                        ))}
                      </select>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}