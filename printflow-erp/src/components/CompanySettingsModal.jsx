import React, { useState } from "react";
import { X } from "lucide-react";

const inputCls =
  "w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#00AEEF] focus:bg-white";

function Field({ label, value, onChange, placeholder, className = "" }) {
  return (
    <div className={className}>
      <label className="block text-xs font-semibold text-slate-700 mb-1">
        {label}
      </label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={inputCls}
      />
    </div>
  );
}

// Datos de la empresa que aparecen en el PDF de la cotización (solo administrador).
export default function CompanySettingsModal({ company, onSave, onClose }) {
  const [form, setForm] = useState({
    name: company?.name || "",
    rut: company?.rut || "",
    giro: company?.giro || "",
    address: company?.address || "",
    bank: {
      holder: company?.bank?.holder || "",
      rut: company?.bank?.rut || "",
      bank: company?.bank?.bank || "",
      accountType: company?.bank?.accountType || "",
      accountNumber: company?.bank?.accountNumber || "",
    },
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const setBank = (k) => (v) =>
    setForm((f) => ({ ...f, bank: { ...f.bank, [k]: v } }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      setError(`No se pudo guardar. (${err.code || err.message})`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 max-h-[90dvh] overflow-y-auto shadow-xl"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Datos de la empresa</h2>
            <p className="text-xs text-slate-500">Aparecen en el PDF de las cotizaciones.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Nombre / Razón social" value={form.name} onChange={set("name")} className="sm:col-span-2" />
          <Field label="RUT" value={form.rut} onChange={set("rut")} />
          <Field label="Giro" value={form.giro} onChange={set("giro")} placeholder="Publicidad gráfica" />
          <Field label="Dirección" value={form.address} onChange={set("address")} className="sm:col-span-2" />
        </div>

        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide pt-1">
          Datos para transferencia
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Titular" value={form.bank.holder} onChange={setBank("holder")} />
          <Field label="RUT titular" value={form.bank.rut} onChange={setBank("rut")} />
          <Field label="Banco" value={form.bank.bank} onChange={setBank("bank")} />
          <Field label="Tipo de cuenta" value={form.bank.accountType} onChange={setBank("accountType")} placeholder="Cuenta Vista" />
          <Field label="N° de cuenta" value={form.bank.accountNumber} onChange={setBank("accountNumber")} className="sm:col-span-2" />
        </div>

        {error && (
          <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-[#00AEEF] hover:bg-[#0095D9] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
          >
            {saving ? "Guardando..." : "Guardar"}
          </button>
        </div>
      </form>
    </div>
  );
}
