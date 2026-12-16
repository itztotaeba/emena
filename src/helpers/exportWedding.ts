export interface ExportWeddingData {
  coupleName: string | null;
  weddingDate: string | null;
  budgetItems: Array<{
    id: string;
    name: string;
    category: string | null;
    estimated: number;
    actual: number;
  }>;
  savingsItems: Array<{
    id: string;
    source: string | null;
    amount: number;
    date: string;
  }>;
  savingsTargets: Array<{
    id: string;
    month: string;
    target: number;
  }>;
  tasks: Array<{
    id: string;
    title: string;
    description?: string | null;
    status: 'todo' | 'in_progress' | 'done';
    due_date: string | null;
  }>;
  guests: Array<{
    id: string;
    name: string;
    pax: number;
    status: 'no_response' | 'attending' | 'not_attending';
    category?: string | null;
    circle?: string | null;
  }>;
  vendors: Array<{
    id: string;
    name: string;
    type?: string | null;
    category: string | null;
    contract_status?: string | null;
    deal_price?: number | null;
    dp_amount?: number | null;
    due_date_dp?: string | null;
    due_date_final?: string | null;
    contact?: string | null;
    contact_wa?: string | null;
    notes?: string | null;
  }>;
}

const CURRENCY_FMT = '"Rp "#,##0';

const TASK_STATUS_LABEL: Record<string, string> = {
  todo: 'Belum Dimulai',
  in_progress: 'Sedang Berjalan',
  done: 'Selesai',
};

const GUEST_STATUS_LABEL: Record<string, string> = {
  attending: 'Hadir',
  not_attending: 'Tidak Hadir',
  no_response: 'Belum Respon',
};

export function countTotalRecords(data: ExportWeddingData): number {
  return (
    data.budgetItems.length +
    data.savingsItems.length +
    data.tasks.length +
    data.guests.length +
    data.vendors.length
  );
}

function sanitizeFileSegment(name: string | null): string {
  const cleaned = (name || '')
    .replace(/&/g, 'dan')
    .replace(/[\\/:*?"<>|]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  return cleaned || 'Pasangan';
}

function getLocalDateTag(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateID(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
    .format(Number(amount) || 0)
    .replace(/\u00A0/g, ' ');
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildWorksheet(
  XLSX: typeof import('xlsx'),
  headers: string[],
  rows: Array<Array<string | number>>,
  currencyCols: number[] = [],
) {
  const aoa = [headers, ...rows];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const currencySet = new Set(currencyCols);

  const colWidths = headers.map((h, cIdx) => {
    let maxLen = h.length;
    for (let rIdx = 0; rIdx < rows.length; rIdx++) {
      const val = rows[rIdx][cIdx];
      if (val === null || val === undefined) continue;
      if (currencySet.has(cIdx) && typeof val === 'number') {
        maxLen = Math.max(maxLen, formatIDR(val).length);
        const addr = XLSX.utils.encode_cell({ r: rIdx + 1, c: cIdx });
        if (ws[addr]) {
          ws[addr].t = 'n';
          ws[addr].z = CURRENCY_FMT;
        }
      } else {
        maxLen = Math.max(maxLen, String(val).length);
      }
    }
    return { wch: Math.min(48, Math.max(10, maxLen + 3)) };
  });

  ws['!cols'] = colWidths;
  return ws;
}

/**
 * SheetJS CE does not emit <pane state="frozen"/> in worksheet XML; patch the generated
 * xlsx zip entries via XLSX.CFB so Excel & Google Sheets open with frozen header rows.
 */
function applyFreezeHeaderToXlsx(
  XLSX: typeof import('xlsx'),
  buffer: ArrayBuffer,
): ArrayBuffer | Uint8Array {
  try {
    if (!XLSX.CFB) return buffer;
    const cfb = XLSX.CFB.read(new Uint8Array(buffer), { type: 'array' });
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    for (const fullPath of cfb.FullPaths) {
      if (!/xl\/worksheets\/sheet\d+\.xml$/.test(fullPath)) continue;
      const entry = XLSX.CFB.find(cfb, fullPath);
      if (!entry?.content) continue;
      const xml = decoder.decode(entry.content as Uint8Array);
      const patched = xml.replace(
        /<sheetView([^>]*)\/>/,
        '<sheetView$1><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView>',
      );
      if (patched !== xml) {
        const bytes = encoder.encode(patched);
        entry.content = bytes;
        entry.size = bytes.length;
      }
    }

    return XLSX.CFB.write(cfb, { type: 'array', fileType: 'zip' }) as Uint8Array;
  } catch {
    return buffer;
  }
}

export async function exportWeddingToExcel(data: ExportWeddingData): Promise<string> {
  const xlsxMod = await import('xlsx');
  const XLSX = (xlsxMod.CFB ? xlsxMod : (xlsxMod as unknown as { default: typeof import('xlsx') }).default || xlsxMod) as typeof import('xlsx');

  const totalEstimated = data.budgetItems.reduce((s, b) => s + Number(b.estimated || 0), 0);
  const totalActual = data.budgetItems.reduce((s, b) => s + Number(b.actual || 0), 0);
  const totalSaved = data.savingsItems.reduce((s, sv) => s + Number(sv.amount || 0), 0);
  const totalVendorDeal = data.vendors.reduce((s, v) => s + Number(v.deal_price || 0), 0);
  const totalVendorDp = data.vendors.reduce((s, v) => s + Number(v.dp_amount || 0), 0);
  const attendingPax = data.guests
    .filter((g) => g.status === 'attending')
    .reduce((s, g) => s + Number(g.pax || 1), 0);
  const doneTasks = data.tasks.filter((t) => t.status === 'done').length;

  // Aggregate budget per category for Sheet 1
  const catMap = new Map<string, { est: number; act: number }>();
  for (const item of data.budgetItems) {
    const key = item.category?.trim() || 'Lainnya';
    const cur = catMap.get(key) || { est: 0, act: 0 };
    cur.est += Number(item.estimated || 0);
    cur.act += Number(item.actual || 0);
    catMap.set(key, cur);
  }

  const summaryRows: Array<Array<string | number>> = [
    ['Nama Pasangan', data.coupleName || 'Belum diatur', ''],
    ['Tanggal Pernikahan', formatDateID(data.weddingDate), ''],
    ['Tanggal Export', formatDateID(getLocalDateTag()), ''],
    ['Total Estimasi Anggaran', totalEstimated, ''],
    ['Total Realisasi Anggaran', totalActual, ''],
    ['Sisa Anggaran', totalEstimated - totalActual, ''],
    ['Total Tabungan Terkumpul', totalSaved, ''],
    ['Kekurangan / Selisih vs Estimasi', totalEstimated - totalSaved, ''],
    ['Total Deal Vendor', totalVendorDeal, ''],
    ['Total DP Vendor Terbayar', totalVendorDp, ''],
    ['Tamu Hadir (Pax)', `${attendingPax} pax (${data.guests.length} undangan)`, ''],
    ['Progres Tugas', `${doneTasks} / ${data.tasks.length} selesai`, ''],
    ['', '', ''],
    ['Rincian per Kategori', 'Estimasi (Rp)', 'Realisasi (Rp)'],
    ...Array.from(catMap.entries()).map(([cat, v]) => [cat, v.est, v.act]),
  ];

  const budgetRows: Array<Array<string | number>> = data.budgetItems.map((b, idx) => {
    const est = Number(b.estimated || 0);
    const act = Number(b.actual || 0);
    return [idx + 1, b.name, b.category || 'Lainnya', est, act, est - act];
  });
  budgetRows.push(['', 'TOTAL', '', totalEstimated, totalActual, totalEstimated - totalActual]);

  const savingsRows: Array<Array<string | number>> = data.savingsItems.map((s, idx) => [
    idx + 1,
    formatDateID(s.date),
    s.source || '-',
    Number(s.amount || 0),
  ]);
  savingsRows.push(['', 'TOTAL TABUNGAN', '', totalSaved]);

  const guestRows: Array<Array<string | number>> = data.guests.map((g, idx) => [
    idx + 1,
    g.name,
    Number(g.pax || 1),
    GUEST_STATUS_LABEL[g.status] || g.status,
    g.category || '-',
    g.circle || '-',
  ]);

  const vendorRows: Array<Array<string | number>> = data.vendors.map((v, idx) => {
    const deal = Number(v.deal_price || 0);
    const dp = Number(v.dp_amount || 0);
    return [
      idx + 1,
      v.name,
      v.category || '-',
      v.type || '-',
      v.contract_status || 'Belum Kontrak',
      deal,
      dp,
      Math.max(0, deal - dp),
      formatDateID(v.due_date_dp),
      formatDateID(v.due_date_final),
      v.contact || v.contact_wa || '-',
      v.notes || '-',
    ];
  });

  const taskRows: Array<Array<string | number>> = data.tasks.map((t, idx) => [
    idx + 1,
    t.title,
    TASK_STATUS_LABEL[t.status] || t.status,
    formatDateID(t.due_date),
    t.description || '-',
  ]);

  const wb = XLSX.utils.book_new();
  // Sheet names exclude '/' since Excel forbids it in tab names.
  XLSX.utils.book_append_sheet(
    wb,
    buildWorksheet(XLSX, ['Ringkasan Pernikahan', 'Nilai / Keterangan', 'Realisasi'], summaryRows, [1, 2]),
    'Ringkasan Anggaran',
  );
  XLSX.utils.book_append_sheet(
    wb,
    buildWorksheet(
      XLSX,
      ['No', 'Nama Item', 'Kategori', 'Estimasi', 'Realisasi', 'Selisih'],
      budgetRows,
      [3, 4, 5],
    ),
    'Daftar Budget Items',
  );
  XLSX.utils.book_append_sheet(
    wb,
    buildWorksheet(XLSX, ['No', 'Tanggal', 'Sumber Dana', 'Nominal'], savingsRows, [3]),
    'Tabungan - Savings',
  );
  XLSX.utils.book_append_sheet(
    wb,
    buildWorksheet(XLSX, ['No', 'Nama Tamu', 'Pax', 'Status RSVP', 'Kategori', 'Circle'], guestRows),
    'Daftar Tamu',
  );
  XLSX.utils.book_append_sheet(
    wb,
    buildWorksheet(
      XLSX,
      [
        'No',
        'Nama Vendor',
        'Kategori',
        'Tipe',
        'Status Kontrak',
        'Harga Deal',
        'DP Terbayar',
        'Sisa Bayar',
        'Jatuh Tempo DP',
        'Jatuh Tempo Lunas',
        'Kontak',
        'Catatan',
      ],
      vendorRows,
      [5, 6, 7],
    ),
    'Vendor',
  );
  XLSX.utils.book_append_sheet(
    wb,
    buildWorksheet(XLSX, ['No', 'Judul Tugas', 'Status', 'Tenggat', 'Deskripsi'], taskRows),
    'Tugas - Tasks',
  );

  const rawBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  const finalBytes = applyFreezeHeaderToXlsx(XLSX, rawBuffer);
  const blob = new Blob([finalBytes as BlobPart], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  const filename = `WeddingPlan_${sanitizeFileSegment(data.coupleName)}_${getLocalDateTag()}.xlsx`;
  triggerDownload(blob, filename);
  return filename;
}

export async function exportWeddingToPdfText(data: ExportWeddingData): Promise<string> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  const coupleLabel = data.coupleName?.trim() || 'Pasangan';
  const weddingDateLabel = formatDateID(data.weddingDate);
  const exportDateLabel = formatDateID(getLocalDateTag());

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm <= pageHeight - 16) return;
    doc.addPage();
    y = 16;
  };

  const drawSectionTitle = (title: string) => {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(30, 71, 44);
    doc.text(title, margin, y);
    y += 2;
    doc.setDrawColor(196, 222, 201);
    doc.setLineWidth(0.35);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
  };

  const drawTable = (
    headers: string[],
    rows: string[][],
    colFractions: number[],
    rightAlignCols: number[] = [],
  ) => {
    const rightSet = new Set(rightAlignCols);
    const colWidths = colFractions.map((f) => f * contentWidth);

    const drawHeaderRow = () => {
      ensureSpace(8);
      doc.setFillColor(239, 246, 241);
      doc.rect(margin, y - 4.2, contentWidth, 6.2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(36, 41, 39);
      let x = margin + 1.5;
      headers.forEach((h, i) => {
        const w = colWidths[i] - 3;
        if (rightSet.has(i)) {
          doc.text(h, x + w, y, { align: 'right' });
        } else {
          doc.text(h, x, y);
        }
        x += colWidths[i];
      });
      y += 4.5;
    };

    if (rows.length === 0) {
      ensureSpace(7);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(95, 106, 101);
      doc.text('Belum ada data.', margin, y);
      y += 6;
      return;
    }

    drawHeaderRow();

    rows.forEach((row) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.3);
      const wrappedCols = row.map((cell, i) =>
        doc.splitTextToSize(String(cell || '-'), Math.max(10, colWidths[i] - 3)) as string[],
      );
      const maxLines = Math.max(1, ...wrappedCols.map((lines) => lines.length));
      const rowHeight = maxLines * 4 + 2;

      if (y + rowHeight > pageHeight - 16) {
        doc.addPage();
        y = 16;
        drawHeaderRow();
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.3);
      }

      doc.setTextColor(36, 41, 39);
      let x = margin + 1.5;
      wrappedCols.forEach((lines, i) => {
        const w = colWidths[i] - 3;
        lines.forEach((line, lineIdx) => {
          const lineY = y + lineIdx * 4;
          if (rightSet.has(i)) {
            doc.text(line, x + w, lineY, { align: 'right' });
          } else {
            doc.text(line, x, lineY);
          }
        });
        x += colWidths[i];
      });

      y += rowHeight;
      doc.setDrawColor(232, 236, 234);
      doc.setLineWidth(0.15);
      doc.line(margin, y - 2, pageWidth - margin, y - 2);
    });

    y += 4;
  };

  // PDF Document Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(30, 71, 44);
  doc.text('Ringkasan Perencanaan Pernikahan', margin, y);
  y += 6.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(79, 89, 85);
  doc.text(`Pasangan: ${coupleLabel}`, margin, y);
  y += 4.5;
  doc.text(`Tanggal Pernikahan: ${weddingDateLabel}   |   Tanggal Export: ${exportDateLabel}`, margin, y);
  y += 3.5;
  doc.setDrawColor(47, 106, 67);
  doc.setLineWidth(0.6);
  doc.line(margin, y, pageWidth - margin, y);
  y += 7;

  // 1. Ringkasan Keuangan
  const totalEst = data.budgetItems.reduce((s, b) => s + Number(b.estimated || 0), 0);
  const totalAct = data.budgetItems.reduce((s, b) => s + Number(b.actual || 0), 0);
  const totalSaved = data.savingsItems.reduce((s, sv) => s + Number(sv.amount || 0), 0);
  const attendingPax = data.guests
    .filter((g) => g.status === 'attending')
    .reduce((s, g) => s + Number(g.pax || 1), 0);
  const doneTasks = data.tasks.filter((t) => t.status === 'done').length;

  drawSectionTitle('1. Ringkasan Anggaran & Progres');
  drawTable(
    ['Indikator', 'Nilai'],
    [
      ['Total Estimasi Anggaran', formatIDR(totalEst)],
      ['Total Realisasi Terpakai', formatIDR(totalAct)],
      ['Sisa Anggaran', formatIDR(totalEst - totalAct)],
      ['Total Tabungan Terkumpul', formatIDR(totalSaved)],
      ['Tamu Terkonfirmasi Hadir', `${attendingPax} pax (${data.guests.length} undangan)`],
      ['Progres Tugas', `${doneTasks} dari ${data.tasks.length} tugas selesai`],
    ],
    [0.55, 0.45],
    [1],
  );

  // 2. Budget Items
  drawSectionTitle('2. Daftar Budget Items');
  drawTable(
    ['Item', 'Kategori', 'Estimasi', 'Realisasi'],
    data.budgetItems.map((b) => [
      b.name,
      b.category || 'Lainnya',
      formatIDR(Number(b.estimated || 0)),
      formatIDR(Number(b.actual || 0)),
    ]),
    [0.36, 0.22, 0.21, 0.21],
    [2, 3],
  );

  // 3. Tabungan
  drawSectionTitle('3. Tabungan / Savings');
  drawTable(
    ['Tanggal', 'Sumber Dana', 'Nominal'],
    data.savingsItems.map((s) => [
      formatDateID(s.date),
      s.source || '-',
      formatIDR(Number(s.amount || 0)),
    ]),
    [0.24, 0.48, 0.28],
    [2],
  );

  // 4. Daftar Tamu
  drawSectionTitle('4. Daftar Tamu');
  drawTable(
    ['Nama Tamu', 'Pax', 'Status RSVP', 'Kategori'],
    data.guests.map((g) => [
      g.name,
      String(g.pax || 1),
      GUEST_STATUS_LABEL[g.status] || g.status,
      g.category || g.circle || '-',
    ]),
    [0.42, 0.1, 0.24, 0.24],
    [1],
  );

  // 5. Vendor
  drawSectionTitle('5. Daftar Vendor');
  drawTable(
    ['Vendor', 'Kategori', 'Status', 'Harga Deal', 'DP'],
    data.vendors.map((v) => [
      v.name,
      v.category || '-',
      v.contract_status || 'Belum Kontrak',
      formatIDR(Number(v.deal_price || 0)),
      formatIDR(Number(v.dp_amount || 0)),
    ]),
    [0.28, 0.18, 0.18, 0.18, 0.18],
    [3, 4],
  );

  // 6. Tugas / Timeline
  drawSectionTitle('6. Tugas / Timeline');
  drawTable(
    ['Judul Tugas', 'Status', 'Tenggat'],
    data.tasks.map((t) => [
      t.title,
      TASK_STATUS_LABEL[t.status] || t.status,
      formatDateID(t.due_date),
    ]),
    [0.54, 0.24, 0.22],
  );

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(120, 128, 124);
    doc.text(`NabungNikah • ${coupleLabel}`, margin, pageHeight - 8);
    doc.text(`Halaman ${p} dari ${totalPages}`, pageWidth - margin, pageHeight - 8, {
      align: 'right',
    });
  }

  const filename = `NabungNikah_${sanitizeFileSegment(data.coupleName)}_${getLocalDateTag()}.pdf`;
  const blob = doc.output('blob');
  triggerDownload(blob, filename);
  return filename;
}

/**
 * html2canvas v1.4 fails on Tailwind v4 `oklch`/`oklab`/`color-mix` declarations.
 * Collect active stylesheets, resolve CSS variables inside `color-mix(...)`, and
 * convert modern color functions to standard rgb/rgba via a 1x1 probe canvas.
 */
function sanitizeTailwindV4ColorsForHtml2Canvas(clonedDoc: Document) {
  const probe = clonedDoc.createElement('canvas');
  probe.width = 1;
  probe.height = 1;
  const ctx = probe.getContext('2d');
  if (!ctx) return;

  const rootStyle = getComputedStyle(document.documentElement);
  const resolveVars = (expr: string): string =>
    expr.replace(/var\(\s*(--[a-zA-Z0-9_-]+)(?:\s*,\s*([^)]+))?\s*\)/g, (_, name, fallback) => {
      const val = rootStyle.getPropertyValue(name).trim();
      return val || (fallback ? fallback.trim() : 'transparent');
    });

  const toRgba = (cssColor: string): string => {
    const resolved = resolveVars(cssColor);
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000000';
    ctx.fillStyle = resolved;
    // Skip if browser couldn't parse (fillStyle stayed #000000 unless input was black)
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return a === 255 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${(a / 255).toFixed(3)})`;
  };

  const sanitizeCssText = (css: string): string => {
    const re = /(?:color-mix|oklch|oklab)\(/gi;
    let out = '';
    let cursor = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(css)) !== null) {
      out += css.slice(cursor, m.index);
      let depth = 1;
      let i = m.index + m[0].length;
      while (i < css.length && depth > 0) {
        if (css[i] === '(') depth++;
        else if (css[i] === ')') depth--;
        i++;
      }
      const expr = css.slice(m.index, i);
      try {
        out += toRgba(expr);
      } catch {
        out += 'transparent';
      }
      cursor = i;
      re.lastIndex = i;
    }
    return out + css.slice(cursor);
  };

  let combinedCss = '';
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = Array.from(sheet.cssRules);
      combinedCss += rules.map((r) => r.cssText).join('\n') + '\n';
    } catch {
      // Ignore cross-origin stylesheets (e.g. Google Fonts)
    }
  }

  if (combinedCss) {
    clonedDoc.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => {
      if (node.tagName === 'LINK' && (node as HTMLLinkElement).href.startsWith('http') && !(node as HTMLLinkElement).href.startsWith(window.location.origin)) {
        return;
      }
      node.remove();
    });
    const cleanStyle = clonedDoc.createElement('style');
    cleanStyle.textContent = sanitizeCssText(combinedCss);
    clonedDoc.head.appendChild(cleanStyle);
  }
}

export async function exportDashboardToPdfScreenshot(
  element: HTMLElement,
  meta: Pick<ExportWeddingData, 'coupleName' | 'weddingDate'>,
): Promise<string> {
  const [{ jsPDF }, html2canvasMod] = await Promise.all([
    import('jspdf'),
    import('html2canvas'),
  ]);
  const html2canvas = html2canvasMod.default;

  const canvas = await html2canvas(element, {
    scale: Math.min(1.4, window.devicePixelRatio || 1.25),
    useCORS: true,
    backgroundColor: '#F5F7F6',
    logging: false,
    ignoreElements: (el) => el.hasAttribute('data-export-ignore'),
    onclone: (clonedDoc) => sanitizeTailwindV4ColorsForHtml2Canvas(clonedDoc),
  });

  // Compress as JPEG (0.76 quality) to keep PDF file size small.
  const imgData = canvas.toDataURL('image/jpeg', 0.76);
  const imgWidthPx = canvas.width;
  const imgHeightPx = canvas.height;
  // Release canvas backing buffer immediately.
  canvas.width = 0;
  canvas.height = 0;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const headerHeight = 16;

  const coupleLabel = meta.coupleName?.trim() || 'Pasangan';
  const exportDateLabel = formatDateID(getLocalDateTag());

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(30, 71, 44);
  doc.text(`Dashboard Pernikahan - ${coupleLabel}`, margin, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(79, 89, 85);
  doc.text(
    `Hari H: ${formatDateID(meta.weddingDate)}   |   Diekspor: ${exportDateLabel}`,
    margin,
    17,
  );

  const printableWidth = pageWidth - margin * 2;
  const totalImgHeightMm = (imgHeightPx * printableWidth) / imgWidthPx;
  const firstPageAvailable = pageHeight - margin - headerHeight - 6;
  const fullPageAvailable = pageHeight - margin * 2;

  let heightLeft = totalImgHeightMm;
  let offsetMm = 0;
  let pageIndex = 0;

  while (heightLeft > 0.5) {
    if (pageIndex > 0) doc.addPage();
    const yStart = pageIndex === 0 ? headerHeight + 4 : margin;
    const slotHeight = pageIndex === 0 ? firstPageAvailable : fullPageAvailable;

    // Clip outside the page body cleanly by drawing white masks when multi-page.
    doc.addImage(
      imgData,
      'JPEG',
      margin,
      yStart - offsetMm,
      printableWidth,
      totalImgHeightMm,
      undefined,
      'FAST',
    );

    if (pageIndex > 0) {
      doc.setFillColor(255, 255, 255);
      doc.rect(0, 0, pageWidth, margin, 'F');
    } else {
      doc.setFillColor(255, 255, 255);
      doc.rect(0, pageHeight - margin, pageWidth, margin, 'F');
    }
    doc.setFillColor(255, 255, 255);
    doc.rect(0, pageHeight - margin, pageWidth, margin, 'F');

    offsetMm += slotHeight;
    heightLeft -= slotHeight;
    pageIndex++;
  }

  const filename = `NabungNikah_${sanitizeFileSegment(meta.coupleName)}_${getLocalDateTag()}.pdf`;
  const blob = doc.output('blob');
  triggerDownload(blob, filename);
  return filename;
}
