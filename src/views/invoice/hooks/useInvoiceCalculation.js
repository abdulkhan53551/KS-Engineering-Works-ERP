import { useEffect, useMemo, useRef } from "react";
import { useWatch } from "react-hook-form";
import Decimal from "decimal.js";
import useGst from "../../../hooks/useGst";
import { resolveSupplierGstCode, resolveRecipientGstCode, determineIsInterState } from "../../../utilities/gstStateHelper";

const toDec = (val) => {
    if (val === "" || val === null || val === undefined || typeof val === "boolean") {
        return new Decimal(0);
    }
    try {
        const d = new Decimal(val);
        return d.isFinite() ? d : new Decimal(0);
    } catch {
        return new Decimal(0);
    }
};

export const calculateInvoiceLineItems = ({
    items = [],
    invoiceDiscount = 0,
    isInterState = false,
    getGstRate = () => 0
}) => {
    if (!Array.isArray(items) || items.length === 0) {
        return [];
    }

    const totalSubTotal = items.reduce(
        (sum, it) => sum.plus(toDec(it.qty).times(toDec(it.rate)).toDecimalPlaces(2, Decimal.ROUND_HALF_UP)),
        new Decimal(0)
    );

    if (totalSubTotal.eq(0)) {
        return items;
    }

    const invoiceDiscountDec = toDec(invoiceDiscount).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    let distributedSum = new Decimal(0);

    return items.map((item, index) => {
        const subTotal = toDec(item.qty).times(toDec(item.rate)).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

        // proportionate discount
        let discount = subTotal.div(totalSubTotal).times(invoiceDiscountDec).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

        // last item tolerance fix
        if (index === items.length - 1) {
            discount = Decimal.max(0, invoiceDiscountDec.minus(distributedSum).toDecimalPlaces(2, Decimal.ROUND_HALF_UP));
        } else {
            distributedSum = distributedSum.plus(discount);
        }

        const taxableAmount = Decimal.max(0, subTotal.minus(discount)).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

        // GST rate
        const gstRateDec = toDec(getGstRate(item.gstSlabId));
        const cgstRateDec = isInterState ? new Decimal(0) : gstRateDec.div(2);
        const sgstRateDec = isInterState ? new Decimal(0) : gstRateDec.div(2);
        const igstRateDec = isInterState ? gstRateDec : new Decimal(0);

        // TAX calculations per item using Decimal ROUND_HALF_UP (avoids IEEE-754 .xx5 drift)
        const cgst = taxableAmount.times(cgstRateDec).div(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
        const sgst = taxableAmount.times(sgstRateDec).div(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
        const igst = taxableAmount.times(igstRateDec).div(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

        const total = taxableAmount.plus(cgst).plus(sgst).plus(igst).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

        return {
            ...item,
            subTotal: subTotal.toNumber(),
            discountAmount: discount.toNumber(),
            taxableAmount: taxableAmount.toNumber(),
            cgst: cgst.toNumber(),
            sgst: sgst.toNumber(),
            igst: igst.toNumber(),
            total: total.toNumber()
        };
    });
};

export const summarizeInvoiceItems = ({
    items = [],
    otherCharges = 0,
    roundOffManual = false,
    userRoundOff = 0,
    isInterState = false,
    autoRoundOffEnabled = true
}) => {
    let subTotal = new Decimal(0);
    let taxableAmount = new Decimal(0);
    let cgst = new Decimal(0);
    let sgst = new Decimal(0);
    let igst = new Decimal(0);
    let totalQty = new Decimal(0);

    items.forEach(item => {
        subTotal = subTotal.plus(toDec(item.subTotal));
        taxableAmount = taxableAmount.plus(toDec(item.taxableAmount));
        cgst = cgst.plus(toDec(item.cgst));
        sgst = sgst.plus(toDec(item.sgst));
        igst = igst.plus(toDec(item.igst));
        totalQty = totalQty.plus(toDec(item.qty));
    });

    const finalOtherCharges = toDec(otherCharges).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    const totalBeforeRound = taxableAmount
        .plus(cgst)
        .plus(sgst)
        .plus(igst)
        .plus(finalOtherCharges);
    const autoRoundedTotal = totalBeforeRound.toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
    const autoRoundOff = autoRoundOffEnabled
        ? autoRoundedTotal.minus(totalBeforeRound).toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
        : new Decimal(0);

    const finalRoundOff = roundOffManual
        ? toDec(userRoundOff).toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
        : autoRoundOff;
    const finalTotal = totalBeforeRound.plus(finalRoundOff).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

    return {
        items,
        totalItemsCount: items.length,
        totalQty: totalQty.toNumber(),
        subTotal: subTotal.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
        taxableAmount: taxableAmount.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
        cgst: cgst.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
        sgst: sgst.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
        igst: igst.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
        isInterState,
        roundOff: finalRoundOff.toNumber(),
        total: finalTotal.toNumber()
    };
};

const useInvoiceCalculation = (props) => {
    const {
        control,
        setValue,
        getValues,
        companyStateId = 12,
        companyGstin,
        supplierGstCode: explicitSupplierGstCode,
        statesList = [],
        autoRoundOffEnabled = true
    } = props;
    const lastEditedFieldRef = useRef(null);

    // Watch fields
    const [
        items,
        roundOffManual,
        userRoundOff,
        invoiceDiscount,
        otherCharges,
        billingStateId,
        shippingStateId,
        gstNumber,
        hasGst
    ] = useWatch({
        control,
        name: [
            "items",
            "roundOffManual",
            "roundOff",
            "discountAmount",
            "other",
            "billingAddress.stateId",
            "shippingAddress.stateId",
            "gstNumber",
            "hasGst"
        ],
    });

    const { getGstRate } = useGst();

    // --------------------------------------------------
    // Determine Inter-State (IGST) vs Intra-State (CGST+SGST)
    // --------------------------------------------------
    const { supplierGstCode, recipientGstCode, isInterState } = useMemo(() => {
        const supCode = resolveSupplierGstCode(
            explicitSupplierGstCode || companyGstin || companyStateId,
            statesList
        );
        const recCode = resolveRecipientGstCode(
            { hasGst, gstNumber, billingStateId, shippingStateId },
            statesList
        );

        return {
            supplierGstCode: supCode,
            recipientGstCode: recCode,
            isInterState: determineIsInterState(supCode, recCode)
        };
    }, [shippingStateId, billingStateId, companyStateId, companyGstin, explicitSupplierGstCode, gstNumber, hasGst, statesList]);

    // --------------------------------------------------
    // 1) DISTRIBUTE DISCOUNT TO ITEMS & CALCULATE TAXES
    // --------------------------------------------------
    // Signature of calculation inputs to prevent loop when calculated fields are set back to form
    const calculationSignature = useMemo(() => {
        if (!items || items.length === 0) return "";
        return items
            .map(it => `${it.qty || 0}:${it.rate || 0}:${it.gstSlabId || ""}`)
            .join("|") + `|${invoiceDiscount || 0}|${isInterState}`;
    }, [items, invoiceDiscount, isInterState]);

    const cachedItemsWithDiscountRef = useRef([]);
    const prevCalculationSignatureRef = useRef("");

    const itemsWithDiscount = useMemo(() => {
        if (!items || items.length === 0) {
            cachedItemsWithDiscountRef.current = [];
            return [];
        }

        // ⛔ Skip calculation for description / hsn typing
        if (
            lastEditedFieldRef.current === "description" ||
            lastEditedFieldRef.current === "hsn"
        ) {
            lastEditedFieldRef.current = null;
            return items;
        }

        // If calculation inputs haven't changed, return cached mapped items to prevent re-render cascade
        if (
            prevCalculationSignatureRef.current === calculationSignature &&
            cachedItemsWithDiscountRef.current.length === items.length
        ) {
            return cachedItemsWithDiscountRef.current;
        }

        prevCalculationSignatureRef.current = calculationSignature;

        const updatedItems = calculateInvoiceLineItems({
            items,
            invoiceDiscount,
            isInterState,
            getGstRate
        });

        cachedItemsWithDiscountRef.current = updatedItems;
        return updatedItems;
    }, [items, invoiceDiscount, isInterState, getGstRate, calculationSignature]);

    // --------------------------------------------------
    // 2) INVOICE SUMMARY
    // --------------------------------------------------
    const invoiceSummary = useMemo(() => {
        if (!itemsWithDiscount) return {};
        return summarizeInvoiceItems({
            items: itemsWithDiscount,
            otherCharges,
            roundOffManual,
            userRoundOff,
            isInterState,
            autoRoundOffEnabled
        });
    }, [itemsWithDiscount, roundOffManual, userRoundOff, otherCharges, isInterState, autoRoundOffEnabled]);

    useEffect(() => {
        if (!invoiceSummary || invoiceSummary.total === undefined) return;

        const totalSub = Number(invoiceSummary.subTotal || 0);
        const otherCh = Number(otherCharges || 0);

        // Do not stomp over form fields on initial empty render when items are not populated
        if (totalSub === 0 && otherCh === 0 && (!items || items.length <= 1) && !roundOffManual) {
            return;
        }

        const isDiff = (a, b) => toDec(a).toFixed(2) !== toDec(b).toFixed(2);

        // update items with new calculation only if any scalar values actually differ
        invoiceSummary.items?.forEach((item, index) => {
            const current = getValues(`items.${index}`);
            if (!current) return;

            if (
                isDiff(current.total, item.total) ||
                isDiff(current.taxableAmount, item.taxableAmount) ||
                isDiff(current.cgst, item.cgst) ||
                isDiff(current.sgst, item.sgst) ||
                isDiff(current.igst, item.igst) ||
                isDiff(current.subTotal, item.subTotal) ||
                isDiff(current.discountAmount, item.discountAmount)
            ) {
                setValue(
                    `items.${index}`,
                    {
                        ...current,
                        discountAmount: item.discountAmount,
                        subTotal: item.subTotal,
                        taxableAmount: item.taxableAmount,
                        cgst: item.cgst,
                        sgst: item.sgst,
                        igst: item.igst,
                        total: item.total
                    },
                    {
                        shouldDirty: false,
                        shouldValidate: false,
                        shouldTouch: false
                    }
                );
            }
        });

        const updateIfChanged = (name, newValue) => {
            const current = getValues(name);
            if (isDiff(current, newValue)) {
                setValue(name, newValue, { shouldDirty: true });
            }
        };

        if (invoiceSummary.subTotal !== undefined) {
            updateIfChanged("subTotal", Number(invoiceSummary.subTotal || 0).toFixed(2));
            updateIfChanged("taxableAmount", Number(invoiceSummary.taxableAmount || 0).toFixed(2));
            updateIfChanged("cgst", Number(invoiceSummary.cgst || 0).toFixed(2));
            updateIfChanged("sgst", Number(invoiceSummary.sgst || 0).toFixed(2));
            updateIfChanged("igst", Number(invoiceSummary.igst || 0).toFixed(2));

            if (!roundOffManual && (totalSub > 0 || !autoRoundOffEnabled)) {
                updateIfChanged("roundOff", Number(invoiceSummary.roundOff || 0).toFixed(2));
            }

            updateIfChanged("total", Number(invoiceSummary.total || 0).toFixed(2));
        }
    }, [invoiceSummary, getValues, setValue, roundOffManual, items, otherCharges, autoRoundOffEnabled]);

    return {
        lastEditedFieldRef,
        isInterState,
        placeOfSupplyCode: recipientGstCode,
        supplierGstCode,
        invoiceSummary
    };
};

export default useInvoiceCalculation;