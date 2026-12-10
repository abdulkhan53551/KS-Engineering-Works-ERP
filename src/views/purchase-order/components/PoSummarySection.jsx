import React from 'react';
import { Row, Col, Form, Button, Badge } from 'react-bootstrap';
import Flatpickr from 'react-flatpickr';
import { Controller } from 'react-hook-form';
import { FaRegCalendarAlt, FaCoins, FaMoneyBillWave } from 'react-icons/fa';
import { selectOnFocusProps } from '../../../utilities/formHelpers';

const formatInr = (value) =>
    Number(value || 0).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

/**
 * Commercial Terms, Other Charges, Round Off, Amount in Words, and Order Value Breakdown.
 */
const PoSummarySection = ({
    control,
    register,
    setValue,
    datePickerOptions,
    autoRoundOffEnabled = true,
    roundOffManual = false,
    handleResetRoundOffToAuto,
    effectiveIsInterState = false,
    subTotal = 0,
    cgstTotal = 0,
    sgstTotal = 0,
    igstTotal = 0,
    otherAmount = 0,
    roundOff = 0,
    advancePercentage = 0,
    advanceAmount = 0,
    totalAmount = 0,
    amountInWords = ''
}) => {
    return (
        <div className="form-section-card">
            <div className="form-section-header">
                <div className="section-title-wrap">
                    <div className="section-icon-badge warning">
                        <FaCoins />
                    </div>
                    <div>
                        <h6 className="section-title">Commercial Terms & Accounting Summary</h6>
                        <p className="section-subtitle">Payment milestones, advance requirements, validity, and financial totals</p>
                    </div>
                </div>
            </div>

            <Row className="g-4">
                {/* Left Column: Commercial Milestones, Extra Charges, Validity & Notes */}
                <Col lg="6">
                    <Row className="g-3">
                        <Col lg="6" md="6">
                            <Form.Floating className="custom-form-floating custom-form-floating-sm form-group mb-0">
                                <Form.Control
                                    type="text"
                                    id="paymentTerms"
                                    placeholder="Payment Terms"
                                    {...register("paymentTerms")}
                                />
                                <Form.Label htmlFor="paymentTerms">Payment Terms (e.g. 30 Days Net)</Form.Label>
                            </Form.Floating>
                        </Col>

                        <Col lg="6" md="6">
                            <Form.Floating className="custom-form-floating custom-form-floating-sm form-group mb-0">
                                <Form.Control
                                    type="number"
                                    step="any"
                                    min="0"
                                    max="100"
                                    id="advancePercentage"
                                    placeholder="Advance %"
                                    className="font-monospace"
                                    {...selectOnFocusProps}
                                    {...register("advancePercentage")}
                                />
                                <Form.Label htmlFor="advancePercentage">Advance Required (%)</Form.Label>
                            </Form.Floating>
                        </Col>

                        <Col lg="12">
                            <Controller
                                name="validUntil"
                                control={control}
                                render={({ field, fieldState: { error } }) => (
                                    <Form.Floating className={`custom-form-floating custom-form-floating-sm floating-date-field form-group mb-0 ${field.value ? 'has-value' : ''}`}>
                                        <Flatpickr
                                            {...field}
                                            id="validUntil"
                                            value={field.value}
                                            onChange={(selectedDates) => field.onChange(selectedDates[0] || null)}
                                            options={datePickerOptions}
                                            className={`form-control flatpickrdate ${error ? "is-invalid" : ""}`}
                                            placeholder=" "
                                        />
                                        <Form.Label htmlFor="validUntil">
                                            Validity Window (Valid Until)
                                        </Form.Label>
                                        <FaRegCalendarAlt className="floating-date-icon" />
                                        <Form.Control.Feedback type="invalid">
                                            {error?.message}
                                        </Form.Control.Feedback>
                                    </Form.Floating>
                                )}
                            />
                        </Col>

                        <Col lg="6" md="6">
                            <Form.Floating className="custom-form-floating custom-form-floating-sm form-group mb-0">
                                <Form.Control
                                    type="number"
                                    step="any"
                                    min="0"
                                    id="other"
                                    placeholder="Other Charges"
                                    className="font-monospace"
                                    {...selectOnFocusProps}
                                    {...register("other")}
                                />
                                <Form.Label htmlFor="other">Other Charges (₹)</Form.Label>
                            </Form.Floating>
                        </Col>

                        <Col lg="6" md="6">
                            <Form.Floating className="custom-form-floating custom-form-floating-sm form-group mb-0">
                                <Form.Control
                                    type="number"
                                    step="0.01"
                                    id="roundOff"
                                    placeholder="Round Off"
                                    className="font-monospace"
                                    {...selectOnFocusProps}
                                    {...register("roundOff", {
                                        onChange: () => setValue("roundOffManual", true, { shouldDirty: true })
                                    })}
                                />
                                <Form.Label htmlFor="roundOff">Round Off Adjustment (₹)</Form.Label>
                            </Form.Floating>
                            <div className="d-flex justify-content-between align-items-center mt-1 px-1">
                                <small className="text-muted" style={{ fontSize: '0.72rem' }}>
                                    {roundOffManual
                                        ? 'Manual adjustment active'
                                        : autoRoundOffEnabled
                                        ? 'Auto-calculated to nearest ₹'
                                        : 'Auto round-off disabled'}
                                </small>
                                {roundOffManual && autoRoundOffEnabled && (
                                    <Button
                                        type="button"
                                        variant="link"
                                        size="sm"
                                        className="p-0 text-decoration-none"
                                        style={{ fontSize: '0.72rem' }}
                                        onClick={handleResetRoundOffToAuto}
                                    >
                                        Reset to Auto
                                    </Button>
                                )}
                            </div>
                        </Col>

                        <Col lg="12">
                            <Form.Floating className="custom-form-floating custom-form-floating-sm form-group mb-0">
                                <Form.Control
                                    as="textarea"
                                    id="notes"
                                    placeholder="Commercial Remarks"
                                    style={{ minHeight: '80px' }}
                                    {...register("notes")}
                                />
                                <Form.Label htmlFor="notes">Order Notes / Terms & Conditions</Form.Label>
                            </Form.Floating>
                        </Col>
                    </Row>

                    {/* Amount in Words Card */}
                    <div className="amount-in-words-box mt-3">
                        <div className="words-label d-flex align-items-center gap-1">
                            <FaMoneyBillWave size={12} className="text-primary" /> Amount in Words
                        </div>
                        <div className="words-text">{amountInWords}</div>
                    </div>
                </Col>

                {/* Right Column: Structured ERP Accounting Summary Card */}
                <Col lg="6">
                    <div className="invoice-summary-card">
                        <div className="summary-header">
                            <span>Order Value Breakdown</span>
                            <Badge
                                bg={effectiveIsInterState ? 'info-subtle' : 'primary-subtle'}
                                text={effectiveIsInterState ? 'info' : 'primary'}
                                className={`border ${effectiveIsInterState ? 'border-info-subtle' : 'border-primary-subtle'}`}
                            >
                                {effectiveIsInterState ? 'Inter-State (IGST)' : 'Intra-State (CGST + SGST)'}
                            </Badge>
                        </div>

                        <div className="summary-row">
                            <span className="label">Taxable Scope Sub Total</span>
                            <span className="value">₹ {formatInr(subTotal)}</span>
                        </div>

                        <div className="summary-row highlight">
                            <span className="label">Taxable Amount</span>
                            <span className="value">₹ {formatInr(subTotal)}</span>
                        </div>

                        {!effectiveIsInterState ? (
                            <>
                                <div className="summary-row">
                                    <span className="label">CGST (Central Tax)</span>
                                    <span className="value">+ ₹ {formatInr(cgstTotal)}</span>
                                </div>
                                <div className="summary-row">
                                    <span className="label">SGST (State Tax)</span>
                                    <span className="value">+ ₹ {formatInr(sgstTotal)}</span>
                                </div>
                            </>
                        ) : (
                            <div className="summary-row">
                                <span className="label">IGST (Integrated Tax)</span>
                                <span className="value">+ ₹ {formatInr(igstTotal)}</span>
                            </div>
                        )}

                        {otherAmount > 0 && (
                            <div className="summary-row">
                                <span className="label">Other Charges</span>
                                <span className="value">+ ₹ {formatInr(otherAmount)}</span>
                            </div>
                        )}

                        {Math.abs(roundOff) > 0 && (
                            <div className="summary-row">
                                <span className="label">Round Off</span>
                                <span className="value">
                                    {roundOff >= 0 ? '+ ' : '- '}₹ {formatInr(Math.abs(roundOff))}
                                </span>
                            </div>
                        )}

                        {advancePercentage > 0 && (
                            <div className="summary-row text-primary">
                                <span className="label">Advance Required ({advancePercentage}%)</span>
                                <span className="value font-monospace fw-bold">₹ {formatInr(advanceAmount)}</span>
                            </div>
                        )}

                        <div className="grand-total-banner">
                            <div className="total-title">Total Contract Value</div>
                            <div className="total-amount">₹ {formatInr(totalAmount)}</div>
                        </div>
                    </div>
                </Col>
            </Row>
        </div>
    );
};

export default PoSummarySection;
