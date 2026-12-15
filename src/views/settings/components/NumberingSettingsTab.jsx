import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { selectOnFocusProps } from '../../../utilities/formHelpers';
import {
    FaFileInvoice,
    FaFileAlt,
    FaTruck,
    FaFileSignature,
    FaReceipt,
    FaMoneyCheckAlt,
    FaInfoCircle,
    FaRedoAlt,
    FaExclamationCircle
} from 'react-icons/fa';

export const calculateTokens = (config = {}) => {
    const prefix = (config.prefix || '').trim();
    const sep = config.separator !== undefined && config.separator !== null ? config.separator : '-';
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;

    let yearToken = '';
    let yearLabel = 'No Year';
    if (config.yearFormat === 'YYYY') {
        yearToken = String(year);
        yearLabel = `Year (${year})`;
    } else if (config.yearFormat === 'YY-YY') {
        const fyStart = month >= 4 ? year : year - 1;
        const fyEnd = (fyStart + 1) % 100;
        yearToken = `${String(fyStart).slice(-2)}-${String(fyEnd).padStart(2, '0')}`;
        yearLabel = `FY (${yearToken})`;
    }

    const padLen = config.paddingDigits !== undefined && config.paddingDigits !== null ? Number(config.paddingDigits) : 4;
    const numPart = String(config.startNumber || 1).padStart(padLen, '0');

    // Build parts array for colored highlighting
    const parts = [];
    if (prefix) {
        parts.push({ type: 'prefix', text: prefix });
    }
    if (yearToken) {
        if (prefix && sep) parts.push({ type: 'sep', text: sep });
        parts.push({ type: 'year', text: yearToken });
    }
    if ((prefix || yearToken) && sep) {
        parts.push({ type: 'sep', text: sep });
    }
    parts.push({ type: 'num', text: numPart });

    const fullString = parts.map(p => p.text).join('');

    return {
        parts,
        fullString,
        yearLabel,
        paddingLabel: `${padLen} Digits`,
        sepLabel: sep === '/' ? 'Slash (/)' : sep === '-' ? 'Hyphen (-)' : sep === '.' ? 'Dot (.)' : 'None'
    };
};

const MODULES = [
    {
        key: 'invoice',
        title: 'Tax Invoice',
        subtitle: 'GST Invoices for clients',
        icon: FaFileInvoice,
        color: '#4f46e5',
        badgeBg: '#eef2ff',
        defaultPrefix: 'INV',
        defaultYearFormat: 'NONE'
    },
    {
        key: 'quotation',
        title: 'Quotation / Estimate',
        subtitle: 'Sales quotes & proposals',
        icon: FaFileAlt,
        color: '#0284c7',
        badgeBg: '#f0f9ff',
        defaultPrefix: 'QT',
        defaultYearFormat: 'YYYY'
    },
    {
        key: 'challan',
        title: 'Delivery Challan',
        subtitle: 'Dispatch & transport slips',
        icon: FaTruck,
        color: '#059669',
        badgeBg: '#ecfdf5',
        defaultPrefix: 'DC',
        defaultYearFormat: 'NONE'
    },
    {
        key: 'proforma',
        title: 'Proforma Invoice',
        subtitle: 'Advance commercial invoices',
        icon: FaFileSignature,
        color: '#d97706',
        badgeBg: '#fffbeb',
        defaultPrefix: 'PI',
        defaultYearFormat: 'YYYY'
    },
    {
        key: 'paymentReceipt',
        title: 'Payment Receipt',
        subtitle: 'Customer inward receipts',
        icon: FaReceipt,
        color: '#0d9488',
        badgeBg: '#f0fdfa',
        defaultPrefix: 'REC',
        defaultYearFormat: 'NONE'
    },
    {
        key: 'vendorPayment',
        title: 'Vendor Payment',
        subtitle: 'Supplier outward vouchers',
        icon: FaMoneyCheckAlt,
        color: '#e11d48',
        badgeBg: '#fff1f2',
        defaultPrefix: 'PAY',
        defaultYearFormat: 'NONE'
    }
];

const getModuleConfig = (numbering, mod) => {
    return numbering[mod.key] || {
        prefix: mod.defaultPrefix,
        separator: '-',
        yearFormat: mod.defaultYearFormat,
        paddingDigits: 4,
        startNumber: 1
    };
};

const NumberingSettingsTab = ({ settings, onChange, errors = {}, focusTarget = null }) => {
    const [selectedModuleKey, setSelectedModuleKey] = useState('invoice');
    const numbering = settings?.numbering || {};

    useEffect(() => {
        const path = focusTarget?.path;
        if (!path || !path.startsWith('numbering.')) return;
        const [, moduleKey] = path.split('.');
        if (moduleKey && MODULES.some((m) => m.key === moduleKey)) {
            setSelectedModuleKey(moduleKey);
        }
    }, [focusTarget]);

    const activeModule = MODULES.find(m => m.key === selectedModuleKey) || MODULES[0];
    const activeCfg = getModuleConfig(numbering, activeModule);
    const { parts, yearLabel, paddingLabel, sepLabel } = calculateTokens(activeCfg);
    const ActiveIcon = activeModule.icon;
    const prefixError = errors[`numbering.${activeModule.key}.prefix`];
    const startNumberError = errors[`numbering.${activeModule.key}.startNumber`];

    const handleFieldChange = (moduleKey, field, value) => {
        const currentModule = numbering[moduleKey] || {};
        onChange({
            ...settings,
            numbering: {
                ...numbering,
                [moduleKey]: {
                    ...currentModule,
                    [field]: value
                }
            }
        });
    };

    const handleResetModule = (mod) => {
        const defaultCfg = {
            prefix: mod.defaultPrefix,
            separator: '-',
            yearFormat: mod.defaultYearFormat,
            paddingDigits: 4,
            startNumber: 1
        };
        onChange({
            ...settings,
            numbering: {
                ...numbering,
                [mod.key]: defaultCfg
            }
        });
    };

    return (
        <div>
            {/* Section Title */}
            <div className="mb-3 pb-2 border-bottom">
                <h5 className="fw-bold mb-1 text-dark">Document Numbering Series</h5>
                <p className="text-muted small mb-0">
                    Select a document type from the list to customize its prefix, delimiter, date token, and sequence padding.
                </p>
            </div>

            {/* Master-Detail Split View */}
            <Row className="g-4 align-items-start">
                {/* LEFT PANEL: Document Type Selector */}
                <Col lg={4} md={5}>
                    <div className="module-selector-card">
                        <div className="selector-header">
                            Select Document ({MODULES.length})
                        </div>
                        <div className="module-list">
                            {MODULES.map((mod) => {
                                const cfg = getModuleConfig(numbering, mod);
                                const { fullString } = calculateTokens(cfg);
                                const IconComp = mod.icon;
                                const isActive = mod.key === activeModule.key;
                                const hasModuleError = Object.keys(errors).some((k) =>
                                    k.startsWith(`numbering.${mod.key}.`)
                                );

                                return (
                                    <button
                                        type="button"
                                        key={mod.key}
                                        className={`module-list-item ${isActive ? 'active' : ''}`}
                                        onClick={() => setSelectedModuleKey(mod.key)}
                                    >
                                        <div className="d-flex align-items-center gap-2.5 overflow-hidden">
                                            <div
                                                className="doc-icon-sm"
                                                style={{ backgroundColor: mod.badgeBg, color: mod.color }}
                                            >
                                                <IconComp />
                                            </div>
                                            <div className="text-truncate">
                                                <div className="module-title text-truncate d-flex align-items-center gap-1.5">
                                                    <span>{mod.title}</span>
                                                    {hasModuleError && (
                                                        <FaExclamationCircle
                                                            className="text-danger flex-shrink-0"
                                                            size={12}
                                                            title="Validation error in this document series"
                                                        />
                                                    )}
                                                </div>
                                                <div className="module-subtitle text-truncate">{mod.subtitle}</div>
                                            </div>
                                        </div>

                                        <span className="module-preview-pill">
                                            {fullString}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </Col>

                {/* RIGHT PANEL: Single Focused Studio Card */}
                <Col lg={8} md={7}>
                    <div className="doc-number-card">
                        {/* Header */}
                        <div className="card-header-bar">
                            <div className="d-flex align-items-center gap-3">
                                <div
                                    className="doc-icon-badge"
                                    style={{ backgroundColor: activeModule.badgeBg, color: activeModule.color }}
                                >
                                    <ActiveIcon />
                                </div>
                                <div>
                                    <h6 className="fw-bold mb-0 text-dark" style={{ fontSize: '0.98rem' }}>
                                        {activeModule.title}
                                    </h6>
                                    <small className="text-muted" style={{ fontSize: '0.78rem' }}>
                                        {activeModule.subtitle}
                                    </small>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1.5 px-2.5 py-1"
                                style={{ fontSize: '0.76rem' }}
                                title="Reset to default pattern"
                                onClick={() => handleResetModule(activeModule)}
                            >
                                <FaRedoAlt size={11} /> Reset Default
                            </button>
                        </div>

                        {/* Body */}
                        <div className="card-content-body">
                            {/* HERO LIVE PREVIEW DISPLAY */}
                            <div className="preview-hero-box">
                                <div className="preview-header-label">
                                    <span>Live Sequence Preview</span>
                                    <span className="live-indicator">
                                        <span className="live-dot"></span> LIVE
                                    </span>
                                </div>

                                <div className="preview-string">
                                    {parts.map((p, idx) => (
                                        <span key={idx} className={`token-${p.type}`}>
                                            {p.text}
                                        </span>
                                    ))}
                                </div>

                                <div className="preview-summary-tags">
                                    <span className="summary-chip">Prefix: {activeCfg.prefix || 'None'}</span>
                                    <span className="summary-chip">Sep: {sepLabel}</span>
                                    <span className="summary-chip">{yearLabel}</span>
                                    <span className="summary-chip">{paddingLabel}</span>
                                    <span className="summary-chip">Start: #{activeCfg.startNumber || 1}</span>
                                </div>
                            </div>

                            {/* CONTROLS */}
                            <div className="d-flex flex-column gap-3">
                                {/* ROW 1: Prefix & Starting Number */}
                                <Row className="g-3">
                                    <Col sm={7}>
                                        <div className="control-label">
                                            <span>Prefix String <span className="text-danger">*</span></span>
                                            <small className="text-muted fw-normal">e.g. KS/{activeModule.defaultPrefix}</small>
                                        </div>
                                        <Form.Control
                                            type="text"
                                            size="sm"
                                            className="custom-input w-100"
                                            placeholder={`e.g. ${activeModule.defaultPrefix}`}
                                            value={activeCfg.prefix || ''}
                                            isInvalid={Boolean(prefixError)}
                                            onChange={(e) => handleFieldChange(activeModule.key, 'prefix', e.target.value)}
                                        />
                                        {prefixError && (
                                            <Form.Control.Feedback type="invalid" className="d-block">
                                                {prefixError}
                                            </Form.Control.Feedback>
                                        )}
                                    </Col>

                                    <Col sm={5}>
                                        <div className="control-label">
                                            <span>Starting Sequence # <span className="text-danger">*</span></span>
                                            <small className="text-muted fw-normal">Start</small>
                                        </div>
                                        <Form.Control
                                            type="number"
                                            size="sm"
                                            min={1}
                                            max={999999}
                                            className="custom-input w-100"
                                            value={activeCfg.startNumber !== undefined && activeCfg.startNumber !== null ? activeCfg.startNumber : 1}
                                            isInvalid={Boolean(startNumberError)}
                                            {...selectOnFocusProps}
                                            onChange={(e) => handleFieldChange(
                                                activeModule.key,
                                                'startNumber',
                                                e.target.value === '' ? '' : Number(e.target.value)
                                            )}
                                        />
                                        {startNumberError && (
                                            <Form.Control.Feedback type="invalid" className="d-block">
                                                {startNumberError}
                                            </Form.Control.Feedback>
                                        )}
                                    </Col>
                                </Row>

                                {/* ROW 2: Separator Segmented Buttons */}
                                <div>
                                    <div className="control-label">Delimiter / Separator</div>
                                    <div className="pill-group">
                                        {[
                                            { val: '/', label: 'Slash ( / )' },
                                            { val: '-', label: 'Hyphen ( - )' },
                                            { val: '.', label: 'Dot ( . )' },
                                            { val: '', label: 'None' }
                                        ].map((sepOpt) => {
                                            const isAct = (activeCfg.separator !== undefined ? activeCfg.separator : '-') === sepOpt.val;
                                            return (
                                                <button
                                                    type="button"
                                                    key={sepOpt.val}
                                                    className={`pill-btn ${isAct ? 'active' : ''}`}
                                                    onClick={() => handleFieldChange(activeModule.key, 'separator', sepOpt.val)}
                                                >
                                                    {sepOpt.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* ROW 3: Year / Financial Year Tokens */}
                                <div>
                                    <div className="control-label">Year / Date Token</div>
                                    <div className="pill-group">
                                        {[
                                            { val: 'NONE', label: 'No Year' },
                                            { val: 'YYYY', label: 'Calendar Year (YYYY)' },
                                            { val: 'YY-YY', label: 'Financial Year (YY-YY)' }
                                        ].map((yrOpt) => {
                                            const isAct = (activeCfg.yearFormat || 'NONE') === yrOpt.val;
                                            return (
                                                <button
                                                    type="button"
                                                    key={yrOpt.val}
                                                    className={`pill-btn ${isAct ? 'active' : ''}`}
                                                    onClick={() => handleFieldChange(activeModule.key, 'yearFormat', yrOpt.val)}
                                                >
                                                    {yrOpt.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* ROW 4: Digit Padding (2 to 6 digits) */}
                                <div>
                                    <div className="control-label">
                                        <span>Sequence Digit Padding</span>
                                        <small className="text-muted fw-normal">Leading zeros</small>
                                    </div>
                                    <div className="pill-group">
                                        {[
                                            { val: 2, label: '2 Digits (01)' },
                                            { val: 3, label: '3 Digits (001)' },
                                            { val: 4, label: '4 Digits (0001)' },
                                            { val: 5, label: '5 Digits (00001)' },
                                            { val: 6, label: '6 Digits (000001)' }
                                        ].map((padOpt) => {
                                            const currentPad = activeCfg.paddingDigits !== undefined && activeCfg.paddingDigits !== null
                                                ? Number(activeCfg.paddingDigits)
                                                : 4;
                                            const isAct = currentPad === padOpt.val;
                                            return (
                                                <button
                                                    type="button"
                                                    key={padOpt.val}
                                                    className={`pill-btn ${isAct ? 'active' : ''}`}
                                                    onClick={() => handleFieldChange(activeModule.key, 'paddingDigits', padOpt.val)}
                                                >
                                                    {padOpt.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Bottom Info Banner */}
                    <div className="mt-3 p-3 rounded-3 d-flex align-items-center gap-3" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                        <FaInfoCircle className="text-primary fs-5 flex-shrink-0" />
                        <div className="small text-secondary">
                            <strong>Atomic Sequence Protection:</strong> Format changes apply only to newly created documents under the selected pattern. Historical records remain untouched.
                        </div>
                    </div>
                </Col>
            </Row>
        </div>
    );
};

export default NumberingSettingsTab;
