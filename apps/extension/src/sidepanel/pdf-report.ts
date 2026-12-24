import type { AuditFindingOutput, ExtensionIngestInput, SeoSalesPackage } from '@shoplens/shared';
import type { ImageResolutionAudit, PageExtrasPayload } from '../content/marketplace-extractor';
import type { AmazonListingKit } from './marketplace-growth';

export interface BrandedPdfReportInput {
  agencyName: string;
  extracted: ExtensionIngestInput;
  pageExtras: PageExtrasPayload | null;
  qualityScore: number;
  checkupScore: number;
  checkupItems: { label: string; detail: string; status: 'ok' | 'warn' | 'fail' }[];
  findings: (AuditFindingOutput & { copyText: string })[];
  seoPkg: SeoSalesPackage | null;
  etsyTags: string[];
  amazonKit: AmazonListingKit | null;
  imageAudits: ImageResolutionAudit[];
  marketSummary: { min: number; avg: number; max: number; count: number } | null;
  currencyLabel: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildBrandedReportHtml(input: BrandedPdfReportInput): string {
  const brandTitle = input.agencyName.trim() || 'ShopLens';
  const dateStr = new Date().toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const product = input.extracted.product;
  const priceText = input.pageExtras?.priceTry
    ? `${input.pageExtras.priceTry.toLocaleString('tr-TR')} ${input.currencyLabel}`
    : '—';

  const checkupRows = input.checkupItems
    .map(
      (item) => `
      <tr>
        <td><strong>${escapeHtml(item.label)}</strong></td>
        <td>${escapeHtml(item.detail)}</td>
        <td><span class="pill ${item.status}">${
          item.status === 'ok' ? 'TAMAM' : item.status === 'warn' ? 'GELİŞTİR' : 'EKSİK'
        }</span></td>
      </tr>`,
    )
    .join('');

  const findingCards = input.findings
    .slice(0, 12)
    .map(
      (f) => `
      <div class="finding">
        <div class="finding-head">
          <strong>${escapeHtml(f.name)}</strong>
          <span class="sev ${escapeHtml(f.severity)}">${escapeHtml(f.severity)}</span>
        </div>
        <p>${escapeHtml(f.description)}</p>
        <div class="fix"><strong>Önerilen Metin:</strong> ${escapeHtml(f.copyText)}</div>
      </div>`,
    )
    .join('');

  const titleList = input.seoPkg
    ? input.seoPkg.suggestedTitles
        .map(
          (t) => `<li><strong>${escapeHtml(t.angle)}:</strong> ${escapeHtml(t.title)} <em>(${t.charCount} krk)</em></li>`,
        )
        .join('')
    : '';

  const etsyBlock =
    input.etsyTags.length > 0
      ? `<section>
          <h2>Etsy SEO Etiketleri (${input.etsyTags.length}/13)</h2>
          <div class="tags">${input.etsyTags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>
        </section>`
      : '';

  const amazonBlock = input.amazonKit
    ? `<section>
        <h2>Amazon 5 Bullet Point &amp; Backend Search Terms</h2>
        <ul class="clean-list">${input.amazonKit.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
        <p class="backend"><strong>Backend Search Terms (${input.amazonKit.backendBytes}/249 byte):</strong> ${escapeHtml(input.amazonKit.backendSearchTerms || '—')}</p>
      </section>`
    : '';

  const marketBlock = input.marketSummary
    ? `<section>
        <h2>Piyasa Fiyat Özeti (${input.marketSummary.count} teklif)</h2>
        <div class="kpis three">
          <div class="kpi"><small>En Düşük</small><strong>${input.marketSummary.min.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ${escapeHtml(input.currencyLabel)}</strong></div>
          <div class="kpi"><small>Ortalama</small><strong>${input.marketSummary.avg.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ${escapeHtml(input.currencyLabel)}</strong></div>
          <div class="kpi"><small>En Yüksek</small><strong>${input.marketSummary.max.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ${escapeHtml(input.currencyLabel)}</strong></div>
        </div>
      </section>`
    : '';

  const hdCount = input.imageAudits.filter((i) => i.status === 'HD').length;
  const lowResCount = input.imageAudits.filter((i) => i.status === 'LOW_RES').length;

  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(brandTitle)} — Ürün Denetim Raporu</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 0; padding: 32px; color: #111318; background: #fff; line-height: 1.5; }
    .toolbar { display: flex; justify-content: flex-end; gap: 8px; margin-bottom: 18px; }
    .btn { background: #0B3B36; color: #fff; border: none; padding: 10px 18px; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 13px; }
    header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #0B3B36; padding-bottom: 16px; margin-bottom: 24px; gap: 16px; }
    .brand { font-size: 22px; font-weight: 800; color: #0B3B36; }
    .subtitle { font-size: 12px; color: #64748b; }
    h1 { font-size: 18px; margin: 0 0 6px; }
    h2 { font-size: 14px; color: #0B3B36; text-transform: uppercase; letter-spacing: 0.04em; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin: 24px 0 12px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 18px 0; }
    .kpis.three { grid-template-columns: repeat(3, 1fr); }
    .kpi { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; background: #f8fafc; }
    .kpi small { display: block; color: #64748b; font-size: 11px; font-weight: 600; }
    .kpi strong { font-size: 20px; color: #0B3B36; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 8px 10px; text-align: left; }
    th { background: #f1f5f9; font-size: 11px; text-transform: uppercase; color: #475569; }
    .pill { display: inline-block; padding: 2px 8px; border-radius: 99px; font-size: 10px; font-weight: 700; }
    .pill.ok { background: #d1fae5; color: #065f46; }
    .pill.warn { background: #fef3c7; color: #92400e; }
    .pill.fail { background: #ffe4e6; color: #9f1239; }
    .finding { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; margin-bottom: 10px; font-size: 12px; page-break-inside: avoid; }
    .finding-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 4px; }
    .sev { font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 6px; background: #e2e8f0; }
    .sev.CRITICAL, .sev.HIGH { background: #ffe4e6; color: #9f1239; }
    .fix { background: #ecfdf5; border-left: 3px solid #059669; padding: 8px 10px; border-radius: 4px; margin-top: 6px; font-size: 11px; }
    .tags { display: flex; flex-wrap: wrap; gap: 6px; }
    .tag { background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; padding: 3px 9px; border-radius: 99px; font-size: 11px; font-weight: 600; }
    .clean-list { font-size: 12px; padding-left: 18px; }
    .clean-list li { margin-bottom: 6px; }
    .backend { font-size: 11px; background: #f8fafc; padding: 10px; border-radius: 8px; border: 1px solid #e2e8f0; }
    footer { margin-top: 28px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8; display: flex; justify-content: space-between; }
    @media print { .toolbar { display: none; } body { padding: 12px; } }
  </style>
</head>
<body>
  <div class="toolbar">
    <button id="shoplens-print-btn" class="btn">PDF Olarak Kaydet / Yazdır</button>
  </div>
  <header>
    <div>
      <div class="brand">${escapeHtml(brandTitle)}</div>
      <div class="subtitle">E-Ticaret Ürün Kalite, İade Riski &amp; SEO Denetim Raporu</div>
    </div>
    <div style="text-align:right">
      <div class="subtitle">${escapeHtml(dateStr)}</div>
      <div class="subtitle">${escapeHtml(input.pageExtras?.platformLabel || input.extracted.marketplace)}</div>
    </div>
  </header>

  <h1>${escapeHtml(product.title)}</h1>
  <div class="subtitle">${escapeHtml(input.extracted.pageUrl)}</div>

  <div class="kpis">
    <div class="kpi"><small>İade / Kalite Skoru</small><strong>${input.qualityScore}/100</strong></div>
    <div class="kpi"><small>Check-Up Skoru</small><strong>%${input.checkupScore}</strong></div>
    <div class="kpi"><small>SEO &amp; Satış</small><strong>${input.seoPkg?.seoScore ?? 0}/100</strong></div>
    <div class="kpi"><small>Fiyat</small><strong>${escapeHtml(priceText)}</strong></div>
  </div>

  <section>
    <h2>Ürün Check-Up Özeti</h2>
    <table>
      <thead><tr><th>Kontrol</th><th>Detay</th><th>Durum</th></tr></thead>
      <tbody>${checkupRows}</tbody>
    </table>
    <p class="subtitle" style="margin-top:8px">Görseller: ${input.imageAudits.length} adet (${hdCount} HD, ${lowResCount} düşük çözünürlük)</p>
  </section>

  ${marketBlock}

  <section>
    <h2>Tespit Edilen Bulgular (${input.findings.length})</h2>
    ${findingCards || '<p class="subtitle">Kritik çelişki veya hata tespit edilmedi.</p>'}
  </section>

  ${titleList ? `<section><h2>Önerilen SEO Başlıkları</h2><ul class="clean-list">${titleList}</ul></section>` : ''}
  ${etsyBlock}
  ${amazonBlock}

  <footer>
    <span>${escapeHtml(brandTitle)} tarafından hazırlandı</span>
    <span>Salt-okunur doğrulama raporu</span>
  </footer>
</body>
</html>`;
}

export function openBrandedPdfReport(input: BrandedPdfReportInput): boolean {
  const html = buildBrandedReportHtml(input);
  // Write directly without noopener/noreferrer so MV3 CSP never breaks the print button.
  const win = window.open('', '_blank', 'width=960,height=820');
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  const printBtn = win.document.getElementById('shoplens-print-btn');
  if (printBtn) {
    printBtn.addEventListener('click', () => {
      win.focus();
      win.print();
    });
  }
  win.focus();
  return true;
}
