import { Row, Col, Form, Card, Button } from 'react-bootstrap';
import { useParams, useNavigate } from 'react-router-dom';
import Flatpickr from "react-flatpickr";
import { Controller, useForm, useWatch } from 'react-hook-form';
import { joiResolver } from '@hookform/resolvers/joi';
import { usePurchaseOrderById } from '../hooks/useApi';
import useHandleSubmit from '../hooks/useHandleSubmit';
import useFormInit from '../hooks/useFormInit';
import usePoPartySync from '../hooks/usePoPartySync';
import usePoTaxRegime from '../hooks/usePoTaxRegime';
import usePoItems from '../hooks/usePoItems';
import PoItemsTable from '../components/PoItemsTable';
import PoSummarySection from '../components/PoSummarySection';
import { createPurchaseOrderValidationSchema, updatePurchaseOrderValidationSchema } from '../../../validation/purchaseOrder.validation';
import SubmitButton from '../../../components/SubmitButton';
import { selectOnFocusProps } from '../../../utilities/formHelpers';
import {
   FaRegCalendarAlt,
   FaBuilding,
   FaArrowLeft,
   FaCopy,
   FaMapMarkerAlt,
   FaPaperclip,
   FaFileContract,
   FaTruck
} from 'react-icons/fa';
import AttachmentManager from '../../../components/attachments/AttachmentManager';
import PartyAutocompleteInput from '../../invoice/components/PartyAutocompleteInput';

// Import unified invoice styling system
import '../../invoice/pages/invoice.scss';
import '../../invoice/pages/invoice-list-modern.scss';

const PO_DOC_TYPES = [
   { value: 'SIGNED_PO', label: 'Customer Signed Purchase Order / Work Order' },
   { value: 'ORDER_SPEC', label: 'Technical Spec / Approved Fabrication Drawing' },
   { value: 'AMENDMENT_COPY', label: 'PO Amendment / Scope Revision Letter' },
   { value: 'OTHER', label: 'General / Supporting Document' }
];

const PO_STATUS_OPTIONS = [
   { value: 'OPEN', label: 'Open / In Progress' },
   { value: 'PARTIALLY_INVOICED', label: 'Partially Invoiced' },
   { value: 'COMPLETED', label: 'Completed / Short-Closed' },
   { value: 'CANCELLED', label: 'Cancelled' }
];

const DATE_PICKER_OPTIONS = {
   dateFormat: "d/m/Y",
   defaultDate: ["today"],
};

// Static default form state defined at module level to guarantee stable object reference across renders
const defaultFormValue = {
   poNo: '',
   poDate: new Date(),
   customerName: '',
   customerGstin: '',
   partyId: null,
   partyBranchId: null,
   billingAddress: '',
   deliveryAddress: '',
   deliveryDueDate: null,
   validUntil: null,
   paymentTerms: '30 Days after Delivery',
   advancePercentage: 0,
   cgst: 0,
   sgst: 0,
   igst: 0,
   other: 0,
   roundOff: 0,
   roundOffManual: false,
   isInterState: false,
   status: 'OPEN',
   notes: '',
   items: [
      { itemName: '', description: '', hsnSacCode: '', qty: 1, invoicedQty: 0, unit: 'Nos', rate: 0, gstRate: 18, taxableAmount: 0, cgst: 0, sgst: 0, igst: 0, total: 0 }
   ]
};

const PurchaseOrderForm = ({ mode }) => {
   const { id: poId } = useParams();
   const navigate = useNavigate();
   const isEditMode = Boolean(mode === 'edit');

   const {
      register, handleSubmit, setValue, getValues, reset, setError, setFocus, control, formState: { errors }
   } = useForm({
      resolver: joiResolver(isEditMode ? updatePurchaseOrderValidationSchema : createPurchaseOrderValidationSchema),
      mode: "onBlur",
      reValidateMode: "onChange",
      defaultValues: {
         ...defaultFormValue
      }
   });

   const watchedStatus = useWatch({ control, name: "status" });
   const watchedPartyId = useWatch({ control, name: "partyId" });
   const watchedCustomerName = useWatch({ control, name: "customerName" });
   const isPartyLinked = Boolean(watchedPartyId);

   // 1. API Queries & Initial Form Hydration
   const { data: purchaseOrder = {} } = usePurchaseOrderById(poId);
   const { onSubmit, onError, createPurchaseOrderIsPending, updatePurchaseOrderIsPending } = useHandleSubmit({
      poId,
      isEditMode,
      setError,
      setFocus
   });
   useFormInit({ purchaseOrder, isEditMode, reset });

   // 2. Business Logic Hook: Party Selection & Symmetrical Multi-Branch Address Sync
   const {
      selectedParty,
      partyBranches,
      selectedBillingBranchId,
      selectedDeliveryBranchId,
      selectedBranchId,
      isLoadingBranches,
      handleSelectBillingBranch,
      handleSelectDeliveryBranch,
      handlePartySelect,
      handleClearParty,
      handleDetachParty
   } = usePoPartySync({
      setValue,
      getValues,
      initialPartyId: purchaseOrder.partyId,
      initialPartyBranchId: purchaseOrder.partyBranchId,
      isEditMode
   });

   // 3. Business Logic Hook: Inter-State (IGST) vs Intra-State (CGST+SGST) Resolution
   const {
      autoRoundOffEnabled,
      hasResolvedPartyTaxContext,
      effectiveIsInterState,
      setManualInterState
   } = usePoTaxRegime({
      control,
      setValue,
      isEditMode,
      purchaseOrder,
      partyBranches,
      selectedBillingBranchId,
      selectedDeliveryBranchId,
      selectedBranchId,
      selectedParty
   });

   // 4. Business Logic Hook: Line Items, Calculations & Product Autocomplete
   const {
      fields,
      productUnits,
      watchedItems,
      totalQty,
      subTotal,
      cgstTotal,
      sgstTotal,
      igstTotal,
      otherAmount,
      roundOff,
      roundOffManual,
      totalAmount,
      advancePercentage,
      advanceAmount,
      amountInWords,
      handleQtyOrRateChange,
      handleDuplicateRow,
      handleAddItem,
      handleProductSelect,
      handleResetRoundOffToAuto,
      remove
   } = usePoItems({
      control,
      setValue,
      getValues,
      isInterState: effectiveIsInterState,
      autoRoundOffEnabled
   });

   const handleBack = () => {
      if (window.history.length > 1) {
         navigate(-1);
      } else {
         navigate('/purchase/purchase-order');
      }
   };

   const handleCopyBillingToDelivery = () => {
      const billing = getValues('billingAddress');
      if (billing) {
         setValue('deliveryAddress', billing, { shouldValidate: true, shouldDirty: true });
      }
   };

   return (
      <div className="invoice-form-wrapper pb-5">
         <Form noValidate onSubmit={handleSubmit(onSubmit, onError)}>
            <Row>
               <Col xl="12" lg="12">
                  <Card className="invoice-form-card shadow-sm border-0 mb-4">
                     {/* Form Header matching InvoiceForm.jsx */}
                     <Card.Header className="d-flex justify-content-between align-items-center bg-white border-bottom py-3 px-4 flex-wrap gap-2">
                        <div className="header-title d-flex align-items-center gap-2">
                           <Button
                              variant="outline-secondary"
                              size="sm"
                              className="btn-sm rounded-circle p-0 d-flex align-items-center justify-content-center me-2"
                              style={{ width: '32px', height: '32px' }}
                              onClick={handleBack}
                              title="Go back"
                           >
                              <FaArrowLeft size={12} />
                           </Button>
                           <div>
                              <div className="d-flex align-items-center gap-2">
                                 <h4 className="card-title mb-0 fw-bold text-dark">
                                    {isEditMode ? `Customer PO: ${purchaseOrder.poNo || ''}` : 'New Customer Purchase Order'}
                                 </h4>
                                 <span className="readonly-pill-tag primary" style={{ fontSize: '0.68rem' }}>
                                    {isEditMode ? 'EDIT MODE' : 'CREATE (RECEIVABLE)'}
                                 </span>
                                 {purchaseOrder.invoices && purchaseOrder.invoices.length > 0 && (
                                    <span className="badge rounded-pill fw-semibold" style={{ backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', fontSize: '0.70rem', padding: '3px 8px' }}>
                                       ✓ Billed in {purchaseOrder.invoices.length} Invoice(s)
                                    </span>
                                 )}
                              </div>
                              <p className="text-muted small mb-0 mt-0.5" style={{ fontSize: '0.78rem' }}>
                                 Client inward work order, fabrication scope & commercial terms
                              </p>
                           </div>
                        </div>

                        <div className="d-flex align-items-center gap-2">
                           <Button
                              variant="light"
                              size="sm"
                              onClick={handleBack}
                              className="px-3"
                              style={{ fontSize: '0.82rem' }}
                           >
                              Cancel
                           </Button>
                           <SubmitButton
                              isLoading={createPurchaseOrderIsPending || updatePurchaseOrderIsPending}
                              isEditMode={isEditMode}
                           />
                        </div>
                     </Card.Header>

                     <Card.Body className="p-4" style={{ backgroundColor: '#fafbfc' }}>
                        {/* SECTION 1: PO METADATA & STATUS */}
                        <div className="form-section-card">
                           <div className="form-section-header">
                              <div className="section-title-wrap">
                                 <div className="section-icon-badge primary">
                                    <FaFileContract />
                                 </div>
                                 <div>
                                    <h6 className="section-title">PO Particulars & Commercial Status</h6>
                                    <p className="section-subtitle">Customer order number, issue date, and completion timeline</p>
                                 </div>
                              </div>
                              <div>
                                 <span className={`badge rounded-pill fw-semibold ${watchedStatus === 'COMPLETED' ? 'bg-success' : watchedStatus === 'PARTIALLY_INVOICED' ? 'bg-info' : 'bg-primary'}`} style={{ fontSize: '0.72rem', padding: '4px 10px' }}>
                                    Status: <strong className="text-uppercase">{watchedStatus || 'OPEN'}</strong>
                                 </span>
                              </div>
                           </div>

                           <Row className="g-3">
                              {/* Customer PO Number */}
                              <Col lg="3" md="6">
                                 <Form.Floating className="custom-form-floating custom-form-floating-sm form-group mb-0">
                                    <Form.Control
                                       type="text"
                                       id="poNo"
                                       placeholder="Customer PO No"
                                       isInvalid={!!errors.poNo}
                                       className="font-monospace fw-bold"
                                       {...register("poNo")}
                                    />
                                    <Form.Label htmlFor="poNo">
                                       Customer PO No <span className="text-danger">*</span>
                                    </Form.Label>
                                    <Form.Control.Feedback type="invalid">
                                       {errors.poNo?.message}
                                    </Form.Control.Feedback>
                                 </Form.Floating>
                              </Col>

                              {/* PO Issue Date (Standard Floating Date Field) */}
                              <Col lg="3" md="6">
                                 <Controller
                                    name="poDate"
                                    control={control}
                                    defaultValue={new Date()}
                                    render={({ field, fieldState: { error } }) => (
                                       <Form.Floating className={`custom-form-floating custom-form-floating-sm floating-date-field form-group mb-0 ${field.value ? 'has-value' : ''}`}>
                                          <Flatpickr
                                             {...field}
                                             id="poDate"
                                             value={field.value}
                                             onChange={(selectedDates) => field.onChange(selectedDates[0] || null)}
                                             options={DATE_PICKER_OPTIONS}
                                             className={`form-control flatpickrdate ${error ? "is-invalid" : ""}`}
                                             placeholder=" "
                                          />
                                          <Form.Label htmlFor="poDate">
                                             PO Issue Date <span className="text-danger">*</span>
                                          </Form.Label>
                                          <FaRegCalendarAlt className="floating-date-icon" />
                                          <Form.Control.Feedback type="invalid">
                                             {error?.message}
                                          </Form.Control.Feedback>
                                       </Form.Floating>
                                    )}
                                 />
                              </Col>

                              {/* Delivery Due Date (Standard Floating Date Field) */}
                              <Col lg="3" md="6">
                                 <Controller
                                    name="deliveryDueDate"
                                    control={control}
                                    render={({ field, fieldState: { error } }) => (
                                       <Form.Floating className={`custom-form-floating custom-form-floating-sm floating-date-field form-group mb-0 ${field.value ? 'has-value' : ''}`}>
                                          <Flatpickr
                                             {...field}
                                             id="deliveryDueDate"
                                             value={field.value}
                                             onChange={(selectedDates) => field.onChange(selectedDates[0] || null)}
                                             options={DATE_PICKER_OPTIONS}
                                             className={`form-control flatpickrdate ${error ? "is-invalid" : ""}`}
                                             placeholder=" "
                                          />
                                          <Form.Label htmlFor="deliveryDueDate">
                                             Delivery Due Date
                                          </Form.Label>
                                          <FaRegCalendarAlt className="floating-date-icon" />
                                          <Form.Control.Feedback type="invalid">
                                             {error?.message}
                                          </Form.Control.Feedback>
                                       </Form.Floating>
                                    )}
                                 />
                              </Col>

                              {/* Order Status */}
                              <Col lg="3" md="6">
                                 <Form.Floating className="custom-form-floating custom-form-floating-sm form-group mb-0">
                                    <Form.Select id="status" {...register("status")}>
                                       {PO_STATUS_OPTIONS.map(opt => (
                                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                                       ))}
                                    </Form.Select>
                                    <Form.Label htmlFor="status">Fulfillment Status</Form.Label>
                                 </Form.Floating>
                              </Col>
                           </Row>
                        </div>

                        {/* SECTION 2: CUSTOMER (CONSIGNEE) & SITE DETAILS */}
                        <div className="form-section-card">
                           <div className="form-section-header">
                              <div className="section-title-wrap">
                                 <div className="section-icon-badge success">
                                    <FaBuilding />
                                 </div>
                                 <div>
                                    <h6 className="section-title">Customer / Client Information</h6>
                                    <p className="section-subtitle">Purchasing organization, billing address, and site delivery branch</p>
                                 </div>
                              </div>
                              {partyBranches && partyBranches.length > 0 && (
                                 <span className="badge rounded-pill fw-semibold" style={{ backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', fontSize: '0.72rem', padding: '3px 8px' }}>
                                    {partyBranches.length} {partyBranches.length === 1 ? 'Location Registered' : 'Locations Registered'}
                                 </span>
                              )}
                           </div>

                           <Row className="g-3">
                              {/* Customer Autocomplete & Optional GSTIN */}
                              <Col lg="8" md="7">
                                 <PartyAutocompleteInput
                                    value={watchedCustomerName || ''}
                                    onChange={(e) => {
                                       const val = (e && e.target) ? e.target.value : (typeof e === 'string' ? e : '');
                                       setValue('customerName', val, { shouldValidate: true, shouldDirty: true });
                                    }}
                                    onSelectParty={handlePartySelect}
                                    onClearParty={handleClearParty}
                                    onDetachParty={handleDetachParty}
                                    isInvalid={!!errors.customerName}
                                    errorMessage={errors.customerName?.message}
                                    placeholder="Search customer party by legal name, trade name or code..."
                                    label="Customer / Client Legal Name"
                                    required
                                 />
                              </Col>
                              <Col lg="4" md="5">
                                 <Form.Floating className="custom-form-floating custom-form-floating-sm form-group mb-0">
                                    <Form.Control
                                       type="text"
                                       id="customerGstin"
                                       placeholder={isPartyLinked ? "Auto-linked from Party Master" : "Customer GSTIN (Optional)"}
                                       maxLength={15}
                                       readOnly={isPartyLinked}
                                       tabIndex={isPartyLinked ? -1 : 0}
                                       title={isPartyLinked ? "GSTIN is locked to the selected Party Master. Clear or edit Customer Name to enter manually." : "Enter 15-character Customer GSTIN (Optional)"}
                                       className={`text-uppercase font-monospace ${isPartyLinked ? 'form-control-readonly-modern bg-light' : ''}`}
                                       isInvalid={!!errors.customerGstin}
                                       {...(!isPartyLinked ? selectOnFocusProps : {})}
                                       {...register("customerGstin", {
                                          onChange: (e) => {
                                             if (isPartyLinked) return;
                                             const upper = (e.target.value || '').toUpperCase();
                                             setValue('customerGstin', upper, { shouldDirty: true });
                                          }
                                       })}
                                    />
                                    <Form.Label htmlFor="customerGstin">
                                       {isPartyLinked ? 'Customer GSTIN (Party Linked)' : 'Customer GSTIN (Optional)'}
                                    </Form.Label>
                                    <Form.Control.Feedback type="invalid">
                                       {errors.customerGstin?.message}
                                    </Form.Control.Feedback>
                                 </Form.Floating>
                              </Col>

                              {/* Customer Billing Address & Symmetrical Facility Selector */}
                              <Col lg="6" md="12">
                                 <div className="address-section-header flex-wrap gap-2 mb-2">
                                    <div className="d-flex align-items-center gap-2">
                                       <FaBuilding className="text-primary" />
                                       <h6 className="fw-bold text-dark mb-0" style={{ fontSize: '0.88rem' }}>Customer Billing Address</h6>
                                    </div>
                                    <span className="badge bg-soft-primary text-primary border border-primary-subtle rounded-pill px-2 py-0.5" style={{ fontSize: '0.70rem' }}>
                                       Invoicing Branch
                                    </span>
                                 </div>

                                 <div className="facility-select-card active-billing mb-2">
                                    <div className="d-flex align-items-center gap-2 text-truncate">
                                       <FaBuilding className="text-primary flex-shrink-0" size={13} />
                                       <span className="small text-secondary fw-semibold text-nowrap" style={{ fontSize: '0.78rem' }}>Billing Facility:</span>
                                    </div>
                                    {partyBranches && partyBranches.length > 1 ? (
                                       <Form.Select
                                          size="sm"
                                          value={selectedBillingBranchId || ''}
                                          onChange={(e) => handleSelectBillingBranch(Number(e.target.value))}
                                          disabled={isLoadingBranches}
                                          className="facility-select"
                                       >
                                          {partyBranches.map((branch) => (
                                             <option key={branch.id} value={branch.id}>
                                                {branch.branchName || branch.branchCode || 'Branch'} {branch.cityName ? `• ${branch.cityName}` : ''} {branch.isDefault ? '★ (Default)' : ''}
                                             </option>
                                          ))}
                                       </Form.Select>
                                    ) : partyBranches && partyBranches.length === 1 ? (
                                       <span className="fw-semibold text-dark small text-truncate d-flex align-items-center gap-1" style={{ fontSize: '0.8rem' }}>
                                          {partyBranches[0]?.branchName || 'Head Office'}
                                          {partyBranches[0]?.cityName && ` (${partyBranches[0]?.cityName})`}
                                          {partyBranches[0]?.isDefault && <span className="badge bg-soft-primary text-primary rounded-pill px-1.5 py-0.5 ms-1" style={{ fontSize: '0.68rem' }}>Default ★</span>}
                                       </span>
                                    ) : (
                                       <span className="text-muted small fst-italic" style={{ fontSize: '0.78rem' }}>
                                          {watchedCustomerName ? 'Direct Customer Billing' : 'Select Customer'}
                                       </span>
                                    )}
                                 </div>

                                 <Form.Floating className="custom-form-floating custom-form-floating-sm form-group mb-0">
                                    <Form.Control
                                       as="textarea"
                                       id="billingAddress"
                                       placeholder="Billing Address"
                                       style={{ minHeight: '85px' }}
                                       isInvalid={!!errors.billingAddress}
                                       {...register("billingAddress")}
                                    />
                                    <Form.Label htmlFor="billingAddress" className="d-flex align-items-center gap-1.5">
                                       <FaBuilding size={10} className="text-secondary" />
                                       <span>Customer Billing Address (for Invoicing)</span>
                                    </Form.Label>
                                    <Form.Control.Feedback type="invalid">{errors.billingAddress?.message}</Form.Control.Feedback>
                                 </Form.Floating>
                              </Col>

                              {/* Site Delivery Address & Symmetrical Facility Selector */}
                              <Col lg="6" md="12">
                                 <div className="address-section-header flex-wrap gap-2 mb-2 d-flex align-items-center justify-content-between">
                                    <div className="d-flex align-items-center gap-2">
                                       <FaMapMarkerAlt className="text-success" />
                                       <h6 className="fw-bold text-dark mb-0" style={{ fontSize: '0.88rem' }}>Delivery Site / Consignee Address</h6>
                                    </div>
                                    <Button
                                       variant="link"
                                       size="sm"
                                       className="p-0 text-decoration-none small text-primary fw-semibold d-flex align-items-center gap-1"
                                       style={{ fontSize: '0.73rem' }}
                                       onClick={handleCopyBillingToDelivery}
                                       title="Copy billing address to delivery address"
                                    >
                                       <FaCopy size={11} />
                                       <span>Same as Billing</span>
                                    </Button>
                                 </div>

                                 <div className="facility-select-card active-shipping mb-2">
                                    <div className="d-flex align-items-center gap-2 text-truncate">
                                       <FaTruck className="text-success flex-shrink-0" size={13} />
                                       <span className="small text-secondary fw-semibold text-nowrap" style={{ fontSize: '0.78rem' }}>Delivery Site Branch:</span>
                                    </div>
                                    {partyBranches && partyBranches.length > 1 ? (
                                       <Form.Select
                                          size="sm"
                                          value={selectedDeliveryBranchId || selectedBranchId || ''}
                                          onChange={(e) => handleSelectDeliveryBranch(Number(e.target.value))}
                                          disabled={isLoadingBranches}
                                          className="facility-select border-success-subtle fw-semibold"
                                       >
                                          {partyBranches.map((branch) => (
                                             <option key={branch.id} value={branch.id}>
                                                {branch.branchName || branch.branchCode || 'Branch'} {branch.cityName ? `• ${branch.cityName}` : ''} {branch.isDefault ? '★ (Default)' : ''}
                                             </option>
                                          ))}
                                       </Form.Select>
                                    ) : partyBranches && partyBranches.length === 1 ? (
                                       <span className="fw-semibold text-dark small text-truncate d-flex align-items-center gap-1" style={{ fontSize: '0.8rem' }}>
                                          {partyBranches[0]?.branchName || 'Primary Facility'}
                                          {partyBranches[0]?.cityName && ` (${partyBranches[0]?.cityName})`}
                                          {partyBranches[0]?.isDefault && <span className="badge bg-soft-success text-success rounded-pill px-1.5 py-0.5 ms-1" style={{ fontSize: '0.68rem' }}>Default ★</span>}
                                       </span>
                                    ) : (
                                       <span className="text-muted small fst-italic" style={{ fontSize: '0.78rem' }}>
                                          {watchedCustomerName ? 'Direct Site Delivery' : 'Select Customer'}
                                       </span>
                                    )}
                                 </div>

                                 <Form.Floating className="custom-form-floating custom-form-floating-sm form-group mb-0">
                                    <Form.Control
                                       as="textarea"
                                       id="deliveryAddress"
                                       placeholder="Site Delivery Address"
                                       style={{ minHeight: '85px' }}
                                       isInvalid={!!errors.deliveryAddress}
                                       {...register("deliveryAddress")}
                                    />
                                    <Form.Label htmlFor="deliveryAddress" className="d-flex align-items-center gap-1.5">
                                       <FaMapMarkerAlt size={10} className="text-danger" />
                                       <span>Site Delivery / Dispatch Address</span>
                                    </Form.Label>
                                    <Form.Control.Feedback type="invalid">{errors.deliveryAddress?.message}</Form.Control.Feedback>
                                 </Form.Floating>
                              </Col>
                           </Row>
                        </div>

                        {/* SECTION 3: SCOPE OF WORK (LINE ITEMS) */}
                        <PoItemsTable
                           fields={fields}
                           watchedItems={watchedItems}
                           productUnits={productUnits}
                           errors={errors}
                           isEditMode={isEditMode}
                           register={register}
                           setValue={setValue}
                           remove={remove}
                           handleQtyOrRateChange={handleQtyOrRateChange}
                           handleDuplicateRow={handleDuplicateRow}
                           handleAddItem={handleAddItem}
                           handleProductSelect={handleProductSelect}
                           totalQty={totalQty}
                           effectiveIsInterState={effectiveIsInterState}
                           hasResolvedPartyTaxContext={hasResolvedPartyTaxContext}
                           onToggleInterState={setManualInterState}
                        />

                        {/* SECTION 4: COMMERCIAL TERMS & ACCOUNTING BREAKDOWN */}
                        <PoSummarySection
                           control={control}
                           register={register}
                           setValue={setValue}
                           datePickerOptions={DATE_PICKER_OPTIONS}
                           autoRoundOffEnabled={autoRoundOffEnabled}
                           roundOffManual={roundOffManual}
                           handleResetRoundOffToAuto={handleResetRoundOffToAuto}
                           effectiveIsInterState={effectiveIsInterState}
                           subTotal={subTotal}
                           cgstTotal={cgstTotal}
                           sgstTotal={sgstTotal}
                           igstTotal={igstTotal}
                           otherAmount={otherAmount}
                           roundOff={roundOff}
                           advancePercentage={advancePercentage}
                           advanceAmount={advanceAmount}
                           totalAmount={totalAmount}
                           amountInWords={amountInWords}
                        />

                        {/* SECTION 5: PHYSICAL PO ATTACHMENTS & CONTRACT COPIES */}
                        <div className="form-section-card mb-0">
                           <div className="form-section-header">
                              <div className="section-title-wrap">
                                 <div className="section-icon-badge primary">
                                    <FaPaperclip />
                                 </div>
                                 <div>
                                    <h6 className="section-title">PO Documents & Contract Attachments</h6>
                                    <p className="section-subtitle">Physical copies of client signed PO, approved fabrication drawings, or amendment letters</p>
                                 </div>
                              </div>
                           </div>

                           <AttachmentManager
                              entityType="PURCHASE_ORDER"
                              entityId={poId}
                              documentTypes={PO_DOC_TYPES}
                              allowMultiple
                           />
                        </div>
                     </Card.Body>
                  </Card>
               </Col>
            </Row>
         </Form>
      </div>
   );
};

export default PurchaseOrderForm;
