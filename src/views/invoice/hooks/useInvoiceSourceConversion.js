import { useCallback, useEffect, useRef } from 'react';
import { useGetInvoiceChallanById } from '../../invoice-challan/hooks/useApi';
import { usePurchaseOrderById } from '../../purchase-order/hooks/useApi';
import { getPurchaseOrderById } from '../../purchase-order/api';
import { getPartyDetailsById } from '../../party/api';
import { findDbStateByGstCode } from '../../../utilities/gstStateHelper';

/**
 * Filter remaining unbilled PO line items, falling back to all items if already invoiced.
 */
export const getConvertiblePoItems = (sourcePo) => {
    const items = Array.isArray(sourcePo?.items) ? sourcePo.items : [];
    const unbilled = items.filter((it) => (Number(it.qty) || 0) - (Number(it.invoicedQty) || 0) > 0);
    return unbilled.length > 0 ? unbilled : items;
};

/**
 * Map a single Customer PO line item into an Invoice line item row.
 */
export const mapPoItemToInvoiceRow = (it, productUnit = [], gstSlab = []) => {
    const ordered = Number(it.qty) || 0;
    const invoiced = Number(it.invoicedQty) || 0;
    const remaining = ordered - invoiced;
    const qty = remaining > 0 ? Number(remaining.toFixed(2)) : (ordered || 1);
    const rate = Number(it.rate) || 0;
    const subTotal = Number((qty * rate).toFixed(2));
    const gstRateNum = Number(it.gstRate ?? 18);

    const matchedUnit =
        (productUnit || []).find((u) => (u.uqc || '').toLowerCase() === (it.unit || '').toLowerCase()) ||
        productUnit?.[0];

    const matchedSlab =
        (gstSlab || []).find((s) => Number(s.gstRate) === gstRateNum) ||
        (gstSlab || []).find((s) => Number(s.gstRate) === 18) ||
        gstSlab?.[0];

    return {
        productId: it.productId || it.product_id || null,
        description: (it.itemName || it.description || '').trim(),
        hsnSacCode: it.hsnSacCode || it.hsn_sac_code || '',
        qty,
        itemUnitId: matchedUnit?.id || null,
        rate: Number(rate.toFixed(2)),
        discountPercent: 0,
        discountAmount: 0,
        subTotal,
        taxableAmount: subTotal,
        gstSlabId: matchedSlab?.id || null,
        cgst: 0,
        sgst: 0,
        igst: 0,
        total: subTotal
    };
};

/**
 * Custom hook encapsulating Sales Invoice prefill/conversion from Delivery Challans
 * and Customer Purchase Orders (?fromChallanId, ?fromPoId, and ModuleSelectorModal).
 */
export const useInvoiceSourceConversion = ({
    isEditMode = false,
    fromChallanId = null,
    fromPoId = null,
    setValue,
    getValues,
    handlePartySelect,
    productUnit = [],
    gstSlab = [],
    billingStates = [],
    lastEditedFieldRef,
    syncLinkedDocuments
}) => {
    const { data: sourceChallan } = useGetInvoiceChallanById(fromChallanId ? Number(fromChallanId) : 0);
    const { data: sourcePo } = usePurchaseOrderById(!isEditMode && fromPoId ? Number(fromPoId) : 0);

    const poHydratedRef = useRef(false);
    const poSourceItemsRef = useRef([]);

    // 1. Hydrate Party, GSTIN/State, Other Charges & Line Items from Purchase Orders
    const applyPurchaseOrdersToForm = useCallback(
        (poList = []) => {
            const validPos = (Array.isArray(poList) ? poList : [poList]).filter(
                (po) => po && Object.keys(po).length > 0
            );
            if (validPos.length === 0) return;

            const primaryPo = validPos[0];
            const existingPartyId = getValues('partyId');
            const existingCustomerName = (getValues('customerName') || '').trim();

            if (!existingPartyId && !existingCustomerName) {
                const targetPartyId = primaryPo.partyId || primaryPo.party_id;
                if (targetPartyId) {
                    getPartyDetailsById(targetPartyId)
                        .then((res) => {
                            const details = res?.data ?? res;
                            if (details) {
                                const branches = Array.isArray(details.branches) ? details.branches : [];
                                const matchedBranch = primaryPo.partyBranchId
                                    ? branches.find((b) => Number(b.id) === Number(primaryPo.partyBranchId))
                                    : null;
                                handlePartySelect({
                                    ...details,
                                    ...(matchedBranch ? { defaultBranch: matchedBranch } : {})
                                });
                                return;
                            }
                            if (primaryPo.customerName) {
                                setValue('customerName', primaryPo.customerName, { shouldDirty: true, shouldValidate: true });
                            }
                        })
                        .catch(() => {
                            setValue('partyId', Number(targetPartyId), { shouldDirty: true, shouldValidate: true });
                            if (primaryPo.customerName) {
                                setValue('customerName', primaryPo.customerName, { shouldDirty: true, shouldValidate: true });
                            }
                        });
                } else if (primaryPo.customerName) {
                    setValue('customerName', primaryPo.customerName, { shouldDirty: true, shouldValidate: true });
                    const poGstin = (primaryPo.customerGstin || '').trim().toUpperCase();
                    if (poGstin) {
                        setValue('hasGst', true, { shouldDirty: true, shouldValidate: true });
                        setValue('gstNumber', poGstin, { shouldDirty: true, shouldValidate: true });
                        setValue('billingAddress.gstin', poGstin, { shouldDirty: true });
                        if (poGstin.length >= 2) {
                            const matchedState = findDbStateByGstCode(poGstin.substring(0, 2), billingStates);
                            if (matchedState?.id) {
                                const matchedStateId = Number(matchedState.id);
                                setValue('billingAddress.stateId', matchedStateId, { shouldDirty: true, shouldValidate: true });
                                setValue('shippingAddress.stateId', matchedStateId, { shouldDirty: true, shouldValidate: true });
                            }
                        }
                    }
                    if (primaryPo.billingAddress) {
                        setValue('billingAddress.addressLine1', primaryPo.billingAddress, { shouldDirty: true, shouldValidate: true });
                    }
                    if (primaryPo.deliveryAddress || primaryPo.billingAddress) {
                        setValue('shippingAddress.addressLine1', primaryPo.deliveryAddress || primaryPo.billingAddress, { shouldDirty: true, shouldValidate: true });
                    }
                }
            }

            const itemsToConvert = validPos.flatMap((po) => getConvertiblePoItems(po));
            if (itemsToConvert.length > 0) {
                const currentItems = getValues('items') || [];
                const isDefaultSingleRow =
                    currentItems.length === 1 &&
                    !(currentItems[0].description || '').trim() &&
                    !Number(currentItems[0].rate || 0);
                if (isDefaultSingleRow) {
                    poSourceItemsRef.current = itemsToConvert;
                    const convertedItems = itemsToConvert.map((it) => mapPoItemToInvoiceRow(it, productUnit, gstSlab));
                    setValue('items', convertedItems, { shouldDirty: true, shouldValidate: true });
                    const poOtherSum = validPos.reduce((sum, po) => sum + (Number(po.other) || 0), 0);
                    if (poOtherSum > 0 && Number(getValues('other') || 0) === 0) {
                        setValue('other', Number(poOtherSum.toFixed(2)), { shouldDirty: true });
                    }
                    if (lastEditedFieldRef) {
                        lastEditedFieldRef.current = 'po_convert';
                    }
                }
            }
        },
        [getValues, setValue, handlePartySelect, productUnit, gstSlab, lastEditedFieldRef, billingStates]
    );

    // 2. Callback invoked when user confirms PO selection from Reference Documents modal
    const handleModuleConfirm = useCallback(
        async (moduleKey, selectedIds = []) => {
            if (isEditMode || moduleKey !== 'purchaseOrder' || !Array.isArray(selectedIds) || selectedIds.length === 0) {
                return;
            }
            try {
                const responses = await Promise.all(selectedIds.map((id) => getPurchaseOrderById(id)));
                const fetchedPos = responses.map((res) => res?.data ?? res).filter(Boolean);
                applyPurchaseOrdersToForm(fetchedPos);
            } catch (err) {
                console.error('Failed to load selected Purchase Order details:', err);
            }
        },
        [isEditMode, applyPurchaseOrdersToForm]
    );

    // 3. Conversion from Delivery Challan (?fromChallanId=...)
    useEffect(() => {
        if (!isEditMode && fromChallanId && sourceChallan && Object.keys(sourceChallan).length > 0) {
            setValue('challanIds', [Number(fromChallanId)], { shouldDirty: true, shouldValidate: true });
            setValue('hasChallan', true, { shouldDirty: true, shouldValidate: true });

            if (sourceChallan.partyId || sourceChallan.party_id) {
                setValue('partyId', Number(sourceChallan.partyId || sourceChallan.party_id), { shouldDirty: true, shouldValidate: true });
            }
            if (sourceChallan.customerName || sourceChallan.customer_name) {
                setValue('customerName', sourceChallan.customerName || sourceChallan.customer_name, { shouldDirty: true, shouldValidate: true });
            }

            if (Array.isArray(sourceChallan.items) && sourceChallan.items.length > 0) {
                const currentItems = getValues('items') || [];
                const isDefaultSingleRow = currentItems.length === 1 && !currentItems[0].itemName && !currentItems[0].rate;
                if (isDefaultSingleRow) {
                    const convertedItems = sourceChallan.items.map((it) => {
                        const qty = Number(it.qty) || 1;
                        const rate = Number(it.rate) || 0;
                        const taxable = Number((qty * rate).toFixed(2));
                        const taxRate = 18;
                        const taxAmount = Number(((taxable * taxRate) / 100).toFixed(2));
                        const total = Number((taxable + taxAmount).toFixed(2));

                        return {
                            productId: it.productId || it.product_id || null,
                            itemName: it.itemName || it.item_name || '',
                            description: it.description || '',
                            hsnSacCode: it.hsnSacCode || it.hsn_sac_code || '',
                            qty,
                            itemUnitId: 1,
                            rate,
                            discountPercent: 0,
                            discountAmount: 0,
                            subTotal: taxable,
                            taxableAmount: taxable,
                            gstSlabId: 3,
                            taxRate,
                            cgst: Number((taxAmount / 2).toFixed(2)),
                            sgst: Number((taxAmount / 2).toFixed(2)),
                            igst: 0,
                            total
                        };
                    });
                    setValue('items', convertedItems, { shouldDirty: true, shouldValidate: true });
                }
            }
        }
    }, [fromChallanId, sourceChallan, isEditMode, setValue, getValues]);

    // Keep challan reference document synced when opened via ?fromChallanId=...
    useEffect(() => {
        if (!isEditMode && fromChallanId && sourceChallan && Object.keys(sourceChallan).length > 0) {
            syncLinkedDocuments?.('challan', [Number(fromChallanId)], [{ id: Number(fromChallanId), documentNo: sourceChallan.challanNo }]);
        }
    }, [fromChallanId, sourceChallan, isEditMode, syncLinkedDocuments]);

    // Reset PO hydration flag when ?fromPoId changes
    useEffect(() => {
        poHydratedRef.current = false;
        poSourceItemsRef.current = [];
    }, [fromPoId]);

    // 4. Conversion from Customer Purchase Order (?fromPoId=...)
    useEffect(() => {
        if (isEditMode || !fromPoId || !sourcePo || Object.keys(sourcePo).length === 0) return;

        if (!poHydratedRef.current) {
            poHydratedRef.current = true;

            const poIdNum = Number(fromPoId);
            syncLinkedDocuments?.(
                'purchaseOrder',
                [poIdNum],
                sourcePo.poNo ? [{ id: poIdNum, documentNo: sourcePo.poNo }] : []
            );
            applyPurchaseOrdersToForm([sourcePo]);
        }
    }, [fromPoId, sourcePo, isEditMode, syncLinkedDocuments, applyPurchaseOrdersToForm]);

    // 5. Patch unit/GST slab IDs on PO-converted rows if master lists finish loading after sourcePo
    useEffect(() => {
        if (isEditMode || poSourceItemsRef.current.length === 0) return;
        if ((!productUnit || productUnit.length === 0) && (!gstSlab || gstSlab.length === 0)) return;

        const currentItems = getValues('items') || [];
        if (!Array.isArray(currentItems) || currentItems.length === 0) return;

        const itemsToConvert = poSourceItemsRef.current;

        currentItems.forEach((row, idx) => {
            const sourceItem = itemsToConvert[idx];
            if (!sourceItem) return;
            if (!row.itemUnitId && productUnit?.length > 0) {
                const matchedUnit =
                    productUnit.find((u) => (u.uqc || '').toLowerCase() === (sourceItem?.unit || '').toLowerCase()) ||
                    productUnit[0];
                if (matchedUnit?.id) {
                    setValue(`items.${idx}.itemUnitId`, matchedUnit.id, { shouldValidate: true, shouldDirty: true });
                }
            }
            if (!row.gstSlabId && gstSlab?.length > 0) {
                const gstRateNum = Number(sourceItem?.gstRate ?? 18);
                const matchedSlab =
                    gstSlab.find((s) => Number(s.gstRate) === gstRateNum) ||
                    gstSlab.find((s) => Number(s.gstRate) === 18) ||
                    gstSlab[0];
                if (matchedSlab?.id) {
                    setValue(`items.${idx}.gstSlabId`, matchedSlab.id, { shouldValidate: true, shouldDirty: true });
                }
            }
        });
    }, [isEditMode, productUnit, gstSlab, getValues, setValue]);

    return {
        sourceChallan,
        sourcePo,
        handleModuleConfirm
    };
};

export default useInvoiceSourceConversion;
