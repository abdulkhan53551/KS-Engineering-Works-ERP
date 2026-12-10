import { useEffect } from "react";

/**
 * Calculates auto round-off and detects whether stored PO round-off was set manually.
 */
export const calculatePoRoundOffInfo = (purchaseOrder = {}) => {
    let computedTaxable = 0;
    let computedTaxes = 0;

    if (Array.isArray(purchaseOrder.items) && purchaseOrder.items.length > 0) {
        purchaseOrder.items.forEach(item => {
            computedTaxable += Number(item.taxableAmount || 0);
            computedTaxes += Number(item.cgst || 0) + Number(item.sgst || 0) + Number(item.igst || 0);
        });
    } else {
        computedTaxable = Number(purchaseOrder.taxableAmount || 0);
        computedTaxes = Number(purchaseOrder.cgst || 0) + Number(purchaseOrder.sgst || 0) + Number(purchaseOrder.igst || 0);
    }

    const other = Number(purchaseOrder.other || 0);
    const totalBeforeRound = computedTaxable + computedTaxes + other;
    const autoRoundedTotal = Math.round(totalBeforeRound);
    const autoRoundOff = Number((autoRoundedTotal - totalBeforeRound).toFixed(2));
    const backendRoundOff = Number(Number(purchaseOrder.roundOff || 0).toFixed(2));
    const isRoundOffManual = backendRoundOff.toFixed(2) !== autoRoundOff.toFixed(2);

    return {
        roundOff: isRoundOffManual ? backendRoundOff : autoRoundOff,
        isRoundOffManual,
        autoRoundOff,
        backendRoundOff
    };
};

/**
 * Custom hook to hydrate Customer Purchase Order form in Edit mode.
 * In Create mode, React Hook Form's defaultValues handles 0-lag initial state
 * with zero redundant re-renders or infinite loops.
 */
const useFormInit = (props) => {
    const { purchaseOrder, isEditMode, reset = Function() } = props;

    // Prefill form in edit mode when existing record is fetched
    useEffect(() => {
        if (purchaseOrder && isEditMode && Object.keys(purchaseOrder).length > 0) {
            const { roundOff, isRoundOffManual } = calculatePoRoundOffInfo(purchaseOrder);

            reset({
                firmBranchId: purchaseOrder.firmBranchId ?? null,
                partyId: purchaseOrder.partyId ?? null,
                partyBranchId: purchaseOrder.partyBranchId ?? null,
                poNo: purchaseOrder.poNo ?? '',
                poDate: purchaseOrder.poDate ? new Date(purchaseOrder.poDate) : new Date(),
                customerName: purchaseOrder.customerName ?? '',
                customerGstin: purchaseOrder.customerGstin ?? purchaseOrder.partyBranchGstin ?? purchaseOrder.partyGstin ?? '',
                billingAddress: purchaseOrder.billingAddress ?? '',
                deliveryAddress: purchaseOrder.deliveryAddress ?? '',
                deliveryDueDate: purchaseOrder.deliveryDueDate ? new Date(purchaseOrder.deliveryDueDate) : null,
                validUntil: purchaseOrder.validUntil ? new Date(purchaseOrder.validUntil) : null,
                paymentTerms: purchaseOrder.paymentTerms ?? '',
                advancePercentage: Number(purchaseOrder.advancePercentage) || 0,
                cgst: Number(purchaseOrder.cgst) || 0,
                sgst: Number(purchaseOrder.sgst) || 0,
                igst: Number(purchaseOrder.igst) || 0,
                other: Number(purchaseOrder.other) || 0,
                roundOff,
                roundOffManual: isRoundOffManual,
                isInterState: Boolean(purchaseOrder.isInterState),
                status: purchaseOrder.status ?? 'OPEN',
                notes: purchaseOrder.notes ?? '',
                items: Array.isArray(purchaseOrder.items) && purchaseOrder.items.length > 0
                    ? purchaseOrder.items.map(it => ({
                        id: it.id,
                        productId: it.productId ?? null,
                        itemName: it.itemName ?? '',
                        description: it.description ?? '',
                        hsnSacCode: it.hsnSacCode ?? '',
                        qty: Number(it.qty) || 1,
                        invoicedQty: Number(it.invoicedQty) || 0,
                        unit: it.unit ?? 'Nos',
                        rate: Number(it.rate) || 0,
                        gstRate: Number(it.gstRate) || 0,
                        taxableAmount: Number(it.taxableAmount) || 0,
                        cgst: Number(it.cgst) || 0,
                        sgst: Number(it.sgst) || 0,
                        igst: Number(it.igst) || 0,
                        total: Number(it.total) || 0,
                        sortOrder: it.sortOrder ?? 0
                    }))
                    : [{ itemName: '', description: '', hsnSacCode: '', qty: 1, invoicedQty: 0, unit: 'Nos', rate: 0, gstRate: 18, taxableAmount: 0, cgst: 0, sgst: 0, igst: 0, total: 0 }]
            });
        }
    }, [purchaseOrder, isEditMode, reset]);
};

export default useFormInit;
