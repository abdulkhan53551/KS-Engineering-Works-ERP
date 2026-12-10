import React from 'react';
import { Form, Button, ButtonGroup, Table, Badge } from 'react-bootstrap';
import { FaBoxes, FaPlus, FaTrash, FaCopy } from 'react-icons/fa';
import ProductAutocompleteInput from '../../products/components/ProductAutocompleteInput';
import { selectOnFocusProps } from '../../../utilities/formHelpers';

/**
 * Customer PO Line Items Table with dynamic Intra-State (CGST + SGST)
 * vs Inter-State (IGST) columns and segmented toggle for unregistered customers.
 */
const PoItemsTable = ({
    fields = [],
    watchedItems = [],
    productUnits = [],
    errors = {},
    isEditMode = false,
    register,
    setValue,
    remove,
    handleQtyOrRateChange,
    handleDuplicateRow,
    handleAddItem,
    handleProductSelect,
    totalQty = 0,
    effectiveIsInterState = false,
    hasResolvedPartyTaxContext = false,
    onToggleInterState
}) => {
    return (
        <div className="form-section-card">
            <div className="form-section-header">
                <div className="section-title-wrap">
                    <div className="section-icon-badge info">
                        <FaBoxes />
                    </div>
                    <div>
                        <h6 className="section-title">Ordered Scope & Technical Deliverables</h6>
                        <p className="section-subtitle">Scope descriptions, engineering drawings, quantities and contracted rates</p>
                    </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                    {hasResolvedPartyTaxContext ? (
                        <Badge
                            bg={effectiveIsInterState ? 'info-subtle' : 'primary-subtle'}
                            text={effectiveIsInterState ? 'info' : 'primary'}
                            className={`border ${effectiveIsInterState ? 'border-info-subtle' : 'border-primary-subtle'} px-2 py-1`}
                        >
                            {effectiveIsInterState
                                ? 'Inter-State Supply (IGST) • Auto via GSTIN/State'
                                : 'Intra-State Supply (CGST + SGST) • Auto via GSTIN/State'}
                        </Badge>
                    ) : (
                        <div className="d-flex align-items-center gap-2 flex-wrap justify-content-end">
                            <span className="text-warning-emphasis fw-semibold" style={{ fontSize: '0.73rem' }}>
                                No GSTIN / State — Select Tax Type:
                            </span>
                            <ButtonGroup size="sm" aria-label="PO GST Tax Regime Toggle">
                                <Button
                                    type="button"
                                    variant={!effectiveIsInterState ? 'primary' : 'outline-secondary'}
                                    className="px-2 py-1 fw-semibold"
                                    style={{ fontSize: '0.74rem' }}
                                    onClick={() => onToggleInterState(false)}
                                >
                                    CGST + SGST (Intra-State)
                                </Button>
                                <Button
                                    type="button"
                                    variant={effectiveIsInterState ? 'info' : 'outline-secondary'}
                                    className={`px-2 py-1 fw-semibold ${effectiveIsInterState ? 'text-white' : ''}`}
                                    style={{ fontSize: '0.74rem' }}
                                    onClick={() => onToggleInterState(true)}
                                >
                                    IGST (Inter-State)
                                </Button>
                            </ButtonGroup>
                        </div>
                    )}
                </div>
            </div>

            <div className="invoice-items-wrapper">
                <div className="invoice-table-scroll-container">
                    <Table className="table-sortable align-middle mb-0" striped bordered hover>
                        <thead>
                            <tr className="invoice-table-header-row">
                                <th style={{ width: '42px', minWidth: '42px' }} className="py-2 text-center">#</th>
                                <th style={{ minWidth: '260px' }} className="py-2 text-start ps-3">
                                    Item Name / Scope Description <span className="text-danger">*</span>
                                </th>
                                <th style={{ width: '105px', minWidth: '95px' }} className="py-2 text-center">HSN/SAC</th>
                                <th style={{ width: '90px', minWidth: '80px' }} className="py-2 text-end pe-2">
                                    Qty <span className="text-danger">*</span>
                                </th>
                                {isEditMode && (
                                    <th style={{ width: '100px', minWidth: '90px' }} className="py-2 text-center">Billed Qty</th>
                                )}
                                <th style={{ width: '110px', minWidth: '95px' }} className="py-2 text-center">
                                    UQC <span className="text-danger">*</span>
                                </th>
                                <th style={{ width: '125px', minWidth: '115px' }} className="py-2 text-end pe-2">
                                    Rate (₹) <span className="text-danger">*</span>
                                </th>
                                <th style={{ width: '125px', minWidth: '115px' }} className="py-2 text-end pe-2">
                                    Sub Total (₹) <span className="th-badge-auto">Auto</span>
                                </th>
                                <th style={{ width: '90px', minWidth: '85px' }} className="py-2 text-center">
                                    GST %
                                </th>
                                {!effectiveIsInterState ? (
                                    <>
                                        <th style={{ width: '105px', minWidth: '95px' }} className="py-2 text-end pe-2">
                                            CGST (₹) <span className="th-badge-auto">Auto</span>
                                        </th>
                                        <th style={{ width: '105px', minWidth: '95px' }} className="py-2 text-end pe-2">
                                            SGST (₹) <span className="th-badge-auto">Auto</span>
                                        </th>
                                    </>
                                ) : (
                                    <th style={{ width: '115px', minWidth: '105px' }} className="py-2 text-end pe-2">
                                        IGST (₹) <span className="th-badge-auto">Auto</span>
                                    </th>
                                )}
                                <th style={{ width: '135px', minWidth: '125px' }} className="py-2 text-end pe-3">
                                    Total (₹) <span className="th-badge-calc">Total</span>
                                </th>
                                <th style={{ width: '65px', minWidth: '65px' }} className="py-2 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {fields.map((field, idx) => (
                                <tr key={field.id}>
                                    <td className="text-center text-muted small fw-medium">{idx + 1}</td>
                                    <td className="ps-2 pe-2">
                                        <ProductAutocompleteInput
                                            value={watchedItems?.[idx]?.itemName || ''}
                                            onChange={(e) => {
                                                setValue(`items.${idx}.itemName`, e.target.value, { shouldValidate: true, shouldDirty: true });
                                                setValue(`items.${idx}.productId`, null, { shouldDirty: true });
                                            }}
                                            onClear={() => {
                                                setValue(`items.${idx}.productId`, null, { shouldDirty: true });
                                                setValue(`items.${idx}.itemName`, '', { shouldValidate: true, shouldDirty: true });
                                            }}
                                            onSelectProduct={(product) => handleProductSelect(idx, product)}
                                            placeholder="Search catalog or type custom item..."
                                            isInvalid={!!errors.items?.[idx]?.itemName}
                                            errorMessage={errors.items?.[idx]?.itemName?.message}
                                        />
                                        <Form.Control
                                            type="text"
                                            size="sm"
                                            className="mt-1 small text-muted border-dashed"
                                            placeholder="Drawing no / Technical specification..."
                                            {...register(`items.${idx}.description`)}
                                        />
                                    </td>
                                    <td>
                                        <Form.Control
                                            type="text"
                                            size="sm"
                                            className="text-center font-monospace"
                                            placeholder="e.g. 7308"
                                            {...selectOnFocusProps}
                                            {...register(`items.${idx}.hsnSacCode`)}
                                        />
                                    </td>
                                    <td>
                                        <Form.Control
                                            type="number"
                                            step="any"
                                            min="0.01"
                                            size="sm"
                                            className="text-end font-monospace fw-bold"
                                            isInvalid={!!errors.items?.[idx]?.qty}
                                            {...selectOnFocusProps}
                                            {...register(`items.${idx}.qty`, {
                                                onChange: () => handleQtyOrRateChange(idx)
                                            })}
                                        />
                                    </td>
                                    {isEditMode && (
                                        <td className="text-center align-middle">
                                            <div>
                                                <span
                                                    className={`badge rounded-pill fw-semibold ${
                                                        Number(watchedItems?.[idx]?.invoicedQty) >= Number(watchedItems?.[idx]?.qty)
                                                            ? 'bg-success text-white'
                                                            : Number(watchedItems?.[idx]?.invoicedQty) > 0
                                                            ? 'bg-primary text-white'
                                                            : 'bg-light text-muted border'
                                                    }`}
                                                    style={{ fontSize: '0.74rem', padding: '3px 8px' }}
                                                    title={`Billed: ${Number(watchedItems?.[idx]?.invoicedQty || 0).toFixed(2)} / Ordered: ${Number(watchedItems?.[idx]?.qty || 0).toFixed(2)}`}
                                                >
                                                    {Number(watchedItems?.[idx]?.invoicedQty || 0).toFixed(2)}
                                                </span>
                                                {Number(watchedItems?.[idx]?.invoicedQty) > 0 && Number(watchedItems?.[idx]?.invoicedQty) < Number(watchedItems?.[idx]?.qty) && (
                                                    <div className="text-muted font-monospace" style={{ fontSize: '0.68rem', marginTop: '2px' }}>
                                                        Bal: {(Number(watchedItems?.[idx]?.qty || 0) - Number(watchedItems?.[idx]?.invoicedQty || 0)).toFixed(2)}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                    )}
                                    <td>
                                        <Form.Select size="sm" className="text-center" {...register(`items.${idx}.unit`)}>
                                            {productUnits && productUnits.length > 0 ? (
                                                productUnits.map(u => (
                                                    <option key={u.id || u.uqc} value={u.uqc}>
                                                        {u.uqc} {u.description ? `(${u.description})` : ''}
                                                    </option>
                                                ))
                                            ) : (
                                                <option value="Nos">Nos</option>
                                            )}
                                        </Form.Select>
                                    </td>
                                    <td>
                                        <Form.Control
                                            type="number"
                                            step="any"
                                            min="0"
                                            size="sm"
                                            className="text-end font-monospace"
                                            placeholder="0.00"
                                            {...selectOnFocusProps}
                                            {...register(`items.${idx}.rate`, {
                                                onChange: () => handleQtyOrRateChange(idx)
                                            })}
                                        />
                                    </td>
                                    <td>
                                        <Form.Control
                                            type="number"
                                            size="sm"
                                            readOnly
                                            className="text-end font-monospace bg-light"
                                            value={watchedItems?.[idx]?.taxableAmount ?? 0}
                                        />
                                    </td>
                                    <td>
                                        <Form.Select
                                            size="sm"
                                            className="text-center font-monospace"
                                            {...register(`items.${idx}.gstRate`, {
                                                onChange: () => handleQtyOrRateChange(idx)
                                            })}
                                        >
                                            <option value="0">0%</option>
                                            <option value="5">5%</option>
                                            <option value="12">12%</option>
                                            <option value="18">18%</option>
                                            <option value="28">28%</option>
                                        </Form.Select>
                                    </td>
                                    {!effectiveIsInterState ? (
                                        <>
                                            <td>
                                                <Form.Control
                                                    type="number"
                                                    size="sm"
                                                    readOnly
                                                    className="text-end font-monospace bg-light"
                                                    value={Number(watchedItems?.[idx]?.cgst ?? 0).toFixed(2)}
                                                />
                                            </td>
                                            <td>
                                                <Form.Control
                                                    type="number"
                                                    size="sm"
                                                    readOnly
                                                    className="text-end font-monospace bg-light"
                                                    value={Number(watchedItems?.[idx]?.sgst ?? 0).toFixed(2)}
                                                />
                                            </td>
                                        </>
                                    ) : (
                                        <td>
                                            <Form.Control
                                                type="number"
                                                size="sm"
                                                readOnly
                                                className="text-end font-monospace bg-light"
                                                value={Number(watchedItems?.[idx]?.igst ?? 0).toFixed(2)}
                                            />
                                        </td>
                                    )}
                                    <td>
                                        <Form.Control
                                            type="number"
                                            size="sm"
                                            readOnly
                                            className="text-end font-monospace fw-bold bg-light"
                                            value={watchedItems?.[idx]?.total ?? 0}
                                        />
                                    </td>
                                    <td className="text-center">
                                        <div className="d-flex align-items-center justify-content-center gap-1">
                                            <Button
                                                variant="link"
                                                size="sm"
                                                className="p-1 text-muted"
                                                title="Duplicate row"
                                                onClick={() => handleDuplicateRow(idx)}
                                            >
                                                <FaCopy size={12} />
                                            </Button>
                                            {fields.length > 1 && (
                                                <Button
                                                    variant="link"
                                                    size="sm"
                                                    className="p-1 text-danger"
                                                    title="Delete row"
                                                    onClick={() => remove(idx)}
                                                >
                                                    <FaTrash size={12} />
                                                </Button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                </div>

                {/* Table Footer Action & Summary Toolbar matching InvoiceItemsTable */}
                <div className="invoice-table-footer-toolbar">
                    <div className="d-flex align-items-center gap-2">
                        <button
                            type="button"
                            className="btn-add-line-row"
                            onClick={handleAddItem}
                            title="Add line item to this purchase order"
                        >
                            <span className="btn-icon-wrap">
                                <FaPlus size={10} />
                            </span>
                            <span className="btn-text">Add Line Item</span>
                        </button>
                    </div>

                    <div className="table-footer-stats">
                        <div className="stat-pill" title="Total number of line items">
                            <span className="stat-label">Items:</span>
                            <span className="stat-value">{fields.length}</span>
                        </div>
                        <div className="stat-pill highlight" title="Sum of all ordered quantities">
                            <span className="stat-label">Total Qty:</span>
                            <span className="stat-value font-monospace">
                                {Number(totalQty).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PoItemsTable;
