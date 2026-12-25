import type { PassportReport } from '../../api/types';
import { es } from '../../i18n/es';
import { recordTitle } from '../../i18n/records';
import { theme } from '../../theme';
import { formatDate } from '../../utils/date';
import { formatKm } from '../../utils/format';

const t = es.passport;

/** Lo que escribe el usuario se pinta como texto: un "<" en una nota no debe romper el informe. */
const safe = (text: string) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

interface ReportInput {
  report: PassportReport;
  /** Solo esta en el movil: se imprime, pero queda fuera de la firma del servidor. */
  vin: string | null;
  km: number;
  /** Imagen PNG en base64 del codigo QR. */
  qr: string | null;
  isSimulated: boolean;
}

/** El informe en HTML; expo-print lo convierte en PDF dentro del movil. */
export function reportHtml({ report, vin, km, qr, isSimulated }: ReportInput) {
  const { vehicle, records } = report;
  const facts = [
    ['Vehículo', `${vehicle.brand} ${vehicle.model} (${vehicle.year})`],
    ['Motor', es.vehicle.powertrainName[vehicle.powertrain]],
    ['Matrícula', vehicle.plate],
    ['Bastidor', vin ?? `${vehicle.vinFragment}… (solo los 5 primeros)`],
    ['Kilómetros', formatKm(km)],
    [t.records, String(records.length)],
  ];
  const rows = records.map((record) =>
    [
      formatDate(record.date),
      formatKm(record.km),
      recordTitle(record, vehicle.powertrain) +
        (record.voidedByRecordId ? ' (corregido después)' : ''),
      record.kind === 'TRIP_CERTIFICATE'
        ? '—'
        : (record.workshop ?? es.records.originName[record.origin]),
      record.invoiceHash ? 'Adjunta' : '—',
    ]
      .map((cell) => `<td>${safe(cell)}</td>`)
      .join('')
  );
  const { colors } = theme;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${t.pdfTitle}</title><style>
@page{size:A4;margin:16mm}
body{font:11px Helvetica,Arial,sans-serif;color:${colors.textPrimary}}
header{display:flex;justify-content:space-between;border-bottom:3px solid ${colors.primaryDark};padding-bottom:10px}
h1{font-size:19px;margin:0 0 4px}
.muted{color:${colors.textSecondary}}
.facts{display:flex;justify-content:space-between;gap:16px;margin:16px 0;padding:12px;border:1px solid ${colors.border};border-radius:8px}
.facts td{padding:3px 12px 3px 0}
.qr{text-align:center;width:130px}
.qr img{width:110px;height:110px}
.list{width:100%;border-collapse:collapse}
.list th{background:${colors.secondary};color:#fff;text-align:left;padding:7px}
.list td{padding:7px;border-bottom:1px solid ${colors.border}}
.list tr{page-break-inside:avoid}
.mark{position:fixed;top:45%;left:0;right:0;text-align:center;font-size:64px;font-weight:bold;transform:rotate(-30deg);color:${colors.primaryDark};opacity:.07}
.warn{background:${colors.warning};padding:8px;text-align:center;font-weight:bold;margin:12px 0}
footer{margin-top:16px;word-break:break-all}
</style></head><body>
<div class="mark">AutoCheck</div>
<header><div><h1>${t.pdfTitle}</h1><div class="muted">Datos apuntados por el usuario de AutoCheck</div></div>
<div class="muted">${t.number} ${safe(report.reportId)}<br>${t.issued}: ${formatDate(report.issuedAt)}</div></header>
${isSimulated ? '<div class="warn">DATOS SIMULADOS · INFORME DE PRUEBA SIN VALIDEZ</div>' : ''}
<div class="facts"><table>${facts.map(([name, value]) => `<tr><td class="muted">${name}</td><td><b>${safe(value)}</b></td></tr>`).join('')}</table>
<div class="qr">${qr ? `<img alt="${t.qr}" src="data:image/png;base64,${qr}"><br>` : ''}<span class="muted">${t.qrHelp}</span></div></div>
<table class="list"><thead><tr><th>Fecha</th><th>Km</th><th>Servicio</th><th>Taller</th><th>Factura</th></tr></thead>
<tbody>${rows.map((row) => `<tr>${row}</tr>`).join('')}</tbody></table>
<footer class="muted">Comprobar en: ${safe(report.verifyUrl)}<br>Huella del historial: ${safe(report.chainHash)}<br>
Este informe recoge lo que el usuario ha registrado. No sustituye la revisión de un taller.</footer>
</body></html>`;
}
