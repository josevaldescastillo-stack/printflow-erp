import React, { useRef, useState } from "react";
import { X, Upload, Trash2, Eye } from "lucide-react";
import {
  DEFAULT_BRANDING,
  PALETTES,
  TEMPLATES,
  fileToLogo,
} from "../lib/branding";
import { previewQuotePdf } from "../lib/quotePdf";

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

const SectionTitle = ({ children }) => (
  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide pt-1">
    {children}
  </h3>
);

// Miniatura esquemática de cada plantilla
function TemplateThumb({ id, primary, accent }) {
  return (
    <svg viewBox="0 0 60 80" className="w-full h-auto rounded border border-slate-200 bg-white">
      {id === "clasico" && (
        <>
          <rect x="6" y="6" width="22" height="3" fill="#bbb" />
          <rect x="6" y="12" width="48" height="5" fill={primary} />
          <rect x="6" y="20" width="48" height="10" fill="none" stroke="#ccc" />
          <rect x="6" y="34" width="48" height="5" fill={primary} />
          <rect x="6" y="39" width="48" height="6" fill={primary} opacity=".1" />
          <rect x="6" y="51" width="48" height="6" fill={primary} opacity=".1" />
          <rect x="34" y="64" width="20" height="3" fill={primary} />
        </>
      )}
      {id === "moderno" && (
        <>
          <rect x="6" y="6" width="22" height="3" fill="#bbb" />
          <rect x="6" y="14" width="26" height="6" fill={primary} />
          <rect x="6" y="23" width="48" height="1.5" fill={accent} />
          <rect x="6" y="30" width="48" height="1" fill="#ddd" />
          <rect x="6" y="38" width="48" height="5" fill={primary} />
          <rect x="6" y="46" width="48" height="1" fill="#ddd" />
          <rect x="6" y="52" width="48" height="1" fill="#ddd" />
          <rect x="30" y="60" width="24" height="12" fill={primary} opacity=".12" />
          <rect x="30" y="60" width="1.5" height="12" fill={accent} />
        </>
      )}
      {id === "minimalista" && (
        <>
          <rect x="6" y="6" width="22" height="3" fill="#bbb" />
          <rect x="6" y="14" width="20" height="4" fill={primary} />
          <rect x="6" y="21" width="48" height="0.8" fill={primary} />
          <rect x="6" y="28" width="48" height="1" fill="#ddd" />
          <rect x="6" y="36" width="48" height="0.8" fill={primary} />
          <rect x="6" y="44" width="48" height="1" fill="#ddd" />
          <rect x="6" y="52" width="48" height="1" fill="#ddd" />
          <rect x="38" y="64" width="16" height="3" fill={primary} />
        </>
      )}
    </svg>
  );
}

// Datos y apariencia de la empresa para el PDF de las cotizaciones (solo administrador).
export default function CompanySettingsModal({ company, onSave, onClose }) {
  const fileRef = useRef(null);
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
    logo: company?.logo || "",
    logoW: company?.logoW || 0,
    logoH: company?.logoH || 0,
    logoPosition: company?.logoPosition || DEFAULT_BRANDING.logoPosition,
    primaryColor: company?.primaryColor || DEFAULT_BRANDING.primaryColor,
    accentColor: company?.accentColor || DEFAULT_BRANDING.accentColor,
    template: company?.template || DEFAULT_BRANDING.template,
  });
  const [saving, setSaving] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [error, setError] = useState("");

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const setBank = (k) => (v) =>
    setForm((f) => ({ ...f, bank: { ...f.bank, [k]: v } }));

  const handleLogoFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    try {
      const { logo, logoW, logoH } = await fileToLogo(file);
      setForm((f) => ({ ...f, logo, logoW, logoH }));
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePreview = async () => {
    setPreviewing(true);
    setError("");
    try {
      await previewQuotePdf(form);
    } catch (err) {
      console.error(err);
      setError("No se pudo generar la vista previa.");
    } finally {
      setPreviewing(false);
    }
  };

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
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 max-h-[92dvh] overflow-y-auto shadow-xl"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Datos y apariencia</h2>
            <p className="text-xs text-slate-500">
              Se usan en el PDF de las cotizaciones de tu empresa.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <SectionTitle>Empresa</SectionTitle>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Nombre / Razón social" value={form.name} onChange={set("name")} className="sm:col-span-2" />
          <Field label="RUT" value={form.rut} onChange={set("rut")} />
          <Field label="Giro" value={form.giro} onChange={set("giro")} placeholder="Publicidad gráfica" />
          <Field label="Dirección" value={form.address} onChange={set("address")} className="sm:col-span-2" />
        </div>

        <SectionTitle>Logo</SectionTitle>
        <div className="flex flex-wrap items-center gap-4">
          <div className="w-40 h-24 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden">
            {form.logo ? (
              <img src={form.logo} alt="Logo" className="max-w-full max-h-full object-contain" />
            ) : (
              <span className="text-xs text-slate-400">Sin logo</span>
            )}
          </div>
          <div className="space-y-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleLogoFile}
              className="hidden"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" /> {form.logo ? "Cambiar" : "Subir logo"}
              </button>
              {form.logo && (
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, logo: "", logoW: 0, logoH: 0 }))}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-medium cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Quitar
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-500">
              PNG, JPG o WebP. Mejor con fondo transparente.
            </p>
            <div className="flex items-center gap-3 text-xs text-slate-700">
              Esquina:
              {[
                ["left", "Izquierda"],
                ["right", "Derecha"],
              ].map(([v, label]) => (
                <label key={v} className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="logoPosition"
                    checked={form.logoPosition === v}
                    onChange={() => set("logoPosition")(v)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        </div>

        <SectionTitle>Colores</SectionTitle>
        <div className="flex flex-wrap gap-2">
          {PALETTES.map((p) => {
            const active =
              form.primaryColor.toLowerCase() === p.primary.toLowerCase() &&
              form.accentColor.toLowerCase() === p.accent.toLowerCase();
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setForm((f) => ({ ...f, primaryColor: p.primary, accentColor: p.accent }))}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                  active ? "border-[#00AEEF] bg-sky-50" : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <span className="w-4 h-4 rounded-full" style={{ background: p.primary }} />
                <span className="w-4 h-4 rounded-full -ml-2.5 ring-1 ring-white" style={{ background: p.accent }} />
                {p.name}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
          <label className="flex items-center gap-2">
            Principal
            <input
              type="color"
              value={form.primaryColor}
              onChange={(e) => set("primaryColor")(e.target.value)}
              className="w-9 h-7 rounded border border-slate-200 cursor-pointer"
            />
          </label>
          <label className="flex items-center gap-2">
            Acento
            <input
              type="color"
              value={form.accentColor}
              onChange={(e) => set("accentColor")(e.target.value)}
              className="w-9 h-7 rounded border border-slate-200 cursor-pointer"
            />
          </label>
        </div>

        <SectionTitle>Plantilla</SectionTitle>
        <div className="grid grid-cols-3 gap-3">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => set("template")(t.id)}
              className={`text-left p-2 rounded-xl border cursor-pointer ${
                form.template === t.id
                  ? "border-[#00AEEF] ring-2 ring-sky-100"
                  : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              <TemplateThumb id={t.id} primary={form.primaryColor} accent={form.accentColor} />
              <p className="text-xs font-semibold text-slate-800 mt-1.5">{t.label}</p>
              <p className="text-[10px] text-slate-500 leading-tight">{t.desc}</p>
            </button>
          ))}
        </div>

        <SectionTitle>Datos para transferencia</SectionTitle>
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

        <div className="flex flex-wrap justify-between gap-2">
          <button
            type="button"
            onClick={handlePreview}
            disabled={previewing}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-sm font-medium cursor-pointer"
          >
            <Eye className="w-4 h-4" /> {previewing ? "Generando..." : "Vista previa PDF"}
          </button>
          <div className="flex gap-2">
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
        </div>
      </form>
    </div>
  );
}
