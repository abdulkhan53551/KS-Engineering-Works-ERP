/**
 * Enterprise Native Print Driver (Consistent with PartyLedgerPdfDocument.jsx)
 * Generates an isolated, print-optimized A4 HTML document, triggers window.print(),
 * and cleans up the DOM.
 *
 * @param {object} config - Normalized Report Config
 * @returns {Promise<{ success: boolean }>}
 */
import { APP_NAME } from '../../config/branding';
import {
  amountToWords,
  formatAmountNumber,
  formatRupeeAmount,
  formatDateDisplay,
  getCompanyMonogram,
  escapeHtml,
} from './utils/statementHelpers';

export const buildPrintStatementHtml = (config = {}) => {
  const {
    title = 'STATEMENT OF ACCOUNT',
    company = {},
    party = {},
    period = {},
    openingBalance = 0,
    openingBalanceType = 'Dr',
    summary = {},
    agingSummary = null,
    rows = [],
    orientation = 'portrait',
  } = config;

  const companyNameRaw = (company?.name || '').toUpperCase();
  const companyName = escapeHtml(companyNameRaw);
  const companyTradeName = escapeHtml(company?.tradeName || '');
  const companyAddress = escapeHtml(company?.address || '');
  const companyGstin = escapeHtml(company?.gstin || '');
  const companyPan = escapeHtml(company?.pan || '');
  const companyContact = [
    company?.phone ? `Ph: ${escapeHtml(company.phone)}` : null,
    company?.email ? `Email: ${escapeHtml(company.email)}` : null,
  ].filter(Boolean).join(' &nbsp;|&nbsp; ');
  const companyLogo = typeof company?.logo === 'string' && company.logo.trim() ? company.logo.trim() : '';
  const monogram = escapeHtml(getCompanyMonogram(company?.name || 'KS'));

  const partyName = escapeHtml((party?.legalName || party?.displayName || 'Client Party').toUpperCase());
  const partyCode = escapeHtml(party?.partyCode || '—');
  const partyAddress = escapeHtml(party?.address || '—');
  const partyGstin = escapeHtml(party?.gstin || 'Unregistered');
  const partyStateCode = escapeHtml(party?.stateCode || (party?.gstin ? party.gstin.slice(0, 2) : '—'));
  const partyPan = escapeHtml(party?.panNumber || party?.pan || (party?.gstin && party.gstin.length >= 12 ? party.gstin.slice(2, 12) : '—'));
  const partyContact = [party?.contactPerson, party?.mobile, party?.email].filter(Boolean).map(escapeHtml).join(' &nbsp;|&nbsp; ') || '—';

  const startDateFormatted = formatDateDisplay(period?.startDate);
  const endDateFormatted = formatDateDisplay(period?.endDate);
  const periodFormatted = `${startDateFormatted} to ${endDateFormatted}`;
  const genDate = formatDateDisplay(new Date());

  const closingBalanceNum = summary?.netClosingBalance ?? 0;
  const closingBalanceType = summary?.closingBalanceType || 'Dr';
  const closingWords = escapeHtml(amountToWords(closingBalanceNum));
  const creditDaysText = agingSummary?.applicableCreditDays > 0
    ? `${agingSummary.applicableCreditDays} Days`
    : 'Standard / Immediate';

  const dataRows = rows.length > 0 && rows[0].isOpening ? rows.slice(1) : rows;
  const companyTaxLine = [
    companyGstin ? `GSTIN: ${companyGstin}` : null,
    companyPan ? `PAN: ${companyPan}` : null,
  ].filter(Boolean).join(' &nbsp;|&nbsp; ');

  const overdueSummaryHtml = agingSummary?.overdueAmount > 0 ? `
    <div class="overdue-note-row">
      <span class="overdue-note-label">Overdue${agingSummary.overdueInvoiceCount > 0 ? ` (${agingSummary.overdueInvoiceCount} Bill${agingSummary.overdueInvoiceCount > 1 ? 's' : ''})` : ''}</span>
      <span class="overdue-note-val">${escapeHtml(formatRupeeAmount(agingSummary.overdueAmount))}${agingSummary.maxOverdueDays > 0 ? ` (${agingSummary.maxOverdueDays}d past due)` : ''}</span>
    </div>
  ` : '';

  const overdueAdvisoryHtml = agingSummary?.overdueAmount > 0 ? `
    <div class="overdue-notice-box">
      <strong>Payment Advisory:</strong> Per agreed credit terms (${agingSummary.applicableCreditDays || 30} days), ${escapeHtml(formatRupeeAmount(agingSummary.overdueAmount))} is currently past due. Kindly arrange remittance at your earliest convenience.
    </div>
  ` : '';

  const rowsHtml = dataRows.map((row, idx) => {
    const debitVal = Number(row.rawDebit ?? row.debit ?? 0);
    const creditVal = Number(row.rawCredit ?? row.credit ?? 0);
    const balanceVal = Number(row.rawBalance ?? row.balanceNum ?? 0);
    const rowType = escapeHtml(String(row.voucherType || row.type || 'Entry').toUpperCase());
    const rowDesc = escapeHtml(row.description || row.particulars || '—');
    const balType = row.balanceType || (balanceVal >= 0 ? 'Dr' : 'Cr');

    let subNoteHtml = '';
    if (row.dueDate) {
      const dueStr = escapeHtml(formatDateDisplay(row.dueDate));
      if (row.isSettled) {
        subNoteHtml = `<div class="td-sub">Due: ${dueStr} &bull; Settled</div>`;
      } else if (row.isOverdue && row.overdueDays > 0) {
        subNoteHtml = `<div class="td-sub td-sub-overdue">Due: ${dueStr} &bull; Overdue ${Number(row.overdueDays)}d</div>`;
      } else {
        subNoteHtml = `<div class="td-sub">Due: ${dueStr}</div>`;
      }
    }

    return `
      <tr class="${idx % 2 === 0 ? 'row-even' : 'row-odd'}">
        <td class="col-idx num muted">${idx + 1}</td>
        <td class="col-date num">${escapeHtml(formatDateDisplay(row.date))}</td>
        <td class="col-type muted-dark">${rowType}</td>
        <td class="col-no num fw-bold">${escapeHtml(row.voucherNo || '—')}</td>
        <td class="col-desc">
          <div>${rowDesc}</div>
          ${subNoteHtml}
        </td>
        <td class="col-debit num ${debitVal > 0 ? 'fw-bold ink' : 'muted'}">${debitVal > 0 ? escapeHtml(formatAmountNumber(debitVal)) : '-'}</td>
        <td class="col-credit num ${creditVal > 0 ? 'fw-bold credit-ink' : 'muted'}">${creditVal > 0 ? escapeHtml(formatAmountNumber(creditVal)) : '-'}</td>
        <td class="col-bal num fw-bold">${escapeHtml(formatAmountNumber(Math.abs(balanceVal)))} <span class="${balType === 'Cr' ? 'credit-ink' : 'ink'}">${balType}</span></td>
      </tr>
    `;
  }).join('');

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${partyName} - ${escapeHtml(title)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans:ital,wght@0,400;0,600;0,700;1,400&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4 ${orientation || 'portrait'};
      margin: 10mm 11mm;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Noto Sans', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0f172a;
      background: #ffffff;
      font-size: 7.4pt;
      -webkit-font-smoothing: antialiased;
      print-color-adjust: exact;
      -webkit-print-color-adjust: exact;
    }
    .sheet {
      display: flex;
      flex-direction: column;
      min-height: calc(100vh - 20mm);
      background: #ffffff;
    }
    .num { font-variant-numeric: tabular-nums; }
    .fw-bold { font-weight: 700; }
    .ink { color: #0f172a; }
    .credit-ink { color: #166534; }
    .muted { color: #94a3b8; }
    .muted-dark { color: #475569; }

    /* Letterhead */
    .header-bar {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding-bottom: 10px;
      border-bottom: 2px solid #0f172a;
    }
    .company-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 64%;
    }
    .company-logo-img {
      max-width: 68px;
      max-height: 42px;
      width: auto;
      height: auto;
      object-fit: contain;
      display: block;
      flex-shrink: 0;
    }
    .company-info { flex: 1; min-width: 0; }
    .co-name { font-size: 12.5pt; font-weight: 700; color: #0f172a; letter-spacing: 0.2px; }
    .co-sub { font-size: 7pt; font-weight: 700; color: #334155; margin-top: 1px; }
    .co-meta { font-size: 6.8pt; color: #475569; line-height: 1.4; margin-top: 1.5px; }
    .doc-title-box { text-align: right; width: 34%; }
    .doc-title-txt { font-size: 13pt; font-weight: 700; color: #0f172a; letter-spacing: 0.6px; }
    .doc-sub-period { font-size: 7.4pt; font-weight: 700; color: #1e293b; margin-top: 3px; }
    .doc-meta-sub { font-size: 6.7pt; color: #64748b; margin-top: 2px; }

    /* Account Holder & Account Summary */
    .overview-row {
      display: flex;
      gap: 14px;
      margin-top: 10px;
      margin-bottom: 12px;
    }
    .party-box { flex: 1.15; padding-top: 2px; padding-right: 8px; }
    .section-eyebrow-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 3px;
      margin-bottom: 5px;
      border-bottom: 1px solid #cbd5e1;
    }
    .section-eyebrow { font-size: 6.4pt; font-weight: 700; color: #64748b; letter-spacing: 0.7px; }
    .party-code-tag {
      font-size: 6.5pt;
      font-weight: 700;
      color: #0f172a;
      background: #f1f5f9;
      padding: 1px 6px;
      border-radius: 2px;
    }
    .party-name { font-size: 9.5pt; font-weight: 700; color: #0f172a; margin-bottom: 2.5px; }
    .party-text { font-size: 7pt; color: #334155; line-height: 1.4; }
    .party-meta-line { font-size: 6.8pt; color: #475569; margin-top: 2px; }

    .summary-card {
      flex: 0.95;
      border: 1px solid #cbd5e1;
      border-radius: 2px;
      background: #ffffff;
    }
    .summary-card-header {
      background: #f1f5f9;
      padding: 4px 8px;
      border-bottom: 1px solid #cbd5e1;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .summary-card-title { font-size: 6.5pt; font-weight: 700; color: #0f172a; letter-spacing: 0.6px; }
    .summary-card-terms { font-size: 6.3pt; color: #475569; }
    .summary-card-body { padding: 4px 8px; }
    .summary-line { display: flex; justify-content: space-between; align-items: center; padding: 2.2px 0; }
    .summary-label { font-size: 7pt; color: #475569; }
    .summary-value { font-size: 7.4pt; font-weight: 700; color: #0f172a; }
    .summary-divider { border-top: 1px solid #cbd5e1; margin: 2.5px 0; }
    .summary-closing-row { display: flex; justify-content: space-between; align-items: center; padding: 2.5px 0 1.5px; }
    .summary-closing-label { font-size: 7.5pt; font-weight: 700; color: #0f172a; }
    .summary-closing-value { font-size: 8.6pt; font-weight: 700; color: #0f172a; }
    .overdue-note-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 2px;
      padding-top: 2.5px;
      border-top: 0.6px solid #e2e8f0;
    }
    .overdue-note-label, .overdue-note-val { font-size: 6.6pt; color: #991b1b; font-weight: 700; }

    /* Table */
    .comm-table {
      width: 100%;
      border-collapse: collapse;
      border-top: 1px solid #0f172a;
      table-layout: fixed;
      font-size: 7pt;
    }
    .comm-table thead tr { background: #1e293b; color: #ffffff; }
    .comm-table th {
      padding: 5px 4px;
      font-size: 6.4pt;
      font-weight: 700;
      letter-spacing: 0.35px;
      text-align: left;
      color: #ffffff;
    }
    .comm-table td {
      padding: 4.5px 4px;
      border-bottom: 0.6px solid #e2e8f0;
      color: #1e293b;
      vertical-align: top;
    }
    .comm-table tr.opening-row { background: #f1f5f9; font-weight: 700; color: #0f172a; }
    .comm-table tr.opening-row td { border-bottom: 1px solid #cbd5e1; color: #0f172a; }
    .comm-table tr.row-even { background: #ffffff; }
    .comm-table tr.row-odd { background: #f8fafc; }
    .td-sub { font-size: 5.9pt; color: #64748b; margin-top: 1.5px; }
    .td-sub-overdue { color: #991b1b; }

    .col-idx { width: 4%; text-align: center !important; }
    .col-date { width: 11%; }
    .col-type { width: 10%; }
    .col-no { width: 13%; }
    .col-desc { width: 25%; }
    .col-debit { width: 11.5%; text-align: right !important; }
    .col-credit { width: 11.5%; text-align: right !important; }
    .col-bal { width: 14%; text-align: right !important; padding-right: 5px !important; }

    .comm-table tfoot tr.period-total-row {
      background: #ffffff;
      border-top: 1.2px solid #334155;
      border-bottom: 0.6px solid #cbd5e1;
      font-weight: 700;
    }
    .comm-table tfoot tr.closing-total-row {
      background: #f1f5f9;
      border-bottom: 1.8px solid #0f172a;
      font-weight: 700;
    }
    .gt-label { text-align: right; padding-right: 8px !important; font-size: 7.2pt; font-weight: 700; color: #0f172a; }

    /* Natural Post-Table Settlement Section */
    .post-table-section { margin-top: 12px; page-break-inside: avoid; }
    .words-strip {
      padding: 5px 8px;
      background: #f8fafc;
      border: 0.8px solid #cbd5e1;
      border-radius: 2px;
    }
    .words-label { font-size: 6.4pt; color: #64748b; font-weight: 700; letter-spacing: 0.4px; }
    .words-value { font-size: 7.4pt; font-weight: 700; color: #0f172a; margin-top: 1.5px; }

    .notes-sign-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      margin-top: 12px;
    }
    .notes-box { flex: 1.4; }
    .notes-heading { font-size: 6.5pt; font-weight: 700; color: #0f172a; letter-spacing: 0.5px; margin-bottom: 3px; }
    .notes-text { font-size: 6.6pt; color: #475569; line-height: 1.4; }
    .overdue-notice-box {
      margin-top: 6px;
      padding: 4.5px 7px;
      background: #fef2f2;
      border-left: 2px solid #991b1b;
      font-size: 6.7pt;
      color: #7f1d1d;
      line-height: 1.35;
    }
    .sign-box {
      flex: 0.75;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      padding-top: 2px;
    }
    .sign-comp { font-size: 7pt; font-weight: 700; color: #0f172a; text-align: right; }
    .sign-space { height: 30px; }
    .sign-line {
      border-top: 0.8px solid #475569;
      width: 135px;
      padding-top: 3px;
      text-align: center;
      font-size: 6.6pt;
      font-weight: 700;
      color: #475569;
    }

    .doc-footer {
      margin-top: auto;
      padding-top: 6px;
      border-top: 0.8px solid #cbd5e1;
      display: flex;
      justify-content: space-between;
      font-size: 6.3pt;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header-bar">
      <div class="company-wrap">
        ${companyLogo
          ? `<img class="company-logo-img" src="${escapeHtml(companyLogo)}" alt="${companyName || 'Firm'} Logo" onerror="this.style.display='none'" />`
          : `<svg width="36" height="36" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
          <rect x="4" y="4" width="92" height="92" rx="12" fill="#0f172a" />
          <rect x="11" y="11" width="78" height="78" rx="8" fill="none" stroke="#94a3b8" stroke-width="2" />
          <text x="50" y="61" font-size="34" font-weight="bold" fill="#ffffff" text-anchor="middle">${monogram}</text>
        </svg>`
        }
        <div class="company-info">
          <div class="co-name">${companyName}</div>
          ${companyTradeName ? `<div class="co-sub">${companyTradeName}</div>` : ''}
          ${companyAddress ? `<div class="co-meta">${companyAddress}</div>` : ''}
          ${companyTaxLine ? `<div class="co-meta">${companyTaxLine}</div>` : ''}
          ${companyContact ? `<div class="co-meta">${companyContact}</div>` : ''}
        </div>
      </div>

      <div class="doc-title-box">
        <div class="doc-title-txt">${escapeHtml(title)}</div>
        <div class="doc-sub-period">Period: ${escapeHtml(periodFormatted)}</div>
        <div class="doc-meta-sub">Statement Date: ${escapeHtml(genDate)}</div>
        <div class="doc-meta-sub">Currency: INR (₹)</div>
      </div>
    </div>

    <div class="overview-row">
      <div class="party-box">
        <div class="section-eyebrow-row">
          <span class="section-eyebrow">ACCOUNT HOLDER</span>
          <span class="party-code-tag">CODE: ${partyCode}</span>
        </div>
        <div class="party-name">${partyName}</div>
        <div class="party-text">${partyAddress}</div>
        <div class="party-meta-line">GSTIN: ${partyGstin} &nbsp;|&nbsp; State: ${partyStateCode} &nbsp;|&nbsp; PAN: ${partyPan}</div>
        <div class="party-meta-line">Contact: ${partyContact}</div>
      </div>

      <div class="summary-card">
        <div class="summary-card-header">
          <span class="summary-card-title">ACCOUNT SUMMARY</span>
          <span class="summary-card-terms">Terms: ${escapeHtml(creditDaysText)}</span>
        </div>
        <div class="summary-card-body">
          <div class="summary-line">
            <span class="summary-label">Opening Balance (b/f)</span>
            <span class="summary-value num">${escapeHtml(formatRupeeAmount(openingBalance))} ${escapeHtml(openingBalanceType)}</span>
          </div>
          <div class="summary-line">
            <span class="summary-label">(+) Total Invoiced (Debits)</span>
            <span class="summary-value num">${escapeHtml(formatRupeeAmount(summary?.totalDebit || 0))}</span>
          </div>
          <div class="summary-line">
            <span class="summary-label">(-) Total Received (Credits)</span>
            <span class="summary-value num">${escapeHtml(formatRupeeAmount(summary?.totalCredit || 0))}</span>
          </div>
          <div class="summary-divider"></div>
          <div class="summary-closing-row">
            <span class="summary-closing-label">${closingBalanceType === 'Dr' ? 'Closing Balance Due' : 'Closing Credit Balance'}</span>
            <span class="summary-closing-value num">${escapeHtml(formatRupeeAmount(closingBalanceNum))} ${escapeHtml(closingBalanceType)}</span>
          </div>
          ${overdueSummaryHtml}
        </div>
      </div>
    </div>

    <table class="comm-table">
      <thead>
        <tr>
          <th class="col-idx">#</th>
          <th class="col-date">DATE</th>
          <th class="col-type">TYPE</th>
          <th class="col-no">VOUCHER NO</th>
          <th class="col-desc">PARTICULARS</th>
          <th class="col-debit num">DEBIT (₹)</th>
          <th class="col-credit num">CREDIT (₹)</th>
          <th class="col-bal num">BALANCE (₹)</th>
        </tr>
      </thead>
      <tbody>
        <tr class="opening-row">
          <td class="col-idx">—</td>
          <td class="col-date num">${escapeHtml(startDateFormatted)}</td>
          <td class="col-type">Opening</td>
          <td class="col-no">—</td>
          <td class="col-desc">Opening Balance Brought Forward</td>
          <td class="col-debit num">${openingBalanceType === 'Dr' && openingBalance > 0 ? escapeHtml(formatAmountNumber(openingBalance)) : '-'}</td>
          <td class="col-credit num">${openingBalanceType === 'Cr' && openingBalance > 0 ? escapeHtml(formatAmountNumber(openingBalance)) : '-'}</td>
          <td class="col-bal num">${escapeHtml(formatAmountNumber(openingBalance))} ${escapeHtml(openingBalanceType)}</td>
        </tr>
        ${rowsHtml}
      </tbody>
      <tfoot>
        <tr class="period-total-row">
          <td colspan="5" class="gt-label">Period Activity Total (Debits / Credits):</td>
          <td class="col-debit num">${escapeHtml(formatAmountNumber(summary?.totalDebit || 0))}</td>
          <td class="col-credit num credit-ink">${escapeHtml(formatAmountNumber(summary?.totalCredit || 0))}</td>
          <td class="col-bal num muted">—</td>
        </tr>
        <tr class="closing-total-row">
          <td colspan="5" class="gt-label">Closing Balance Carried Forward:</td>
          <td class="col-debit num muted">—</td>
          <td class="col-credit num muted">—</td>
          <td class="col-bal num" style="font-size: 7.8pt;">${escapeHtml(formatRupeeAmount(closingBalanceNum))} ${escapeHtml(closingBalanceType)}</td>
        </tr>
      </tfoot>
    </table>

    <div class="post-table-section">
      <div class="words-strip">
        <div class="words-label">CLOSING BALANCE IN WORDS</div>
        <div class="words-value">${closingWords} (${closingBalanceType === 'Dr' ? 'Receivable / Debit Balance' : 'Credit Balance'})</div>
      </div>

      <div class="notes-sign-row">
        <div class="notes-box">
          <div class="notes-heading">VERIFICATION & SETTLEMENT TERMS</div>
          <div class="notes-text">
            Please review this statement of account and notify us of any discrepancy within 7 business days from receipt; otherwise this statement shall be considered reconciled and confirmed.
          </div>
          ${overdueAdvisoryHtml}
        </div>

        <div class="sign-box">
          <div class="sign-comp">For ${companyName || 'Authorized Issuer'}</div>
          <div class="sign-space"></div>
          <div class="sign-line">Authorised Signatory</div>
        </div>
      </div>
    </div>

    <div class="doc-footer">
      <span>This is a computer-generated statement &nbsp;|&nbsp; Party Code: ${partyCode} &nbsp;|&nbsp; Generated: ${escapeHtml(genDate)}</span>
      <span>${escapeHtml(APP_NAME)}</span>
    </div>
  </div>
</body>
</html>
  `;
};

export const exportToPrint = async (config) => {
  return new Promise((resolve, reject) => {
    try {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.top = '-9999px';
      iframe.style.left = '-9999px';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = 'none';
      document.body.appendChild(iframe);

      const doc = iframe.contentDocument || iframe.contentWindow.document;
      const html = buildPrintStatementHtml(config);

      doc.open();
      doc.write(html);
      doc.close();

      const waitForImages = async () => {
        const imgs = Array.from(doc.images || []);
        if (imgs.length === 0) return;
        await Promise.race([
          Promise.all(
            imgs.map((img) =>
              img.complete
                ? Promise.resolve()
                : new Promise((res) => {
                    img.addEventListener('load', res, { once: true });
                    img.addEventListener('error', res, { once: true });
                  })
            )
          ),
          new Promise((res) => setTimeout(res, 2500)),
        ]);
      };

      iframe.contentWindow.focus();
      setTimeout(async () => {
        await waitForImages();
        iframe.contentWindow.print();
        resolve({ success: true });

        setTimeout(() => {
          iframe.remove();
        }, 2000);
      }, 250);
    } catch (err) {
      console.error('[PrintDriver] Print generation error:', err);
      reject(err);
    }
  });
};
