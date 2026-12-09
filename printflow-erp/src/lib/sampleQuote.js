// Datos de ejemplo para la vista previa de las plantillas del PDF.
export const SAMPLE_JOB = {
  clientName: "Cliente de Ejemplo S.A.",
  quoteNumber: "0123",
  code: "COT-0123",
  specs: "Valores netos. Plazo de entrega: 10 días hábiles desde la aprobación de la muestra.",
  quote: {
    date: new Date().toISOString().slice(0, 10),
    validity: "15 días",
    paymentTerms: "Crédito (30 días)",
    executive: "Nombre Ejecutivo",
    ivaRate: 19,
    client: {
      rut: "76.123.456-7",
      contact: "María Pérez",
      city: "Santiago, Región Metropolitana",
      contactInfo: "contacto@cliente.cl | 912345678",
      status: "Existente",
    },
    items: [
      { id: "s1", description: "Libreta tapa dura + logo", qty: 100, unit: "Unid", price: 4300 },
      { id: "s2", description: "Bolígrafo metálico grabado", qty: 200, unit: "Unid", price: 1450 },
      { id: "s3", description: "Bolsa de algodón 38 x 42 cm", qty: 50, unit: "Unid", price: 3300 },
    ],
  },
};
