# Laboratorio Clínico Rivera — Sistema de Reportaje

Aplicación web para la **gestión y emisión de reportes de resultados** de un
laboratorio clínico. No requiere instalación ni servidor: funciona abriendo
`index.html` en cualquier navegador moderno y guarda la información de forma
local en el equipo (localStorage).

## Características

- **Panel de inicio** con indicadores: reportes emitidos, pacientes,
  borradores y resultados fuera de rango.
- **Nuevo reporte**: datos del paciente + captura de exámenes con detección
  **automática** de resultados Normal / Alto / Bajo según el valor de
  referencia (`min-max`).
- **Catálogo de exámenes** reutilizable (glucosa, colesterol, hemograma, etc.)
  precargado y editable.
- **Historial** con búsqueda por folio, paciente o documento, y opciones para
  editar, reimprimir o eliminar.
- **Folio oficial** autogenerado (`LCR-AÑO-####`) al emitir y firmar.
- **Reporte imprimible** con formato profesional listo para PDF
  (Imprimir → Guardar como PDF), con marcas ▲/▼ para valores fuera de rango.

## Uso

1. Abrir `index.html` en el navegador.
2. Ir a **Nuevo Reporte**, capturar paciente y exámenes.
3. Guardar como borrador o **Emitir y firmar** para asignar folio e imprimir.

## Estructura

```
index.html        Interfaz y vistas
css/styles.css    Estilos (incluye hoja de impresión)
js/storage.js     Persistencia en localStorage
js/app.js         Lógica de la aplicación
```

> Los datos se almacenan en el navegador del equipo. Para respaldo o uso en
> varios equipos puede integrarse posteriormente un backend.
