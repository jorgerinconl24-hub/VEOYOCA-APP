/* =====================================================================
   PRESUPUESTO EN PDF (VEOYOCA) — lo usan arma.html y tienda.html
   VeoPDF.crear({numero, cliente, presu, img2d, img3d}) → jsPDF
   VeoPDF.guardarImgs / leerImgs: guarda las imágenes 2D/3D del plano en
   IndexedDB (no caben bien en localStorage).
   ===================================================================== */
(function () {
  var JSPDF = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
  var cargando = null;
  function cargar() {
    if (window.jspdf) return Promise.resolve(window.jspdf.jsPDF);
    if (!cargando) cargando = new Promise(function (ok, mal) {
      var s = document.createElement('script'); s.src = JSPDF; s.async = true;
      s.onload = function () { ok(window.jspdf.jsPDF); }; s.onerror = function () { cargando = null; mal(new Error('No se pudo cargar el generador de PDF')); };
      document.head.appendChild(s);
    });
    return cargando;
  }

  /* ---------- IndexedDB mínimo ---------- */
  function db() {
    return new Promise(function (ok, mal) {
      var r = indexedDB.open('veoyoca_tienda', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { mal(r.error); };
    });
  }
  function guardarImgs(v) {
    return db().then(function (d) { return new Promise(function (ok, mal) {
      var t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, 'plano_imgs'); t.oncomplete = ok; t.onerror = function () { mal(t.error); };
    }); });
  }
  function leerImgs() {
    return db().then(function (d) { return new Promise(function (ok) {
      var r = d.transaction('kv').objectStore('kv').get('plano_imgs'); r.onsuccess = function () { ok(r.result || null); }; r.onerror = function () { ok(null); };
    }); }).catch(function () { return null; });
  }

  /* ---------- utilidades ---------- */
  var NAVY = [18, 35, 63], AMBER = [242, 160, 7], GRIS = [105, 115, 138], TXT = [20, 27, 43], LINEA = [227, 230, 236];
  function usd(n) { return '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function hoy() { var d = new Date(); return d.toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
  function dimImg(src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok([i.naturalWidth, i.naturalHeight]); }; i.onerror = function () { ok(null); }; i.src = src; }); }

  function crear(o) {
    return cargar().then(function (jsPDF) {
      return Promise.all([o.img2d ? dimImg(o.img2d) : null, o.img3d ? dimImg(o.img3d) : null]).then(function (dims) {
        var doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true }), W = 210, H = 297, M = 14, y = 0;
        var p = o.presu || {}, c = o.cliente || {};
        function cabecera(sub) {
          doc.setFillColor.apply(doc, NAVY); doc.rect(0, 0, W, 26, 'F');
          doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor(255, 255, 255); doc.text('VEO', M, 15);
          doc.setTextColor.apply(doc, AMBER); doc.text('YOCA', M + doc.getTextWidth('VEO'), 15);
          doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(200, 212, 234);
          doc.text('Vitrinas Estantes de Occidente y Oriente C.A. · Maracaibo', M, 20.5);
          doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(255, 255, 255);
          doc.text(sub, W - M, 12, { align: 'right' });
          doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(200, 212, 234);
          doc.text((o.numero ? 'Nº ' + o.numero + ' · ' : '') + hoy(), W - M, 18, { align: 'right' });
          y = 34;
        }
        function pie() {
          var n = doc.getNumberOfPages();
          for (var i = 1; i <= n; i++) {
            doc.setPage(i); doc.setDrawColor.apply(doc, LINEA); doc.line(M, H - 14, W - M, H - 14);
            doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor.apply(doc, GRIS);
            doc.text('VEOYOCA · Ventas por WhatsApp: 0424-6076201', M, H - 9);
            doc.text('Página ' + i + ' de ' + n, W - M, H - 9, { align: 'right' });
          }
        }
        function imagen(src, dim, titulo, maxH) {
          if (!src || !dim) return;
          var w = W - 2 * M, h = w * dim[1] / dim[0];
          if (h > maxH) { h = maxH; w = h * dim[0] / dim[1]; }
          doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor.apply(doc, TXT); doc.text(titulo, M, y); y += 3;
          doc.setDrawColor.apply(doc, LINEA); doc.roundedRect(M, y, W - 2 * M, h + 4, 2, 2, 'S');
          doc.addImage(src, /png/i.test(src.slice(0, 30)) ? 'PNG' : 'JPEG', M + (W - 2 * M - w) / 2, y + 2, w, h, undefined, 'FAST');
          y += h + 10;
        }

        /* Página 1: datos y plano 2D */
        cabecera('PRESUPUESTO DE EQUIPAMIENTO');
        doc.setFillColor(245, 246, 248); doc.roundedRect(M, y, W - 2 * M, 26, 2, 2, 'F');
        var col2 = W / 2 + 2;
        doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor.apply(doc, GRIS);
        doc.text('CLIENTE', M + 4, y + 6); doc.text('PROYECTO', col2, y + 6);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor.apply(doc, TXT);
        var cl = [c.nombre || 'Cliente', [c.negocio, c.rif].filter(Boolean).join(' · '), [c.tel, c.ciudad].filter(Boolean).join(' · ')].filter(Boolean);
        cl.forEach(function (t, i) { doc.text(String(t).slice(0, 48), M + 4, y + 12 + i * 5); });
        [(p.negocioNom || 'Local') + ' · ' + (p.local || ''), 'Línea de pirámides: ' + (p.linea || '—'), (p.lineas || []).reduce(function (a, l) { return a + (l.complemento ? 0 : l.cant); }, 0) + ' muebles en el plano']
          .forEach(function (t, i) { doc.text(String(t).slice(0, 52), col2, y + 12 + i * 5); });
        y += 34;
        imagen(o.img2d, dims[0], 'Distribución en planta (2D) · medidas en metros', 190);

        /* Página 2: vista 3D */
        if (o.img3d && dims[1]) { doc.addPage(); cabecera('VISTA 3D DEL LOCAL'); imagen(o.img3d, dims[1], 'Así se vería tu ' + String(p.negocioNom || 'local').toLowerCase(), 150); }
        else { doc.addPage(); cabecera('DETALLE DEL PRESUPUESTO'); }

        /* Tabla */
        var cx = [M, M + 14, W - M - 52, W - M - 24];
        function encabezadoTabla() {
          doc.setFillColor.apply(doc, NAVY); doc.rect(M, y, W - 2 * M, 8, 'F');
          doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(255, 255, 255);
          doc.text('CANT.', cx[0] + 2, y + 5.4); doc.text('DESCRIPCIÓN', cx[1] + 2, y + 5.4);
          doc.text('P. UNIT.', cx[3] - 4, y + 5.4, { align: 'right' }); doc.text('SUBTOTAL', W - M - 2, y + 5.4, { align: 'right' });
          y += 8;
        }
        if (y > H - 60) { doc.addPage(); cabecera('DETALLE DEL PRESUPUESTO'); }
        doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor.apply(doc, TXT); doc.text('Lo que lleva tu local', M, y); y += 3;
        encabezadoTabla();
        var compl = false;
        (p.lineas || []).forEach(function (l, i) {
          if (l.complemento && !compl) {
            compl = true; doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor.apply(doc, GRIS);
            doc.text('COMPLEMENTOS SUGERIDOS', M + 2, y + 5); y += 7;
          }
          var desc = doc.splitTextToSize(String(l.producto), cx[2] - cx[1] + 18), alto = Math.max(7, desc.length * 4 + 3);
          if (y + alto > H - 22) { doc.addPage(); cabecera('DETALLE DEL PRESUPUESTO'); encabezadoTabla(); }
          if (i % 2) { doc.setFillColor(248, 249, 251); doc.rect(M, y, W - 2 * M, alto, 'F'); }
          doc.setFont('helvetica', 'normal'); doc.setFontSize(8.8); doc.setTextColor.apply(doc, TXT);
          doc.text(String(l.cant), cx[0] + 4, y + 4.8); doc.text(desc, cx[1] + 2, y + 4.8);
          doc.text(usd(l.precio), cx[3] - 4, y + 4.8, { align: 'right' });
          doc.setFont('helvetica', 'bold'); doc.text(usd(l.subtotal), W - M - 2, y + 4.8, { align: 'right' });
          y += alto; doc.setDrawColor.apply(doc, LINEA); doc.line(M, y, W - M, y);
        });
        if (y > H - 50) { doc.addPage(); cabecera('DETALLE DEL PRESUPUESTO'); }
        y += 6;
        doc.setFillColor.apply(doc, AMBER); doc.roundedRect(W - M - 82, y, 82, 13, 2, 2, 'F');
        doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor.apply(doc, NAVY);
        doc.text('TOTAL · LÍNEA ' + (p.linea || ''), W - M - 78, y + 8.3);
        doc.setFontSize(13); doc.text(usd(p.total), W - M - 4, y + 8.8, { align: 'right' });
        y += 18;
        if (p.otraLinea) {
          doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor.apply(doc, TXT);
          doc.text('Con pirámides línea ' + p.otraLinea.linea + ': ' + usd(p.otraLinea.total), W - M, y, { align: 'right' }); y += 8;
        }
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor.apply(doc, GRIS);
        doc.text(doc.splitTextToSize('Precios de contado en dólares, sin IVA. Presupuesto referencial: un asesor de VEOYOCA confirma medidas en sitio, disponibilidad, flete e instalación antes de facturar. La distribución es una propuesta y se puede ajustar.', W - 2 * M), M, y + 2);
        pie();
        return doc;
      });
    });
  }

  window.VeoPDF = { cargar: cargar, crear: crear, guardarImgs: guardarImgs, leerImgs: leerImgs };
})();
