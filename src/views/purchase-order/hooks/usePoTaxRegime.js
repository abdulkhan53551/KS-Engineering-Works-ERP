import { useCallback, useEffect, useMemo } from 'react';
import { useWatch } from 'react-hook-form';
import { useActiveFirmSettings } from '../../settings/hooks/useSettings';
import { useCountryState } from '../../dashboard/hooks/api.hooks';
import {
    resolveSupplierGstCode,
    resolveRecipientGstCode,
    determineIsInterState
} from '../../../utilities/gstStateHelper';

/**
 * Resolve supplier vs recipient GST state codes and determine whether
 * Intra-State (CGST+SGST) or Inter-State (IGST) applies for a PO.
 */
export const resolvePoTaxRegime = ({
    activeFirm,
    activeBranch,
    purchaseOrder,
    statesList = [],
    partyBranches = [],
    selectedBillingBranchId,
    selectedDeliveryBranchId,
    selectedBranchId,
    selectedParty,
    customerGstin = '',
    currentIsInterState = false
}) => {
    const supplierSource =
        activeBranch?.gstin ||
        activeFirm?.gstin ||
        purchaseOrder?.firmBranchGstin ||
        purchaseOrder?.firmGstin ||
        activeBranch?.stateId ||
        activeBranch?.state_id ||
        activeFirm?.stateId ||
        activeFirm?.state_id ||
        purchaseOrder?.branchStateId ||
        12;
    const supplierGstCode = resolveSupplierGstCode(supplierSource, statesList);

    const billingBranchObj = (partyBranches || []).find(
        (b) => Number(b.id) === Number(selectedBillingBranchId || selectedBranchId)
    );
    const deliveryBranchObj = (partyBranches || []).find(
        (b) => Number(b.id) === Number(selectedDeliveryBranchId || selectedBranchId)
    );

    const recipientGstin = (
        customerGstin ||
        deliveryBranchObj?.gstin ||
        billingBranchObj?.gstin ||
        selectedParty?.gstin ||
        purchaseOrder?.customerGstin ||
        purchaseOrder?.partyBranchGstin ||
        purchaseOrder?.partyGstin ||
        ''
    ).trim().toUpperCase();

    const billingStateId =
        billingBranchObj?.stateId ||
        billingBranchObj?.state_id ||
        selectedParty?.stateId ||
        selectedParty?.state_id ||
        purchaseOrder?.partyBranchStateId ||
        null;
    const shippingStateId =
        deliveryBranchObj?.stateId ||
        deliveryBranchObj?.state_id ||
        billingStateId;

    const recipientGstCode = resolveRecipientGstCode(
        {
            hasGst: recipientGstin.length >= 2,
            gstNumber: recipientGstin,
            billingStateId,
            shippingStateId
        },
        statesList
    );

    const hasResolvedPartyTaxContext = Boolean(recipientGstCode);
    const resolvedIsInterState = hasResolvedPartyTaxContext
        ? determineIsInterState(supplierGstCode, recipientGstCode)
        : Boolean(currentIsInterState);

    return {
        hasResolvedPartyTaxContext,
        resolvedIsInterState,
        supplierGstCode,
        recipientGstCode
    };
};

/**
 * Hook encapsulating PO tax regime resolution (Intra-State vs Inter-State),
 * firm round-off settings, and manual toggle handler for unregistered customers.
 */
export const usePoTaxRegime = ({
    control,
    setValue,
    isEditMode = false,
    purchaseOrder = {},
    partyBranches = [],
    selectedBillingBranchId = null,
    selectedDeliveryBranchId = null,
    selectedBranchId = null,
    selectedParty = null
}) => {
    const [watchedCustomerGstin, watchedIsInterState] = useWatch({
        control,
        name: ['customerGstin', 'isInterState']
    });

    const { activeFirm, activeBranch, firmSettings } = useActiveFirmSettings();
    const autoRoundOffEnabled = firmSettings?.defaults?.invoice?.autoRoundOff !== false;
    const { data: statesList = [] } = useCountryState();

    const { hasResolvedPartyTaxContext, resolvedIsInterState } = useMemo(
        () =>
            resolvePoTaxRegime({
                activeFirm,
                activeBranch,
                purchaseOrder,
                statesList,
                partyBranches,
                selectedBillingBranchId,
                selectedDeliveryBranchId,
                selectedBranchId,
                selectedParty,
                customerGstin: watchedCustomerGstin,
                currentIsInterState: watchedIsInterState
            }),
        [
            activeFirm,
            activeBranch,
            purchaseOrder,
            statesList,
            partyBranches,
            selectedBillingBranchId,
            selectedDeliveryBranchId,
            selectedBranchId,
            selectedParty,
            watchedCustomerGstin,
            watchedIsInterState
        ]
    );

    useEffect(() => {
        if (hasResolvedPartyTaxContext && Boolean(watchedIsInterState) !== resolvedIsInterState) {
            setValue('isInterState', resolvedIsInterState, { shouldDirty: !isEditMode });
        }
    }, [hasResolvedPartyTaxContext, resolvedIsInterState, watchedIsInterState, isEditMode, setValue]);

    const effectiveIsInterState = hasResolvedPartyTaxContext
        ? resolvedIsInterState
        : Boolean(watchedIsInterState);

    const setManualInterState = useCallback(
        (nextIsInterState) => {
            setValue('isInterState', Boolean(nextIsInterState), { shouldDirty: true });
        },
        [setValue]
    );

    return {
        autoRoundOffEnabled,
        hasResolvedPartyTaxContext,
        effectiveIsInterState,
        setManualInterState
    };
};

export default usePoTaxRegime;
