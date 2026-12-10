import moment from "moment";
import { useCreatPurchaseOrder, useUpdatePurchaseOrder } from "./useApi";

const useHandleSubmit = (props) => {
    const { poId, isEditMode, setError, setFocus } = props;
    const handleDuplicateError = (msg) => {
        setError?.('poNo', { type: 'manual', message: msg });
        setFocus?.('poNo');
    };

    const { mutate: createPurchaseOrder, isPending: createPurchaseOrderIsPending } = useCreatPurchaseOrder({
        onDuplicateError: handleDuplicateError
    });
    const { mutate: updatePurchaseOrder, isPending: updatePurchaseOrderIsPending } = useUpdatePurchaseOrder(poId, {
        onDuplicateError: handleDuplicateError
    });

    const onSubmit = (data) => {
        if (createPurchaseOrderIsPending || updatePurchaseOrderIsPending) return false;

        const poDate = data.poDate ? moment(data.poDate).format('YYYY-MM-DD') : null;
        const deliveryDueDate = data.deliveryDueDate ? moment(data.deliveryDueDate).format('YYYY-MM-DD') : null;
        const validUntil = data.validUntil ? moment(data.validUntil).format('YYYY-MM-DD') : null;

        // Process line items: filter out completely empty rows
        const items = Array.isArray(data.items)
            ? data.items
                .filter(it => it.itemName && it.itemName.trim() !== '')
                .map((it, idx) => ({
                    id: it.id ? Number(it.id) : undefined,
                    productId: it.productId ? Number(it.productId) : null,
                    itemName: it.itemName.trim(),
                    description: it.description?.trim() || '',
                    hsnSacCode: it.hsnSacCode?.trim() || '',
                    qty: Number(it.qty) || 1,
                    invoicedQty: Number(it.invoicedQty) || 0,
                    unit: it.unit || 'Nos',
                    rate: Number(it.rate) || 0,
                    gstRate: Number(it.gstRate) || 0,
                    taxableAmount: Number(it.taxableAmount) || ((Number(it.qty) || 1) * (Number(it.rate) || 0)),
                    cgst: Number(it.cgst) || 0,
                    sgst: Number(it.sgst) || 0,
                    igst: Number(it.igst) || 0,
                    total: Number(it.total) || 0,
                    sortOrder: idx
                }))
            : [];

        const cgstTotal = Number(items.reduce((sum, it) => sum + (Number(it.cgst) || 0), 0).toFixed(2));
        const sgstTotal = Number(items.reduce((sum, it) => sum + (Number(it.sgst) || 0), 0).toFixed(2));
        const igstTotal = Number(items.reduce((sum, it) => sum + (Number(it.igst) || 0), 0).toFixed(2));

        const formPayload = {
            poNo: data.poNo?.trim(),
            poDate,
            customerName: data.customerName?.trim(),
            customerGstin: data.customerGstin?.trim() ? data.customerGstin.trim().toUpperCase() : null,
            partyId: data.partyId ? Number(data.partyId) : null,
            partyBranchId: data.partyBranchId ? Number(data.partyBranchId) : null,
            billingAddress: data.billingAddress?.trim() || null,
            deliveryAddress: data.deliveryAddress?.trim() || null,
            deliveryDueDate,
            validUntil,
            paymentTerms: data.paymentTerms?.trim() || null,
            advancePercentage: data.advancePercentage !== undefined ? Number(data.advancePercentage) : 0,
            cgst: cgstTotal,
            sgst: sgstTotal,
            igst: igstTotal,
            other: Number(data.other) || 0,
            roundOff: Number(data.roundOff) || 0,
            isInterState: Boolean(data.isInterState),
            status: data.status || 'OPEN',
            notes: data.notes?.trim() || null,
            items
        };

        if (isEditMode) {
            updatePurchaseOrder(formPayload);
        } else {
            createPurchaseOrder(formPayload);
        }
    };

    const onError = (errors, e) => console.log('Purchase Order Form Error: ', errors);

    return { onSubmit, onError, createPurchaseOrderIsPending, updatePurchaseOrderIsPending };
};

export default useHandleSubmit;
