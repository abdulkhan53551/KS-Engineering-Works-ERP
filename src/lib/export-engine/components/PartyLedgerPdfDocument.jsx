import React from 'react';
import {
  Document,
  Page,
  View,
  Text,
  Image,
  StyleSheet,
  Svg,
  Rect,
  Font,
} from '@react-pdf/renderer';
import {
  amountToWords,
  formatAmountNumber,
  formatRupeeAmount,
  formatDateDisplay,
  getCompanyMonogram,
} from '../utils/statementHelpers';

// Register Unicode-compliant Noto Sans font with full Rupee (₹) glyph support
const origin = typeof window !== 'undefined' && window.location?.origin
  ? window.location.origin
  : '';

Font.register({
  family: 'Noto Sans',
  fonts: [
    {
      src: `${origin}/fonts/NotoSans-Regular.ttf`,
      fontWeight: 'normal',
    },
    {
      src: `${origin}/fonts/NotoSans-Bold.ttf`,
      fontWeight: 'bold',
    },
    {
      src: `${origin}/fonts/NotoSans-Italic.ttf`,
      fontStyle: 'italic',
    },
  ],
});

// Disable automatic hyphenation for clean financial figures & party names
Font.registerHyphenationCallback((word) => [word]);

const styles = StyleSheet.create({
  page: {
    paddingTop: 24,
    paddingBottom: 20,
    paddingHorizontal: 26,
    fontFamily: 'Noto Sans',
    backgroundColor: '#ffffff',
    fontSize: 7.4,
    color: '#0f172a',
    flexDirection: 'column',
  },
  // Letterhead
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: 10,
    borderBottomWidth: 1.8,
    borderBottomColor: '#0f172a',
  },
  companyWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '64%',
  },
  companyLogoImg: {
    height: 42,
    maxWidth: 68,
    objectFit: 'contain',
    flexShrink: 0,
  },
  contLogoImg: {
    height: 24,
    maxWidth: 42,
    objectFit: 'contain',
    flexShrink: 0,
  },
  coName: {
    fontSize: 12.5,
    fontWeight: 'bold',
    color: '#0f172a',
    letterSpacing: 0.2,
  },
  coSub: {
    fontSize: 7,
    fontWeight: 'bold',
    color: '#334155',
    marginTop: 1,
  },
  coMeta: {
    fontSize: 6.8,
    color: '#475569',
    lineHeight: 1.35,
    marginTop: 1.5,
  },
  docTitleBox: {
    alignItems: 'flex-end',
    width: '34%',
  },
  docTitleTxt: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#0f172a',
    letterSpacing: 0.6,
  },
  docSubPeriod: {
    fontSize: 7.4,
    fontWeight: 'bold',
    color: '#1e293b',
    marginTop: 3,
  },
  docMetaSub: {
    fontSize: 6.7,
    color: '#64748b',
    marginTop: 2,
  },

  // 2-Column Account Info + Reconciliation Snapshot
  overviewRow: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 10,
    marginBottom: 12,
  },
  partyBox: {
    flex: 1.15,
    paddingTop: 2,
    paddingRight: 8,
  },
  sectionEyebrowRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 3,
    marginBottom: 5,
    borderBottomWidth: 0.8,
    borderBottomColor: '#cbd5e1',
  },
  sectionEyebrow: {
    fontSize: 6.4,
    fontWeight: 'bold',
    color: '#64748b',
    letterSpacing: 0.7,
  },
  partyCodeTag: {
    fontSize: 6.5,
    fontWeight: 'bold',
    color: '#0f172a',
    backgroundColor: '#f1f5f9',
    paddingVertical: 1,
    paddingHorizontal: 5,
    borderRadius: 2,
  },
  partyName: {
    fontSize: 9.5,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 2.5,
  },
  partyText: {
    fontSize: 7,
    color: '#334155',
    lineHeight: 1.4,
  },
  partyMetaLine: {
    fontSize: 6.8,
    color: '#475569',
    marginTop: 2,
  },

  // Right Account Summary Card (Zoho / Bank Statement style)
  summaryCard: {
    flex: 0.95,
    borderWidth: 0.8,
    borderColor: '#cbd5e1',
    borderRadius: 2,
    backgroundColor: '#ffffff',
  },
  summaryCardHeader: {
    backgroundColor: '#f1f5f9',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderBottomWidth: 0.8,
    borderBottomColor: '#cbd5e1',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryCardTitle: {
    fontSize: 6.5,
    fontWeight: 'bold',
    color: '#0f172a',
    letterSpacing: 0.6,
  },
  summaryCardTerms: {
    fontSize: 6.3,
    color: '#475569',
  },
  summaryCardBody: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  summaryLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2.2,
  },
  summaryLabel: {
    fontSize: 7,
    color: '#475569',
  },
  summaryValue: {
    fontSize: 7.4,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  summaryDivider: {
    borderTopWidth: 0.8,
    borderTopColor: '#cbd5e1',
    marginVertical: 2.5,
  },
  summaryClosingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2.5,
    paddingBottom: 1.5,
  },
  summaryClosingLabel: {
    fontSize: 7.5,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  summaryClosingValue: {
    fontSize: 8.6,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  overdueNoteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
    paddingTop: 2.5,
    borderTopWidth: 0.6,
    borderTopColor: '#e2e8f0',
  },
  overdueNoteLabel: {
    fontSize: 6.6,
    color: '#991b1b',
    fontWeight: 'bold',
  },
  overdueNoteVal: {
    fontSize: 6.9,
    color: '#991b1b',
    fontWeight: 'bold',
  },

  // Transactions Table
  tableBox: {
    borderTopWidth: 0.8,
    borderTopColor: '#0f172a',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#1e293b',
    paddingVertical: 5,
    paddingHorizontal: 2,
    alignItems: 'center',
  },
  th: {
    fontSize: 6.4,
    fontWeight: 'bold',
    color: '#ffffff',
    letterSpacing: 0.35,
    paddingHorizontal: 4,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 4.5,
    paddingHorizontal: 2,
    borderBottomWidth: 0.6,
    borderBottomColor: '#e2e8f0',
    alignItems: 'flex-start',
  },
  tableRowEven: {
    backgroundColor: '#ffffff',
  },
  tableRowOdd: {
    backgroundColor: '#f8fafc',
  },
  openingRow: {
    flexDirection: 'row',
    paddingVertical: 4.5,
    paddingHorizontal: 2,
    backgroundColor: '#f1f5f9',
    borderBottomWidth: 0.8,
    borderBottomColor: '#cbd5e1',
    alignItems: 'center',
  },
  openingTd: {
    fontSize: 7,
    color: '#0f172a',
    fontWeight: 'bold',
    paddingHorizontal: 4,
  },
  td: {
    fontSize: 7,
    color: '#1e293b',
    paddingHorizontal: 4,
  },
  tdSub: {
    fontSize: 5.9,
    color: '#64748b',
    marginTop: 1,
  },
  tdSubOverdue: {
    fontSize: 5.9,
    color: '#991b1b',
    marginTop: 1,
  },

  // Totals / Carry Rows
  carryRow: {
    flexDirection: 'row',
    paddingVertical: 4,
    paddingHorizontal: 2,
    backgroundColor: '#f8fafc',
    borderTopWidth: 0.8,
    borderTopColor: '#cbd5e1',
    borderBottomWidth: 0.8,
    borderBottomColor: '#cbd5e1',
    alignItems: 'center',
  },
  carryLabelCol: {
    width: '63%',
    textAlign: 'right',
    paddingRight: 8,
  },
  carryText: {
    fontSize: 6.8,
    fontWeight: 'bold',
    color: '#334155',
  },
  periodTotalRow: {
    flexDirection: 'row',
    paddingVertical: 4.5,
    paddingHorizontal: 2,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#334155',
    borderBottomWidth: 0.6,
    borderBottomColor: '#cbd5e1',
    alignItems: 'center',
  },
  closingTotalRow: {
    flexDirection: 'row',
    paddingVertical: 5,
    paddingHorizontal: 2,
    backgroundColor: '#f1f5f9',
    borderBottomWidth: 1.6,
    borderBottomColor: '#0f172a',
    alignItems: 'center',
  },
  gtLabelCol: {
    width: '63%',
    textAlign: 'right',
    paddingRight: 8,
  },
  gtLabelText: {
    fontSize: 7.2,
    fontWeight: 'bold',
    color: '#0f172a',
  },

  // Column Widths (sum = 100%)
  colIdx: { width: '4%', textAlign: 'center' },
  colDate: { width: '11%', textAlign: 'left' },
  colType: { width: '10%' },
  colNo: { width: '13%' },
  colDesc: { width: '25%' },
  colDebit: { width: '11.5%', textAlign: 'right' },
  colCredit: { width: '11.5%', textAlign: 'right' },
  colBal: { width: '14%', textAlign: 'right', paddingRight: 5 },

  // Page 2+ Continuation Bar
  contBar: {
    paddingBottom: 6,
    marginBottom: 8,
    borderBottomWidth: 1.2,
    borderBottomColor: '#0f172a',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  contComp: {
    fontSize: 9.5,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  contParty: {
    fontSize: 6.8,
    color: '#475569',
    marginTop: 1,
  },
  contTitle: {
    fontSize: 9.5,
    fontWeight: 'bold',
    color: '#0f172a',
    textAlign: 'right',
    letterSpacing: 0.4,
  },
  contMeta: {
    fontSize: 6.6,
    color: '#64748b',
    marginTop: 1.5,
    textAlign: 'right',
  },

  // Natural Post-Table Summary, Words, Notice & Signatory
  postTableSection: {
    marginTop: 12,
  },
  wordsStrip: {
    paddingVertical: 5,
    paddingHorizontal: 8,
    backgroundColor: '#f8fafc',
    borderWidth: 0.7,
    borderColor: '#cbd5e1',
    borderRadius: 2,
  },
  wordsLabel: {
    fontSize: 6.4,
    color: '#64748b',
    fontWeight: 'bold',
    letterSpacing: 0.4,
  },
  wordsValue: {
    fontSize: 7.4,
    fontWeight: 'bold',
    color: '#0f172a',
    marginTop: 1.5,
  },
  notesSignRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 16,
    marginTop: 12,
  },
  notesBox: {
    flex: 1.4,
  },
  notesHeading: {
    fontSize: 6.5,
    fontWeight: 'bold',
    color: '#0f172a',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  notesText: {
    fontSize: 6.6,
    color: '#475569',
    lineHeight: 1.4,
  },
  overdueNoticeBox: {
    marginTop: 6,
    paddingVertical: 4.5,
    paddingHorizontal: 7,
    backgroundColor: '#fef2f2',
    borderLeftWidth: 2,
    borderLeftColor: '#991b1b',
  },
  overdueNoticeTxt: {
    fontSize: 6.7,
    color: '#7f1d1d',
    lineHeight: 1.35,
  },
  signBox: {
    flex: 0.75,
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  signComp: {
    fontSize: 7,
    fontWeight: 'bold',
    color: '#0f172a',
    textAlign: 'right',
  },
  signSpace: {
    height: 30,
  },
  signLine: {
    borderTopWidth: 0.8,
    borderTopColor: '#475569',
    width: 135,
    paddingTop: 3,
    alignItems: 'center',
  },
  signLabel: {
    fontSize: 6.6,
    color: '#475569',
    fontWeight: 'bold',
  },
  continuationNotice: {
    marginTop: 8,
    fontSize: 6.8,
    color: '#475569',
    fontStyle: 'italic',
    textAlign: 'right',
  },

  // Pinned Minimal Page Footer
  docFooter: {
    marginTop: 'auto',
    paddingTop: 6,
    borderTopWidth: 0.7,
    borderTopColor: '#cbd5e1',
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 6.3,
    color: '#64748b',
  },
});

const CorporateMonogram = ({ initials = 'KS', size = 34 }) => (
  <Svg width={size} height={size} viewBox="0 0 100 100">
    <Rect x={4} y={4} width={92} height={92} rx={12} fill="#0f172a" />
    <Rect x={11} y={11} width={78} height={78} rx={8} fill="none" stroke="#94a3b8" strokeWidth={2} />
    <Text
      x={50}
      y={59}
      fontSize={34}
      fontWeight="bold"
      fill="#ffffff"
      textAnchor="middle"
    >
      {initials}
    </Text>
  </Svg>
);

const CompanyBrandMark = ({ logoSrc, initials = 'KS', compact = false }) => {
  if (logoSrc) {
    return (
      <Image
        src={logoSrc}
        style={compact ? styles.contLogoImg : styles.companyLogoImg}
      />
    );
  }
  return <CorporateMonogram initials={initials} size={compact ? 22 : 36} />;
};

const PartyLedgerPdfDocument = ({ config = {} }) => {
  const {
    company = {},
    party = {},
    period = {},
    openingBalance = 0,
    openingBalanceType = 'Dr',
    summary = {},
    agingSummary = null,
    rows = [],
  } = config;

  const companyName = (company?.name || '').toUpperCase();
  const companyAddress = company?.address || '';
  const companyGstin = company?.gstin || '';
  const companyPan = company?.pan || '';
  const companyTaxLine = [
    companyGstin ? `GSTIN: ${companyGstin}` : null,
    companyPan ? `PAN: ${companyPan}` : null,
  ].filter(Boolean).join('  |  ');
  const companyContact = [
    company?.phone ? `Ph: ${company.phone}` : null,
    company?.email ? `Email: ${company.email}` : null,
  ].filter(Boolean).join('  |  ');
  const companyLogo = typeof company?.logo === 'string' && company.logo.trim() ? company.logo.trim() : null;
  const monogram = getCompanyMonogram(company?.name || 'KS');

  const partyName = (party?.legalName || party?.displayName || '').toUpperCase();
  const partyCode = party?.partyCode || '—';
  const partyAddress = party?.address || '—';
  const partyGstin = party?.gstin || 'Unregistered';
  const partyStateCode = party?.stateCode || (party?.gstin ? party.gstin.slice(0, 2) : '—');
  const partyPan = party?.panNumber || party?.pan || (party?.gstin && party.gstin.length >= 12 ? party.gstin.slice(2, 12) : '—');
  const partyContact = [party?.contactPerson, party?.mobile, party?.email].filter(Boolean).join('  |  ') || '—';

  const startDateFormatted = formatDateDisplay(period?.startDate);
  const endDateFormatted = formatDateDisplay(period?.endDate);
  const periodFormatted = `${startDateFormatted} to ${endDateFormatted}`;

  const genDate = formatDateDisplay(new Date());
  const closingBalanceNum = summary?.netClosingBalance ?? 0;
  const closingBalanceType = summary?.closingBalanceType || 'Dr';
  const closingWords = amountToWords(closingBalanceNum);
  const creditDaysText = agingSummary?.applicableCreditDays > 0
    ? `${agingSummary.applicableCreditDays} Days`
    : 'Standard / Immediate';

  // Pagination Chunking
  const PAGE_1_ROWS = 16;
  const SUBSEQUENT_PAGE_ROWS = 22;

  const isOpeningRowPresent = rows.length > 0 && rows[0].isOpening;
  const dataRows = isOpeningRowPresent ? rows.slice(1) : rows;

  const pages = [];
  if (dataRows.length <= PAGE_1_ROWS) {
    pages.push(dataRows);
  } else {
    pages.push(dataRows.slice(0, PAGE_1_ROWS));
    let rem = dataRows.slice(PAGE_1_ROWS);
    while (rem.length > 0) {
      pages.push(rem.slice(0, SUBSEQUENT_PAGE_ROWS));
      rem = rem.slice(SUBSEQUENT_PAGE_ROWS);
    }
  }

  const totalPages = pages.length;

  return (
    <Document>
      {pages.map((pageRows, pageIdx) => {
        const isFirstPage = pageIdx === 0;
        const isLastPage = pageIdx === totalPages - 1;
        const pageNumber = pageIdx + 1;

        let offset = 0;
        for (let p = 0; p < pageIdx; p++) {
          offset += pages[p].length;
        }

        const lastRowOnPage = pageRows[pageRows.length - 1];
        const carryDebit = pageRows.reduce((acc, r) => acc + Number(r.rawDebit ?? r.debit ?? 0), 0);
        const carryCredit = pageRows.reduce((acc, r) => acc + Number(r.rawCredit ?? r.credit ?? 0), 0);
        const carryBalance = lastRowOnPage ? (lastRowOnPage.rawBalance ?? lastRowOnPage.balanceNum ?? 0) : 0;
        const carryBalanceType = lastRowOnPage ? (lastRowOnPage.balanceType || (carryBalance >= 0 ? 'Dr' : 'Cr')) : 'Dr';

        return (
          <Page key={pageIdx} size="A4" style={styles.page}>
            {/* Header */}
            {isFirstPage ? (
              <View>
                <View style={styles.headerBar}>
                  <View style={styles.companyWrap}>
                    <CompanyBrandMark logoSrc={companyLogo} initials={monogram} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.coName}>{companyName}</Text>
                      {company?.tradeName ? <Text style={styles.coSub}>{company.tradeName}</Text> : null}
                      {companyAddress ? <Text style={styles.coMeta}>{companyAddress}</Text> : null}
                      {companyTaxLine ? <Text style={styles.coMeta}>{companyTaxLine}</Text> : null}
                      {companyContact ? <Text style={styles.coMeta}>{companyContact}</Text> : null}
                    </View>
                  </View>

                  <View style={styles.docTitleBox}>
                    <Text style={styles.docTitleTxt}>STATEMENT OF ACCOUNT</Text>
                    <Text style={styles.docSubPeriod}>{`Period: ${periodFormatted}`}</Text>
                    <Text style={styles.docMetaSub}>{`Statement Date: ${genDate}`}</Text>
                    <Text style={styles.docMetaSub}>Currency: INR (₹)</Text>
                  </View>
                </View>

                {/* Two-Column Party Details + Reconcilable Account Summary */}
                <View style={styles.overviewRow}>
                  <View style={styles.partyBox}>
                    <View style={styles.sectionEyebrowRow}>
                      <Text style={styles.sectionEyebrow}>ACCOUNT HOLDER</Text>
                      <Text style={styles.partyCodeTag}>{`CODE: ${partyCode}`}</Text>
                    </View>
                    <Text style={styles.partyName}>{partyName}</Text>
                    <Text style={styles.partyText}>{partyAddress}</Text>
                    <Text style={styles.partyMetaLine}>
                      {`GSTIN: ${partyGstin}  |  State: ${partyStateCode}  |  PAN: ${partyPan}`}
                    </Text>
                    <Text style={styles.partyMetaLine}>{`Contact: ${partyContact}`}</Text>
                  </View>

                  <View style={styles.summaryCard}>
                    <View style={styles.summaryCardHeader}>
                      <Text style={styles.summaryCardTitle}>ACCOUNT SUMMARY</Text>
                      <Text style={styles.summaryCardTerms}>{`Terms: ${creditDaysText}`}</Text>
                    </View>
                    <View style={styles.summaryCardBody}>
                      <View style={styles.summaryLine}>
                        <Text style={styles.summaryLabel}>Opening Balance (b/f)</Text>
                        <Text style={styles.summaryValue}>
                          {`${formatRupeeAmount(openingBalance)} ${openingBalanceType}`}
                        </Text>
                      </View>
                      <View style={styles.summaryLine}>
                        <Text style={styles.summaryLabel}>(+) Total Invoiced (Debits)</Text>
                        <Text style={styles.summaryValue}>{formatRupeeAmount(summary?.totalDebit || 0)}</Text>
                      </View>
                      <View style={styles.summaryLine}>
                        <Text style={styles.summaryLabel}>(-) Total Received (Credits)</Text>
                        <Text style={styles.summaryValue}>{formatRupeeAmount(summary?.totalCredit || 0)}</Text>
                      </View>
                      <View style={styles.summaryDivider} />
                      <View style={styles.summaryClosingRow}>
                        <Text style={styles.summaryClosingLabel}>
                          {closingBalanceType === 'Dr' ? 'Closing Balance Due' : 'Closing Credit Balance'}
                        </Text>
                        <Text style={styles.summaryClosingValue}>
                          {`${formatRupeeAmount(closingBalanceNum)} ${closingBalanceType}`}
                        </Text>
                      </View>
                      {agingSummary?.overdueAmount > 0 && (
                        <View style={styles.overdueNoteRow}>
                          <Text style={styles.overdueNoteLabel}>
                            {`Overdue${agingSummary.overdueInvoiceCount > 0 ? ` (${agingSummary.overdueInvoiceCount} Bill${agingSummary.overdueInvoiceCount > 1 ? 's' : ''})` : ''}`}
                          </Text>
                          <Text style={styles.overdueNoteVal}>
                            {`${formatRupeeAmount(agingSummary.overdueAmount)}${agingSummary.maxOverdueDays > 0 ? ` (${agingSummary.maxOverdueDays}d past due)` : ''}`}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              </View>
            ) : (
              /* Continuation Header on Page 2+ */
              <View style={styles.contBar}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, width: '62%' }}>
                  <CompanyBrandMark logoSrc={companyLogo} initials={monogram} compact />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.contComp}>{companyName}</Text>
                    <Text style={styles.contParty}>{`Account: ${partyName} (${partyCode})`}</Text>
                  </View>
                </View>
                <View style={{ width: '36%', alignItems: 'flex-end' }}>
                  <Text style={styles.contTitle}>STATEMENT OF ACCOUNT</Text>
                  <Text style={styles.contMeta}>{`Period: ${periodFormatted}  |  Page ${pageNumber} of ${totalPages}`}</Text>
                </View>
              </View>
            )}

            {/* Transactions Table */}
            <View style={styles.tableBox}>
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.th, styles.colIdx]}>#</Text>
                <Text style={[styles.th, styles.colDate]}>DATE</Text>
                <Text style={[styles.th, styles.colType]}>TYPE</Text>
                <Text style={[styles.th, styles.colNo]}>VOUCHER NO</Text>
                <Text style={[styles.th, styles.colDesc]}>PARTICULARS</Text>
                <Text style={[styles.th, styles.colDebit]}>DEBIT (₹)</Text>
                <Text style={[styles.th, styles.colCredit]}>CREDIT (₹)</Text>
                <Text style={[styles.th, styles.colBal]}>BALANCE (₹)</Text>
              </View>

              {/* Opening Balance Row on Page 1 */}
              {isFirstPage && (
                <View style={styles.openingRow}>
                  <Text style={[styles.openingTd, styles.colIdx]}>—</Text>
                  <Text style={[styles.openingTd, styles.colDate]}>{startDateFormatted}</Text>
                  <Text style={[styles.openingTd, styles.colType]}>Opening</Text>
                  <Text style={[styles.openingTd, styles.colNo]}>—</Text>
                  <Text style={[styles.openingTd, styles.colDesc]}>Opening Balance Brought Forward</Text>
                  <Text style={[styles.openingTd, styles.colDebit]}>
                    {openingBalanceType === 'Dr' && openingBalance > 0 ? formatAmountNumber(openingBalance) : '-'}
                  </Text>
                  <Text style={[styles.openingTd, styles.colCredit]}>
                    {openingBalanceType === 'Cr' && openingBalance > 0 ? formatAmountNumber(openingBalance) : '-'}
                  </Text>
                  <Text style={[styles.openingTd, styles.colBal]}>
                    {`${formatAmountNumber(openingBalance)} ${openingBalanceType}`}
                  </Text>
                </View>
              )}

              {/* Brought Forward Row on Page 2+ */}
              {!isFirstPage && (
                <View style={styles.carryRow}>
                  <View style={styles.carryLabelCol}>
                    <Text style={styles.carryText}>{`Brought Forward from Page ${pageNumber - 1}`}</Text>
                  </View>
                  <Text style={[styles.td, styles.colDebit, { fontWeight: 'bold' }]}>
                    {formatAmountNumber(carryDebit)}
                  </Text>
                  <Text style={[styles.td, styles.colCredit, { fontWeight: 'bold' }]}>
                    {formatAmountNumber(carryCredit)}
                  </Text>
                  <Text style={[styles.td, styles.colBal, { fontWeight: 'bold' }]}>
                    {`${formatAmountNumber(Math.abs(carryBalance))} ${carryBalanceType}`}
                  </Text>
                </View>
              )}

              {/* Transaction Rows */}
              {pageRows.map((row, rIdx) => {
                const globalIdx = offset + rIdx + 1;
                const isEven = rIdx % 2 === 0;
                const debitVal = Number(row.rawDebit ?? row.debit ?? 0);
                const creditVal = Number(row.rawCredit ?? row.credit ?? 0);
                const balanceVal = Number(row.rawBalance ?? row.balanceNum ?? 0);
                const rowType = row.voucherType || row.type || 'Entry';
                const rowDesc = row.description || row.particulars || '—';
                const balType = row.balanceType || (balanceVal >= 0 ? 'Dr' : 'Cr');

                let subNote = null;
                if (row.dueDate) {
                  if (row.isSettled) {
                    subNote = `Due: ${row.dueDate} • Settled`;
                  } else if (row.isOverdue && row.overdueDays > 0) {
                    subNote = `Due: ${row.dueDate} • Overdue ${row.overdueDays}d`;
                  } else {
                    subNote = `Due: ${row.dueDate}`;
                  }
                }

                return (
                  <View
                    key={rIdx}
                    style={[
                      styles.tableRow,
                      isEven ? styles.tableRowEven : styles.tableRowOdd,
                    ]}
                  >
                    <Text style={[styles.td, styles.colIdx, { color: '#64748b' }]}>{globalIdx}</Text>
                    <Text style={[styles.td, styles.colDate]}>{formatDateDisplay(row.date)}</Text>
                    <Text style={[styles.td, styles.colType, { color: '#475569' }]}>
                      {String(rowType).toUpperCase()}
                    </Text>
                    <Text style={[styles.td, styles.colNo, { fontWeight: 'bold' }]}>
                      {row.voucherNo || '—'}
                    </Text>
                    <View style={[styles.td, styles.colDesc]}>
                      <Text>{rowDesc}</Text>
                      {subNote ? (
                        <Text style={row.isOverdue && !row.isSettled ? styles.tdSubOverdue : styles.tdSub}>
                          {subNote}
                        </Text>
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.td,
                        styles.colDebit,
                        { color: debitVal > 0 ? '#0f172a' : '#94a3b8', fontWeight: debitVal > 0 ? 'bold' : 'normal' },
                      ]}
                    >
                      {debitVal > 0 ? formatAmountNumber(debitVal) : '-'}
                    </Text>
                    <Text
                      style={[
                        styles.td,
                        styles.colCredit,
                        { color: creditVal > 0 ? '#166534' : '#94a3b8', fontWeight: creditVal > 0 ? 'bold' : 'normal' },
                      ]}
                    >
                      {creditVal > 0 ? formatAmountNumber(creditVal) : '-'}
                    </Text>
                    <Text style={[styles.td, styles.colBal, { fontWeight: 'bold' }]}>
                      {`${formatAmountNumber(Math.abs(balanceVal))} `}
                      <Text style={{ color: balType === 'Cr' ? '#166534' : '#0f172a' }}>{balType}</Text>
                    </Text>
                  </View>
                );
              })}

              {/* Carried Forward Row on Intermediate Pages */}
              {!isLastPage && (
                <View style={styles.carryRow}>
                  <View style={styles.carryLabelCol}>
                    <Text style={styles.carryText}>{`Carried Forward to Page ${pageNumber + 1}`}</Text>
                  </View>
                  <Text style={[styles.td, styles.colDebit, { fontWeight: 'bold' }]}>
                    {formatAmountNumber(carryDebit)}
                  </Text>
                  <Text style={[styles.td, styles.colCredit, { color: '#166534', fontWeight: 'bold' }]}>
                    {formatAmountNumber(carryCredit)}
                  </Text>
                  <Text style={[styles.td, styles.colBal, { fontWeight: 'bold' }]}>
                    {`${formatAmountNumber(Math.abs(carryBalance))} ${carryBalanceType}`}
                  </Text>
                </View>
              )}

              {/* Reconciled Summary Rows on Last Page */}
              {isLastPage && (
                <>
                  <View style={styles.periodTotalRow}>
                    <View style={styles.gtLabelCol}>
                      <Text style={styles.gtLabelText}>Period Activity Total (Debits / Credits):</Text>
                    </View>
                    <Text style={[styles.td, styles.colDebit, { fontWeight: 'bold' }]}>
                      {formatAmountNumber(summary?.totalDebit || 0)}
                    </Text>
                    <Text style={[styles.td, styles.colCredit, { fontWeight: 'bold', color: '#166534' }]}>
                      {formatAmountNumber(summary?.totalCredit || 0)}
                    </Text>
                    <Text style={[styles.td, styles.colBal, { color: '#64748b' }]}>—</Text>
                  </View>
                  <View style={styles.closingTotalRow}>
                    <View style={styles.gtLabelCol}>
                      <Text style={styles.gtLabelText}>Closing Balance Carried Forward:</Text>
                    </View>
                    <Text style={[styles.td, styles.colDebit, { color: '#64748b' }]}>—</Text>
                    <Text style={[styles.td, styles.colCredit, { color: '#64748b' }]}>—</Text>
                    <Text style={[styles.td, styles.colBal, { fontWeight: 'bold', fontSize: 7.8 }]}>
                      {`${formatRupeeAmount(closingBalanceNum)} ${closingBalanceType}`}
                    </Text>
                  </View>
                </>
              )}
            </View>

            {/* Post-Table Details (Flows naturally right after the table — zero awkward middle gap) */}
            {!isLastPage ? (
              <Text style={styles.continuationNotice}>{`Continued on Page ${pageNumber + 1}...`}</Text>
            ) : (
              <View style={styles.postTableSection}>
                <View style={styles.wordsStrip}>
                  <Text style={styles.wordsLabel}>CLOSING BALANCE IN WORDS</Text>
                  <Text style={styles.wordsValue}>
                    {`${closingWords} (${closingBalanceType === 'Dr' ? 'Receivable / Debit Balance' : 'Credit Balance'})`}
                  </Text>
                </View>

                <View style={styles.notesSignRow}>
                  <View style={styles.notesBox}>
                    <Text style={styles.notesHeading}>VERIFICATION & SETTLEMENT TERMS</Text>
                    <Text style={styles.notesText}>
                      Please review this statement of account and notify us of any discrepancy within 7 business days from receipt; otherwise this statement shall be considered reconciled and confirmed.
                    </Text>
                    {agingSummary?.overdueAmount > 0 && (
                      <View style={styles.overdueNoticeBox}>
                        <Text style={styles.overdueNoticeTxt}>
                          <Text style={{ fontWeight: 'bold' }}>Payment Advisory: </Text>
                          {`Per agreed credit terms (${agingSummary.applicableCreditDays || 30} days), ${formatRupeeAmount(agingSummary.overdueAmount)} is currently past due. Kindly arrange remittance at your earliest convenience.`}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.signBox}>
                    <Text style={styles.signComp}>{`For ${companyName || 'Authorized Issuer'}`}</Text>
                    <View style={styles.signSpace} />
                    <View style={styles.signLine}>
                      <Text style={styles.signLabel}>Authorised Signatory</Text>
                    </View>
                  </View>
                </View>
              </View>
            )}

            {/* Minimal Pinned Page Footer */}
            <View style={styles.docFooter}>
              <Text>{`This is a computer-generated statement  |  Party Code: ${partyCode}  |  Generated: ${genDate}`}</Text>
              <Text>{`Page ${pageNumber} of ${totalPages}`}</Text>
            </View>
          </Page>
        );
      })}
    </Document>
  );
};

export default PartyLedgerPdfDocument;
