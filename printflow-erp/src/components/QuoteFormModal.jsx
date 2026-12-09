import React, { useMemo, useState } from "react";
import { X, Plus, Trash2 } from "lucide-react";
import {
  CLIENT_STATUS,
  IVA_DEFAULT,
  calcTotals,
  formatCLP,
  isQuoteNumberTaken,
  lineTotal,
  newItem,
  normalizeQuoteNumber,
  quoteNumberOf,
  suggestQuoteNumber,
  todayISO,
} from "../lib/quote";

const inputCls =
  "w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#00AEEF] focus:bg-white";
const labelCls = "block text-xs font-semibold text-slate-700 mb-1";

function Field({ label, children, className = "" }) {
  return (
    <div className={className}>
      <label className={labelCls}>{label}</label>
      {children}
    </div>
  );
}

// Crea o edita una cotización (job = null para crear).
export default function QuoteFormModal({
  job,
  jobs,
  currentUser,
  submitting,
  onSubmit,
  onClose,
}) {
  const q = job?.quote || {};
  const c = q.client || {};

  const [quoteNumber, setQuoteNumber] = useState(
    job ? quoteNumberOf(job) : suggestQuoteNumber(jobs)
  );
  const [date, setDate] = useState(q.date || todayISO());
  const [validity, setValidity] = useState(q.validity || "15 días");
  const [paymentTerms, setPaymentTerms] = useState(q.paymentTerms || "");
  const [executive, setExecutive] = useState(q.executive || currentUser.name || "");
  const [ivaRate, setIvaRate] = useState(q.ivaRate ?? IVA_DEFAULT);

  const [clientName, setClientName] = useState(job?.clientName || "");
  const [clientRut, setClientRut] = useState(c.rut || "");
  const [contact, setContact] = useState(c.contact || "");
  const [city, setCity] = useState(c.city || "");
  const [contactInfo, setContactInfo] = useState(c.contactInfo || "");
  const [clientStatus, setClientStatus] = useState(c.status || CLIENT_STATUS[0]);

  const [title, setTitle] = useState(job?.title || "");
  const [specs, setSpecs] = useState(job?.specs || "");
  const [dueDate, setDueDate] = useState(job?.dueDate || "");
  const [items, setItems] = useState(
    q.items?.length ? q.items : [newItem()]
  );
  const [error, setError] = useState("");

  const totals = useMemo(() => calcTotals(items, ivaRate), [items, ivaRate]);

  const updateItem = (id, patch) =>
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  const removeItem = (id) =>
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    const number = normalizeQuoteNumber(quoteNumber);
    if (!number) return setError("Ingresa el número de cotización.");
    if (isQuoteNumberTaken(jobs, number, job?.id)) {
      return setError(`Ya existe una cotización con el número ${number}.`);
    }
    const cleanItems = items
      .filter((it) => it.description.trim())
      .map((it) => ({
        ...it,
        description: it.description.trim(),
        qty: Number(it.qty) || 0,
        price: Number(it.price) || 0,
        unit: (it.unit || "Unid").trim(),
      }));
    if (cleanItems.length === 0) {
      return setError("Agrega al menos un ítem con descripción.");
    }
    onSubmit({
      quoteNumber: number,
      clientName: clientName.trim(),
      title: title.trim() || cleanItems[0].description,
      specs: specs.trim(),
      dueDate,
      quote: {
        date,
        validity: validity.trim(),
        paymentTerms: paymentTerms.trim(),
        executive: executive.trim(),
        ivaRate: Number(ivaRate) || 0,
        client: {
          rut: clientRut.trim(),
          contact: contact.trim(),
          city: city.trim(),
          contactInfo: contactInfo.trim(),
          status: clientStatus,
        },
        items: cleanItems,
        ...calcTotals(cleanItems, ivaRate),
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-3xl bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 max-h-[92dvh] overflow-y-auto shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {job ? "Editar cotización" : "Nueva cotización"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Field label="N° cotización">
            <input
              required
              value={quoteNumber}
              onChange={(e) => setQuoteNumber(e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Fecha">
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Validez">
            <input
              value={validity}
              onChange={(e) => setValidity(e.target.value)}
              placeholder="15 días"
              className={inputCls}
            />
          </Field>
          <Field label="Forma de pago">
            <input
              value={paymentTerms}
              onChange={(e) => setPaymentTerms(e.target.value)}
              placeholder="Crédito (60 días)"
              className={inputCls}
            />
          </Field>
        </section>

        <section>
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">
            Cliente
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Cliente / Razón social">
              <input
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="RUT cliente (opcional)">
              <input
                value={clientRut}
                onChange={(e) => setClientRut(e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Contacto">
              <input
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Ciudad / Región">
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Email / Teléfono">
              <input
                value={contactInfo}
                onChange={(e) => setContactInfo(e.target.value)}
                className={inputCls}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Ejecutivo">
                <input
                  value={executive}
                  onChange={(e) => setExecutive(e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Estado cliente">
                <select
                  value={clientStatus}
                  onChange={(e) => setClientStatus(e.target.value)}
                  className={inputCls}
                >
                  {CLIENT_STATUS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
            </div>
          </div>
        </section>

        <section>
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">
            Ítems
          </h3>
          <div className="space-y-2">
            {items.map((it, i) => (
              <div
                key={it.id}
                className="grid grid-cols-12 gap-2 items-end bg-slate-50 border border-slate-200 rounded-xl p-2.5"
              >
                <div className="col-span-12 sm:col-span-5">
                  <label className="text-[11px] text-slate-500">
                    {i + 1}. Descripción
                  </label>
                  <input
                    value={it.description}
                    onChange={(e) => updateItem(it.id, { description: e.target.value })}
                    placeholder="Ej. Libreta tapa dura + logo"
                    className={inputCls}
                  />
                </div>
                <div className="col-span-3 sm:col-span-1">
                  <label className="text-[11px] text-slate-500">Cant.</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={it.qty}
                    onChange={(e) => updateItem(it.id, { qty: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="col-span-3 sm:col-span-2">
                  <label className="text-[11px] text-slate-500">Unidad</label>
                  <input
                    value={it.unit}
                    onChange={(e) => updateItem(it.id, { unit: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <label className="text-[11px] text-slate-500">Precio unit.</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={it.price}
                    onChange={(e) => updateItem(it.id, { price: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="col-span-2 sm:col-span-2 flex items-center justify-between gap-1 pb-2">
                  <span className="text-xs font-semibold text-slate-700">
                    {formatCLP(lineTotal(it))}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(it.id)}
                    disabled={items.length === 1}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 cursor-pointer"
                    aria-label="Quitar ítem"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setItems((prev) => [...prev, newItem()])}
            className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[#0095D9] hover:text-[#007AB3] cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Agregar ítem
          </button>

          <div className="mt-3 ml-auto w-full sm:w-72 text-sm space-y-1">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal neto</span>
              <span>{formatCLP(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between items-center text-slate-600">
              <span className="flex items-center gap-1">
                IVA
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  value={ivaRate}
                  onChange={(e) => setIvaRate(e.target.value)}
                  className="w-14 px-1.5 py-0.5 rounded border border-slate-200 bg-slate-50 text-xs text-right"
                />
                %
              </span>
              <span>{formatCLP(totals.iva)}</span>
            </div>
            <div className="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1">
              <span>Total a pagar</span>
              <span>{formatCLP(totals.total)}</span>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Nombre del trabajo (tarjeta del tablero)">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Si lo dejas vacío usa el primer ítem"
              className={inputCls}
            />
          </Field>
          <Field label="Fecha estimada de entrega">
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Observaciones / especificaciones" className="sm:col-span-2">
            <textarea
              rows={3}
              value={specs}
              onChange={(e) => setSpecs(e.target.value)}
              placeholder="Medidas, tintas, plazos, condiciones... (aparece en el PDF)"
              className={inputCls}
            />
          </Field>
        </section>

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
            disabled={submitting}
            className="px-4 py-2 rounded-lg bg-[#00AEEF] hover:bg-[#0095D9] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
          >
            {submitting ? "Guardando..." : job ? "Guardar cambios" : "Crear cotización"}
          </button>
        </div>
      </form>
    </div>
  );
}
