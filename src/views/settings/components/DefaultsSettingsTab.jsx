import React from 'react';
import { Row, Col, Card, Form } from 'react-bootstrap';
import { FaFileAlt, FaFileInvoice, FaTruck, FaShieldAlt, FaClock, FaCoins, FaCheck } from 'react-icons/fa';
import { selectOnFocusProps } from '../../../utilities/formHelpers';

const DefaultsSettingsTab = ({ settings, onChange, errors = {} }) => {
    const defaults = settings?.defaults || {};
    const quotationDefaults = defaults?.quotation || {};
    const invoiceDefaults = defaults?.invoice || {};
    const challanDefaults = defaults?.challan || {};

    const renderFeedback = (path) =>
        errors[path] ? (
            <Form.Control.Feedback type="invalid" className="d-block">
                {errors[path]}
            </Form.Control.Feedback>
        ) : null;

    const handleQuotationChange = (field, value) => {
        onChange({
            ...settings,
            defaults: {
                ...defaults,
                quotation: {
                    ...quotationDefaults,
                    [field]: value
                }
            }
        });
    };

    const handleInvoiceChange = (field, value) => {
        onChange({
            ...settings,
            defaults: {
                ...defaults,
                invoice: {
                    ...invoiceDefaults,
                    [field]: value
                }
            }
        });
    };

    const handleChallanChange = (field, value) => {
        onChange({
            ...settings,
            defaults: {
                ...defaults,
                challan: {
                    ...challanDefaults,
                    [field]: value
                }
            }
        });
    };

    return (
        <div>
            {/* Header Description */}
            <div className="mb-4 pb-2 border-bottom">
                <h5 className="fw-bold mb-1 text-dark">Default Commercial Terms & Policies</h5>
                <p className="text-muted small mb-0">
                    Pre-set your business delivery timelines, warranty policies, standard payment terms, and legal clauses.
                    These values automatically populate when preparing fresh transactions.
                </p>
            </div>

            <Row className="g-4">
                {/* 1. Quotation Commercial Defaults */}
                <Col lg={12}>
                    <div className="doc-number-card">
                        <div className="card-header-bar">
                            <div className="d-flex align-items-center gap-3">
                                <div
                                    className="doc-icon-badge"
                                    style={{ backgroundColor: '#f0f9ff', color: '#0284c7' }}
                                >
                                    <FaFileAlt />
                                </div>
                                <div>
                                    <h6 className="fw-bold mb-0 text-dark" style={{ fontSize: '0.96rem' }}>
                                        Quotation Commercial Terms & Logistics
                                    </h6>
                                    <small className="text-muted" style={{ fontSize: '0.78rem' }}>
                                        Standard delivery timelines, freight policy, and engineering warranty
                                    </small>
                                </div>
                            </div>
                        </div>

                        <div className="card-content-body">
                            <Row className="g-3">
                                <Col md={6}>
                                    <div className="control-label">
                                        <span className="d-flex align-items-center gap-1.5">
                                            <FaClock className="text-muted" /> Default Payment Terms
                                        </span>
                                    </div>
                                    <Form.Control
                                        type="text"
                                        size="sm"
                                        className="custom-input w-100"
                                        placeholder="e.g. 30 Days from delivery"
                                        value={quotationDefaults.paymentTerms || ''}
                                        isInvalid={Boolean(errors['defaults.quotation.paymentTerms'])}
                                        onChange={(e) => handleQuotationChange('paymentTerms', e.target.value)}
                                    />
                                    {renderFeedback('defaults.quotation.paymentTerms')}
                                </Col>

                                <Col md={6}>
                                    <div className="control-label">
                                        <span className="d-flex align-items-center gap-1.5">
                                            <FaTruck className="text-muted" /> Default Delivery Period
                                        </span>
                                    </div>
                                    <Form.Control
                                        type="text"
                                        size="sm"
                                        className="custom-input w-100"
                                        placeholder="e.g. 4-6 Weeks from PO"
                                        value={quotationDefaults.deliveryPeriod || ''}
                                        isInvalid={Boolean(errors['defaults.quotation.deliveryPeriod'])}
                                        onChange={(e) => handleQuotationChange('deliveryPeriod', e.target.value)}
                                    />
                                    {renderFeedback('defaults.quotation.deliveryPeriod')}
                                </Col>

                                <Col md={6}>
                                    <div className="control-label">
                                        <span className="d-flex align-items-center gap-1.5">
                                            <FaTruck className="text-muted" /> Freight & Transport Basis
                                        </span>
                                    </div>
                                    <Form.Control
                                        type="text"
                                        size="sm"
                                        className="custom-input w-100"
                                        placeholder="e.g. Ex-Works Nashik / Extra at actuals"
                                        value={quotationDefaults.freightBasis || ''}
                                        isInvalid={Boolean(errors['defaults.quotation.freightBasis'])}
                                        onChange={(e) => handleQuotationChange('freightBasis', e.target.value)}
                                    />
                                    {renderFeedback('defaults.quotation.freightBasis')}
                                </Col>

                                <Col md={6}>
                                    <div className="control-label">
                                        <span className="d-flex align-items-center gap-1.5">
                                            <FaShieldAlt className="text-muted" /> Warranty Terms
                                        </span>
                                    </div>
                                    <Form.Control
                                        type="text"
                                        size="sm"
                                        className="custom-input w-100"
                                        placeholder="e.g. 12 Months against manufacturing defects"
                                        value={quotationDefaults.warrantyTerms || ''}
                                        isInvalid={Boolean(errors['defaults.quotation.warrantyTerms'])}
                                        onChange={(e) => handleQuotationChange('warrantyTerms', e.target.value)}
                                    />
                                    {renderFeedback('defaults.quotation.warrantyTerms')}
                                </Col>

                                <Col md={6}>
                                    <div className="control-label">General Terms & Conditions</div>
                                    <Form.Control
                                        as="textarea"
                                        rows={6}
                                        className="custom-input w-100 font-monospace"
                                        style={{ fontSize: '0.8rem', lineHeight: '1.5' }}
                                        placeholder="Standard commercial and dispute clauses..."
                                        value={quotationDefaults.termsAndConditions || ''}
                                        isInvalid={Boolean(errors['defaults.quotation.termsAndConditions'])}
                                        onChange={(e) => handleQuotationChange('termsAndConditions', e.target.value)}
                                    />
                                    {renderFeedback('defaults.quotation.termsAndConditions')}
                                </Col>

                                <Col md={6}>
                                    <div className="control-label">Special Technical Notes</div>
                                    <Form.Control
                                        as="textarea"
                                        rows={6}
                                        className="custom-input w-100 font-monospace"
                                        style={{ fontSize: '0.8rem', lineHeight: '1.5' }}
                                        placeholder="Precision machining / drawing adherence notes..."
                                        value={quotationDefaults.specialNotes || ''}
                                        isInvalid={Boolean(errors['defaults.quotation.specialNotes'])}
                                        onChange={(e) => handleQuotationChange('specialNotes', e.target.value)}
                                    />
                                    {renderFeedback('defaults.quotation.specialNotes')}
                                </Col>
                            </Row>
                        </div>
                    </div>
                </Col>

                {/* 2. Tax Invoice Defaults */}
                <Col lg={6} md={12}>
                    <div className="doc-number-card h-100 d-flex flex-column">
                        <div className="card-header-bar">
                            <div className="d-flex align-items-center gap-3">
                                <div
                                    className="doc-icon-badge"
                                    style={{ backgroundColor: '#eef2ff', color: '#4f46e5' }}
                                >
                                    <FaFileInvoice />
                                </div>
                                <div>
                                    <h6 className="fw-bold mb-0 text-dark" style={{ fontSize: '0.96rem' }}>
                                        Tax Invoice Policies
                                    </h6>
                                    <small className="text-muted" style={{ fontSize: '0.78rem' }}>
                                        Credit period, round-off, and legal footer notes
                                    </small>
                                </div>
                            </div>
                        </div>

                        <div className="card-content-body flex-grow-1">
                            <Row className="g-3">
                                <Col sm={6}>
                                    <div className="control-label">
                                        <span>Payment Due Days</span>
                                    </div>
                                    <Form.Control
                                        type="number"
                                        size="sm"
                                        min={0}
                                        max={3650}
                                        className="custom-input w-100"
                                        value={invoiceDefaults.dueDays !== undefined && invoiceDefaults.dueDays !== null ? invoiceDefaults.dueDays : 0}
                                        isInvalid={Boolean(errors['defaults.invoice.dueDays'])}
                                        {...selectOnFocusProps}
                                        onChange={(e) => handleInvoiceChange(
                                            'dueDays',
                                            e.target.value === '' ? '' : Number(e.target.value)
                                        )}
                                    />
                                    {renderFeedback('defaults.invoice.dueDays')}
                                    <small className="text-muted" style={{ fontSize: '0.72rem' }}>
                                        Auto-calculates Due Date = Invoice Date + Days (Default: 0)
                                    </small>
                                </Col>

                                <Col sm={6} className="d-flex flex-column justify-content-center pt-2">
                                    <div className="p-2.5 rounded-3 border" style={{ backgroundColor: '#f8fafc' }}>
                                        <Form.Check
                                            type="switch"
                                            id="autoRoundOffSwitch"
                                            label="Auto Round-Off Total"
                                            checked={invoiceDefaults.autoRoundOff !== false}
                                            onChange={(e) => handleInvoiceChange('autoRoundOff', e.target.checked)}
                                            className="fw-bold text-dark small mb-0"
                                        />
                                        <div className="text-muted" style={{ fontSize: '0.7rem' }}>
                                            Rounds net payable to nearest ₹1
                                        </div>
                                    </div>
                                </Col>

                                <Col sm={12}>
                                    <div className="control-label">Invoice Terms & Conditions</div>
                                    <Form.Control
                                        as="textarea"
                                        rows={4}
                                        className="custom-input w-100 font-monospace"
                                        style={{ fontSize: '0.8rem', lineHeight: '1.5' }}
                                        placeholder="Terms printed at the bottom of Tax Invoices..."
                                        value={invoiceDefaults.termsAndConditions || ''}
                                        isInvalid={Boolean(errors['defaults.invoice.termsAndConditions'])}
                                        onChange={(e) => handleInvoiceChange('termsAndConditions', e.target.value)}
                                    />
                                    {renderFeedback('defaults.invoice.termsAndConditions')}
                                </Col>
                            </Row>
                        </div>
                    </div>
                </Col>

                {/* 3. Delivery Challan Defaults */}
                <Col lg={6} md={12}>
                    <div className="doc-number-card h-100 d-flex flex-column">
                        <div className="card-header-bar">
                            <div className="d-flex align-items-center gap-3">
                                <div
                                    className="doc-icon-badge"
                                    style={{ backgroundColor: '#ecfdf5', color: '#059669' }}
                                >
                                    <FaTruck />
                                </div>
                                <div>
                                    <h6 className="fw-bold mb-0 text-dark" style={{ fontSize: '0.96rem' }}>
                                        Delivery Challan Policies
                                    </h6>
                                    <small className="text-muted" style={{ fontSize: '0.78rem' }}>
                                        Dispatch terms and goods receipt acknowledgment
                                    </small>
                                </div>
                            </div>
                        </div>

                        <div className="card-content-body flex-grow-1">
                            <div className="control-label">Default Remarks / Dispatch Instructions</div>
                            <Form.Control
                                as="textarea"
                                rows={6}
                                className="custom-input w-100 font-monospace"
                                style={{ fontSize: '0.8rem', lineHeight: '1.5' }}
                                placeholder="e.g. Materials dispatched in good condition. Receiver to inspect and sign proof of delivery."
                                value={challanDefaults.termsAndConditions || ''}
                                isInvalid={Boolean(errors['defaults.challan.termsAndConditions'])}
                                onChange={(e) => handleChallanChange('termsAndConditions', e.target.value)}
                            />
                            {renderFeedback('defaults.challan.termsAndConditions')}
                            <small className="text-muted mt-2 d-block" style={{ fontSize: '0.72rem' }}>
                                Pre-fills Remarks / Dispatch Instructions on new Delivery Challans and prints under "Special Notes &amp; Instructions" on the PDF.
                            </small>
                        </div>
                    </div>
                </Col>
            </Row>
        </div>
    );
};

export default DefaultsSettingsTab;
