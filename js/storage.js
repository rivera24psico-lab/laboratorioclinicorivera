/**
 * storage.js — Capa de persistencia (localStorage)
 * Almacena reportes y el catálogo de exámenes del Laboratorio Clínico Rivera.
 */
const DB = (() => {
  const KEY_REPORTES = 'lcr_reportes';
  const KEY_CATALOGO = 'lcr_catalogo';
  const KEY_FOLIO = 'lcr_folio';

  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  };
  const write = (key, val) => localStorage.setItem(key, JSON.stringify(val));

  // Catálogo inicial de exámenes comunes (solo la primera vez)
  const CATALOGO_DEFAULT = [
    { id: 'c1', nombre: 'Glucosa', unidad: 'mg/dL', ref: '70-110' },
    { id: 'c2', nombre: 'Colesterol total', unidad: 'mg/dL', ref: '0-200' },
    { id: 'c3', nombre: 'Triglicéridos', unidad: 'mg/dL', ref: '0-150' },
    { id: 'c4', nombre: 'Hemoglobina', unidad: 'g/dL', ref: '12-16' },
    { id: 'c5', nombre: 'Hematocrito', unidad: '%', ref: '36-46' },
    { id: 'c6', nombre: 'Leucocitos', unidad: '10³/µL', ref: '4.5-11' },
    { id: 'c7', nombre: 'Creatinina', unidad: 'mg/dL', ref: '0.6-1.3' },
    { id: 'c8', nombre: 'Urea', unidad: 'mg/dL', ref: '15-45' },
  ];

  return {
    // ---- Reportes ----
    getReportes: () => read(KEY_REPORTES, []),
    getReporte: (id) => read(KEY_REPORTES, []).find(r => r.id === id),
    saveReporte(rep) {
      const lista = read(KEY_REPORTES, []);
      const i = lista.findIndex(r => r.id === rep.id);
      if (i >= 0) lista[i] = rep; else lista.unshift(rep);
      write(KEY_REPORTES, lista);
      return rep;
    },
    deleteReporte(id) {
      write(KEY_REPORTES, read(KEY_REPORTES, []).filter(r => r.id !== id));
    },
    nextFolio() {
      const n = (read(KEY_FOLIO, 0)) + 1;
      write(KEY_FOLIO, n);
      const year = new Date().getFullYear();
      return `LCR-${year}-${String(n).padStart(4, '0')}`;
    },

    // ---- Catálogo ----
    getCatalogo() {
      let cat = read(KEY_CATALOGO, null);
      if (cat === null) { write(KEY_CATALOGO, CATALOGO_DEFAULT); cat = CATALOGO_DEFAULT; }
      return cat;
    },
    saveCatalogoItem(item) {
      const cat = this.getCatalogo();
      item.id = item.id || 'c' + Date.now();
      cat.push(item);
      write(KEY_CATALOGO, cat);
    },
    deleteCatalogoItem(id) {
      write(KEY_CATALOGO, this.getCatalogo().filter(c => c.id !== id));
    },

    uid: () => 'r' + Date.now() + Math.random().toString(36).slice(2, 6),
  };
})();
