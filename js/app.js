/**
 * app.js — Lógica de la aplicación de reportaje del Laboratorio Clínico Rivera.
 */
(() => {
  'use strict';
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  /** Evalúa un resultado contra un rango de referencia "min-max". */
  function evaluarEstado(resultado, ref) {
    const valor = parseFloat(String(resultado).replace(',', '.'));
    const m = String(ref || '').match(/^\s*(-?\d+(?:\.\d+)?)\s*-\s*(-?\d+(?:\.\d+)?)\s*$/);
    if (isNaN(valor) || !m) return null;
    const min = parseFloat(m[1]), max = parseFloat(m[2]);
    if (valor < min) return 'bajo';
    if (valor > max) return 'alto';
    return 'ok';
  }

  const ESTADO_LBL = { ok: 'Normal', alto: 'Alto', bajo: 'Bajo' };
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hoy = () => new Date().toISOString().slice(0, 10);

  // ====== Navegación entre vistas ======
  function mostrarVista(name) {
    $$('.view').forEach(v => v.classList.remove('active'));
    $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === name));
    $('#view-' + name).classList.add('active');
    if (name === 'dashboard') renderDashboard();
    if (name === 'historial') renderHistorial();
    if (name === 'catalogo') renderCatalogo();
  }
  $$('.tab').forEach(t => t.addEventListener('click', () => mostrarVista(t.dataset.view)));

  // ====== Filas de exámenes ======
  function agregarFila(ex = {}) {
    const tbody = $('#tabla-examenes tbody');
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><input class="ex-nombre" value="${esc(ex.nombre || '')}" placeholder="Nombre del examen" /></td>
      <td><input class="ex-resultado" value="${esc(ex.resultado || '')}" placeholder="0.0" /></td>
      <td><input class="ex-unidad" value="${esc(ex.unidad || '')}" placeholder="unidad" /></td>
      <td><input class="ex-ref" value="${esc(ex.ref || '')}" placeholder="min-max" /></td>
      <td class="ex-estado"></td>
      <td><button type="button" class="btn link danger ex-del">Quitar</button></td>`;
    tbody.appendChild(tr);

    const actualizar = () => {
      const estado = evaluarEstado($('.ex-resultado', tr).value, $('.ex-ref', tr).value);
      const cell = $('.ex-estado', tr);
      cell.innerHTML = estado ? `<span class="badge ${estado}">${ESTADO_LBL[estado]}</span>` : '<span class="badge borrador">—</span>';
    };
    $('.ex-resultado', tr).addEventListener('input', actualizar);
    $('.ex-ref', tr).addEventListener('input', actualizar);
    $('.ex-del', tr).addEventListener('click', () => tr.remove());
    actualizar();
  }

  function leerExamenes() {
    return $$('#tabla-examenes tbody tr').map(tr => {
      const ex = {
        nombre: $('.ex-nombre', tr).value.trim(),
        resultado: $('.ex-resultado', tr).value.trim(),
        unidad: $('.ex-unidad', tr).value.trim(),
        ref: $('.ex-ref', tr).value.trim(),
      };
      ex.estado = evaluarEstado(ex.resultado, ex.ref);
      return ex;
    }).filter(ex => ex.nombre);
  }

  // ====== Formulario de reporte ======
  function limpiarForm() {
    $('#form-reporte').reset();
    $('#reporte-id').value = '';
    $('#tabla-examenes tbody').innerHTML = '';
    $('#p-fecha').value = hoy();
    agregarFila();
  }

  function cargarReporte(rep) {
    $('#reporte-id').value = rep.id;
    $('#p-nombre').value = rep.paciente.nombre;
    $('#p-documento').value = rep.paciente.documento || '';
    $('#p-edad').value = rep.paciente.edad || '';
    $('#p-sexo').value = rep.paciente.sexo || '';
    $('#p-medico').value = rep.medico || '';
    $('#p-fecha').value = rep.fechaMuestra || hoy();
    $('#p-observaciones').value = rep.observaciones || '';
    $('#tabla-examenes tbody').innerHTML = '';
    (rep.examenes.length ? rep.examenes : [{}]).forEach(agregarFila);
    mostrarVista('nuevo');
  }

  function construirReporte(estado) {
    const id = $('#reporte-id').value || DB.uid();
    const existente = DB.getReporte(id);
    return {
      id,
      folio: existente?.folio || (estado === 'emitido' ? DB.nextFolio() : null),
      estado,
      paciente: {
        nombre: $('#p-nombre').value.trim(),
        documento: $('#p-documento').value.trim(),
        edad: $('#p-edad').value,
        sexo: $('#p-sexo').value,
      },
      medico: $('#p-medico').value.trim(),
      fechaMuestra: $('#p-fecha').value,
      observaciones: $('#p-observaciones').value.trim(),
      examenes: leerExamenes(),
      creado: existente?.creado || new Date().toISOString(),
      emitido: estado === 'emitido' ? new Date().toISOString() : existente?.emitido || null,
    };
  }

  $('#btn-add-vacio').addEventListener('click', () => agregarFila());
  $('#btn-add-catalogo').addEventListener('click', () => {
    const item = DB.getCatalogo().find(c => c.id === $('#catalogo-select').value);
    if (item) agregarFila({ nombre: item.nombre, unidad: item.unidad, ref: item.ref });
  });

  $('#btn-guardar-borrador').addEventListener('click', () => {
    if (!$('#p-nombre').value.trim()) return alert('Ingrese el nombre del paciente.');
    const rep = construirReporte('borrador');
    DB.saveReporte(rep);
    alert('Borrador guardado.');
    mostrarVista('historial');
  });

  $('#form-reporte').addEventListener('submit', (e) => {
    e.preventDefault();
    const examenes = leerExamenes();
    if (!examenes.length) return alert('Agregue al menos un examen con nombre.');
    if (!confirm('¿Emitir y firmar el reporte? Una vez emitido se asigna un folio oficial.')) return;
    const rep = construirReporte('emitido');
    DB.saveReporte(rep);
    mostrarVista('historial');
    imprimirReporte(rep.id);
  });

  // ====== Catálogo ======
  function renderSelectCatalogo() {
    const sel = $('#catalogo-select');
    sel.innerHTML = DB.getCatalogo().map(c =>
      `<option value="${c.id}">${esc(c.nombre)}${c.unidad ? ' (' + esc(c.unidad) + ')' : ''}</option>`).join('');
  }
  function renderCatalogo() {
    const tbody = $('#tabla-catalogo tbody');
    const cat = DB.getCatalogo();
    tbody.innerHTML = cat.length ? cat.map(c => `
      <tr><td>${esc(c.nombre)}</td><td>${esc(c.unidad) || '—'}</td><td>${esc(c.ref) || '—'}</td>
      <td><button class="btn link danger" data-del="${c.id}">Eliminar</button></td></tr>`).join('')
      : '<tr><td colspan="4" class="empty">Catálogo vacío.</td></tr>';
    $$('[data-del]', tbody).forEach(b => b.addEventListener('click', () => {
      DB.deleteCatalogoItem(b.dataset.del); renderCatalogo(); renderSelectCatalogo();
    }));
  }
  $('#form-catalogo').addEventListener('submit', (e) => {
    e.preventDefault();
    DB.saveCatalogoItem({ nombre: $('#c-nombre').value.trim(), unidad: $('#c-unidad').value.trim(), ref: $('#c-ref').value.trim() });
    $('#form-catalogo').reset();
    renderCatalogo(); renderSelectCatalogo();
  });

  // ====== Historial ======
  function badgeEstado(rep) {
    return rep.estado === 'emitido'
      ? `<span class="badge emitido">Emitido</span>`
      : `<span class="badge borrador">Borrador</span>`;
  }
  function renderHistorial(filtro = '') {
    const q = filtro.toLowerCase();
    const lista = DB.getReportes().filter(r =>
      !q || (r.folio || '').toLowerCase().includes(q) ||
      r.paciente.nombre.toLowerCase().includes(q) ||
      (r.paciente.documento || '').toLowerCase().includes(q));
    const tbody = $('#tabla-historial tbody');
    tbody.innerHTML = lista.length ? lista.map(r => `
      <tr>
        <td>${esc(r.folio) || '<em>—</em>'}</td>
        <td>${esc(r.paciente.nombre)}</td>
        <td>${esc(r.paciente.documento) || '—'}</td>
        <td>${esc(r.fechaMuestra) || '—'}</td>
        <td>${badgeEstado(r)}</td>
        <td>
          <button class="btn link" data-print="${r.id}">Imprimir</button>
          <button class="btn link" data-edit="${r.id}">Editar</button>
          <button class="btn link danger" data-del="${r.id}">Eliminar</button>
        </td>
      </tr>`).join('') : '<tr><td colspan="6" class="empty">Sin reportes.</td></tr>';

    $$('[data-print]', tbody).forEach(b => b.addEventListener('click', () => imprimirReporte(b.dataset.print)));
    $$('[data-edit]', tbody).forEach(b => b.addEventListener('click', () => cargarReporte(DB.getReporte(b.dataset.edit))));
    $$('[data-del]', tbody).forEach(b => b.addEventListener('click', () => {
      if (confirm('¿Eliminar este reporte permanentemente?')) { DB.deleteReporte(b.dataset.del); renderHistorial($('#buscar').value); }
    }));
  }
  $('#buscar').addEventListener('input', (e) => renderHistorial(e.target.value));

  // ====== Dashboard ======
  function renderDashboard() {
    const reps = DB.getReportes();
    const pacientes = new Set(reps.map(r => (r.paciente.documento || r.paciente.nombre).toLowerCase()));
    const alertas = reps.reduce((acc, r) => acc + r.examenes.filter(e => e.estado === 'alto' || e.estado === 'bajo').length, 0);
    $('#stat-reportes').textContent = reps.filter(r => r.estado === 'emitido').length;
    $('#stat-pacientes').textContent = pacientes.size;
    $('#stat-pendientes').textContent = reps.filter(r => r.estado === 'borrador').length;
    $('#stat-alertas').textContent = alertas;

    const tbody = $('#tabla-recientes tbody');
    const recientes = reps.slice(0, 6);
    tbody.innerHTML = recientes.length ? recientes.map(r => `
      <tr>
        <td>${esc(r.folio) || '—'}</td>
        <td>${esc(r.paciente.nombre)}</td>
        <td>${esc(r.fechaMuestra) || '—'}</td>
        <td>${badgeEstado(r)}</td>
        <td><button class="btn link" data-open="${r.id}">Abrir</button></td>
      </tr>`).join('') : '<tr><td colspan="5" class="empty">Aún no hay reportes. Cree el primero en «Nuevo Reporte».</td></tr>';
    $$('[data-open]', tbody).forEach(b => b.addEventListener('click', () => cargarReporte(DB.getReporte(b.dataset.open))));
  }

  // ====== Impresión / PDF ======
  function imprimirReporte(id) {
    const r = DB.getReporte(id);
    if (!r) return;
    const filas = r.examenes.map(e => {
      const flag = e.estado === 'alto' ? 'flag-alto' : e.estado === 'bajo' ? 'flag-bajo' : '';
      const marca = e.estado === 'alto' ? ' ▲' : e.estado === 'bajo' ? ' ▼' : '';
      return `<tr>
        <td>${esc(e.nombre)}</td>
        <td class="${flag}">${esc(e.resultado)}${marca}</td>
        <td>${esc(e.unidad)}</td>
        <td>${esc(e.ref)}</td>
        <td>${e.estado ? ESTADO_LBL[e.estado] : '—'}</td>
      </tr>`;
    }).join('');

    $('#print-area').innerHTML = `
      <div class="rep-head">
        <div>
          <h2>Laboratorio Clínico Rivera</h2>
          <div style="font-size:13px;color:#555">Reporte de Resultados Clínicos</div>
        </div>
        <div style="text-align:right;font-size:13px">
          <div><strong>Folio:</strong> ${esc(r.folio) || 'BORRADOR'}</div>
          <div><strong>Emisión:</strong> ${r.emitido ? new Date(r.emitido).toLocaleDateString('es') : '—'}</div>
        </div>
      </div>
      <table class="rep-meta">
        <tr><td>Paciente:</td><td>${esc(r.paciente.nombre)}</td><td>Documento:</td><td>${esc(r.paciente.documento) || '—'}</td></tr>
        <tr><td>Edad:</td><td>${esc(r.paciente.edad) || '—'}</td><td>Sexo:</td><td>${esc(r.paciente.sexo) || '—'}</td></tr>
        <tr><td>Médico:</td><td>${esc(r.medico) || '—'}</td><td>Toma de muestra:</td><td>${esc(r.fechaMuestra) || '—'}</td></tr>
      </table>
      <table class="rep-table">
        <thead><tr><th>Examen</th><th>Resultado</th><th>Unidad</th><th>Valor de referencia</th><th>Estado</th></tr></thead>
        <tbody>${filas}</tbody>
      </table>
      ${r.observaciones ? `<p style="margin-top:16px"><strong>Observaciones:</strong> ${esc(r.observaciones)}</p>` : ''}
      <div class="rep-firma">
        <div class="line"></div>
        <div>Responsable del laboratorio</div>
      </div>
      <div class="rep-footer">
        Laboratorio Clínico Rivera · Documento generado por el Sistema de Reportaje ·
        ${new Date().toLocaleString('es')}<br>
        ▲ Resultado por encima del rango · ▼ Resultado por debajo del rango
      </div>`;
    window.print();
  }

  // ====== Inicio ======
  renderSelectCatalogo();
  limpiarForm();
  renderDashboard();
})();
