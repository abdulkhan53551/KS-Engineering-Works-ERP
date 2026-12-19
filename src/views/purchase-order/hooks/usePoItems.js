import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFieldArray, useWatch } from 'react-hook-form';
import { useProductUnit } from '../../dashboard/hooks/api.hooks';
import { numberToIndianRupeesWords } from '../../../utilities/numberToWords';

/**
 * Compute row taxable amount, GST split (CGST+SGST for intra-state or IGST for inter-state),
 * and row total while guaranteeing zero 1-paisa drift between tax split and row total.
 */
export const computePoRowTaxFields = ({ qty, rate, gstRate, isInterState = false }) => {
    const safeQty = Number(qty) || 0;
    const safeRate = Number(rate) || 0;
    const safeGstRate = Number(gstRate) || 0;

    const taxableAmount = Number((safeQty * safeRate).toFixed(2));
    const tax = Number(((taxableAmount * safeGstRate) / 100).toFixed(2));
    const cgst = isInterState ? 0 : Number((tax / 2).toFixed(2));
    const sgst = isInterState ? 0 : Number((tax - cgst).toFixed(2));
    const igst = isInterState ? tax : 0;
    const total = Number((taxableAmount + cgst + sgst + igst).toFixed(2));

    return { taxableAmount, cgst, sgst, igst, total };
};

/**
 * Custom hook to manage line items, calculations, unit options,
 * tax split (Intra-state CGST+SGST vs Inter-state IGST), other charges,
 * auto/manual round-off, and array operations for Customer Purchase Order.
 */
export const usePoItems = ({ control, setValue, getValues, isInterState = false, autoRoundOffEnabled = true }) => {
    // 1. Fetch master product units from global hook
    const { data: productUnits = [], isLoading: isLoadingUnits } = useProductUnit();

    // 2. React Hook Form Field Array
    const { fields, append, remove, insert } = useFieldArray({
        control,
        name: "items"
    });

    // 3. Live watch items & summary charges for aggregates
    const [rawWatchedItems, rawOther, rawRoundOff, rawRoundOffManual, rawAdvancePercentage] = useWatch({
        control,
        name: ["items", "other", "roundOff", "roundOffManual", "advancePercentage"]
    });
    const watchedItems = useMemo(() => (Array.isArray(rawWatchedItems) ? rawWatchedItems : []), [rawWatchedItems]);
    const otherAmount = Number(rawOther) || 0;
    const roundOff = Number(rawRoundOff) || 0;
    const roundOffManual = Boolean(rawRoundOffManual);
    const advancePercentage = Number(rawAdvancePercentage) || 0;

    // 4. Financial Aggregates
    const totalQty = useMemo(() => {
        return watchedItems.reduce((sum, it) => sum + (Number(it?.qty) || 0), 0);
    }, [watchedItems]);

    const subTotal = useMemo(() => {
        return Number(watchedItems.reduce((sum, it) => sum + (Number(it?.taxableAmount) || 0), 0).toFixed(2));
    }, [watchedItems]);

    const { cgstTotal, sgstTotal, igstTotal, taxAmount } = useMemo(() => {
        const totals = watchedItems.reduce((acc, it) => {
            acc.cgst += Number(it?.cgst) || 0;
            acc.sgst += Number(it?.sgst) || 0;
            acc.igst += Number(it?.igst) || 0;
            return acc;
        }, { cgst: 0, sgst: 0, igst: 0 });

        const cgst = Number(totals.cgst.toFixed(2));
        const sgst = Number(totals.sgst.toFixed(2));
        const igst = Number(totals.igst.toFixed(2));
        return {
            cgstTotal: cgst,
            sgstTotal: sgst,
            igstTotal: igst,
            taxAmount: Number((cgst + sgst + igst).toFixed(2))
        };
    }, [watchedItems]);

    const totalBeforeRoundOff = useMemo(() => {
        return Number((subTotal + taxAmount + otherAmount).toFixed(2));
    }, [subTotal, taxAmount, otherAmount]);

    const totalAmount = useMemo(() => {
        return Number((totalBeforeRoundOff + roundOff).toFixed(2));
    }, [totalBeforeRoundOff, roundOff]);

    const advanceAmount = useMemo(() => {
        if (advancePercentage <= 0 || !totalAmount) return 0;
        return Number(((totalAmount * advancePercentage) / 100).toFixed(2));
    }, [advancePercentage, totalAmount]);

    const amountInWords = useMemo(() => {
        return numberToIndianRupeesWords(totalAmount || 0);
    }, [totalAmount]);

    // Keep header tax totals synced in form state
    useEffect(() => {
        if (Number(getValues('cgst') || 0) !== cgstTotal) setValue('cgst', cgstTotal, { shouldDirty: false });
        if (Number(getValues('sgst') || 0) !== sgstTotal) setValue('sgst', sgstTotal, { shouldDirty: false });
        if (Number(getValues('igst') || 0) !== igstTotal) setValue('igst', igstTotal, { shouldDirty: false });
    }, [cgstTotal, sgstTotal, igstTotal, getValues, setValue]);

    // Recalculate all row GST splits when Inter-State vs Intra-State regime changes
    const prevInterStateRef = useRef(isInterState);
    useEffect(() => {
        if (prevInterStateRef.current === isInterState) return;
        prevInterStateRef.current = isInterState;

        const currentItems = getValues('items') || [];
        currentItems.forEach((item, index) => {
            const calc = computePoRowTaxFields({
                qty: item?.qty,
                rate: item?.rate,
                gstRate: item?.gstRate,
                isInterState
            });
            const hasDiff =
                Math.abs((Number(item?.taxableAmount) || 0) - calc.taxableAmount) >= 0.005 ||
                Math.abs((Number(item?.cgst) || 0) - calc.cgst) >= 0.005 ||
                Math.abs((Number(item?.sgst) || 0) - calc.sgst) >= 0.005 ||
                Math.abs((Number(item?.igst) || 0) - calc.igst) >= 0.005;

            if (hasDiff) {
                setValue(`items.${index}.taxableAmount`, calc.taxableAmount, { shouldDirty: true });
                setValue(`items.${index}.cgst`, calc.cgst, { shouldDirty: true });
                setValue(`items.${index}.sgst`, calc.sgst, { shouldDirty: true });
                setValue(`items.${index}.igst`, calc.igst, { shouldDirty: true });
                setValue(`items.${index}.total`, calc.total, { shouldDirty: true });
            }
        });
    }, [isInterState, getValues, setValue]);

    // Auto-calculate Round Off unless user manually edited it or auto-round-off setting is disabled
    useEffect(() => {
        if (roundOffManual || !autoRoundOffEnabled) return;
        const nextAutoRoundOff = Number((Math.round(totalBeforeRoundOff) - totalBeforeRoundOff).toFixed(2));
        if (Math.abs(nextAutoRoundOff - roundOff) > 0.001) {
            setValue('roundOff', nextAutoRoundOff, { shouldDirty: true });
        }
    }, [totalBeforeRoundOff, roundOffManual, autoRoundOffEnabled, roundOff, setValue]);

    // 5. Quantity / Rate / GST live calculation handler
    const handleQtyOrRateChange = useCallback((index) => {
        const currentItems = getValues('items') || [];
        const item = currentItems[index];
        if (item) {
            const calc = computePoRowTaxFields({
                qty: item.qty,
                rate: item.rate,
                gstRate: item.gstRate,
                isInterState
            });

            setValue(`items.${index}.taxableAmount`, calc.taxableAmount, { shouldDirty: true });
            setValue(`items.${index}.cgst`, calc.cgst, { shouldDirty: true });
            setValue(`items.${index}.sgst`, calc.sgst, { shouldDirty: true });
            setValue(`items.${index}.igst`, calc.igst, { shouldDirty: true });
            setValue(`items.${index}.total`, calc.total, { shouldDirty: true });
        }
    }, [getValues, setValue, isInterState]);

    const handleResetRoundOffToAuto = useCallback(() => {
        setValue('roundOffManual', false, { shouldDirty: true });
    }, [setValue]);

    // 6. Duplicate row handler
    const handleDuplicateRow = useCallback((index) => {
        const item = getValues(`items.${index}`);
        if (item) {
            insert(index + 1, { ...item, id: undefined });
        }
    }, [getValues, insert]);

    // 7. Add default empty row handler
    const handleAddItem = useCallback(() => {
        const defaultUnit = (productUnits && productUnits.length > 0 && productUnits[0].uqc) ? productUnits[0].uqc : 'Nos';
        append({
            itemName: '',
            description: '',
            hsnSacCode: '',
            qty: 1,
            invoicedQty: 0,
            unit: defaultUnit,
            rate: 0,
            gstRate: 18,
            taxableAmount: 0,
            cgst: 0,
            sgst: 0,
            igst: 0,
            total: 0
        });
    }, [append, productUnits]);

    // 8. Product selection handler from autocomplete
    const handleProductSelect = useCallback((index, product) => {
        if (!product) return;
        setValue(`items.${index}.productId`, product.id ? Number(product.id) : null, { shouldDirty: true });
        setValue(`items.${index}.itemName`, product.name || '', { shouldValidate: true, shouldDirty: true });

        // Auto-populate drawing info / specs if available
        const descParts = [];
        if (product.drawingNumber) descParts.push(`DWG: ${product.drawingNumber}`);
        if (product.materialGrade) descParts.push(`Grade: ${product.materialGrade}`);
        if (product.dimensions) descParts.push(`Dim: ${product.dimensions}`);
        if (descParts.length > 0) {
            setValue(`items.${index}.description`, descParts.join(' | '), { shouldDirty: true });
        }

        if (product.hsnSacCode) {
            setValue(`items.${index}.hsnSacCode`, product.hsnSacCode, { shouldDirty: true });
        }

        if (product.unitName) {
            const matchedUnit = (productUnits || []).find(
                u => u.uqc?.toLowerCase() === product.unitName?.toLowerCase()
            );
            setValue(`items.${index}.unit`, matchedUnit ? matchedUnit.uqc : product.unitName, { shouldDirty: true });
        }

        const rate = Number(product.sellingPrice) || 0;
        setValue(`items.${index}.rate`, rate, { shouldValidate: true, shouldDirty: true });

        const gstRate = Number(product.gstRate) || 18;
        setValue(`items.${index}.gstRate`, gstRate, { shouldDirty: true });

        const currentQty = Number(getValues(`items.${index}.qty`)) || 1;
        const calc = computePoRowTaxFields({
            qty: currentQty,
            rate,
            gstRate,
            isInterState
        });

        setValue(`items.${index}.taxableAmount`, calc.taxableAmount, { shouldDirty: true });
        setValue(`items.${index}.cgst`, calc.cgst, { shouldDirty: true });
        setValue(`items.${index}.sgst`, calc.sgst, { shouldDirty: true });
        setValue(`items.${index}.igst`, calc.igst, { shouldDirty: true });
        setValue(`items.${index}.total`, calc.total, { shouldDirty: true });
    }, [setValue, getValues, productUnits, isInterState]);

    return {
        fields,
        append,
        remove,
        insert,
        productUnits,
        isLoadingUnits,
        watchedItems,
        totalQty,
        subTotal,
        cgstTotal,
        sgstTotal,
        igstTotal,
        taxAmount,
        otherAmount,
        roundOff,
        roundOffManual,
        totalBeforeRoundOff,
        totalAmount,
        advancePercentage,
        advanceAmount,
        amountInWords,
        handleQtyOrRateChange,
        handleDuplicateRow,
        handleAddItem,
        handleProductSelect,
        handleResetRoundOffToAuto
    };
};

export default usePoItems;

