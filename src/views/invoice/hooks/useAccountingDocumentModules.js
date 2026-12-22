import { useState, useRef, useMemo, useCallback } from "react";
import { useWatch } from "react-hook-form";
import { useUnmappedEwayBillByInvoiceId, useUnmappedInvoiceChallanByInvoiceId, useUnmappedPurchaseOrderByInvoiceId } from "./useApi";
import { useDeleteInvoiceChallan } from "../../invoice-challan/hooks/useApi";
import { useDeletePurchaseOrder } from "../../purchase-order/hooks/useApi";
import { useDeleteEwayBill } from "../../eway-bill/hooks/useApi";

const moduleToFormKey = {
    challan: 'challanIds',
    purchaseOrder: 'poIds',
    ewayBill: 'ewayBillIds',
};

const moduleToFlagKey = {
    challan: 'hasChallan',
    purchaseOrder: 'hasPo',
    ewayBill: 'hasEwayBill',
};

export default function useAccountingDocumentModules({ invoiceId, setValue, control, onModuleConfirm }) {
    const [moduleData, setModuleData] = useState({
        challan: [],
        purchaseOrder: [],
        ewayBill: []
    });

    const [isLoading, setIsLoading] = useState(false);
    const [activeModule, setActiveModule] = useState(null);
    const selectedDocument = useRef({});

    // Watch linked document IDs if control is provided
    const currentChallanIds = useWatch({ control, name: 'challanIds' }) || [];
    const currentPoIds = useWatch({ control, name: 'poIds' }) || [];
    const currentEwayBillIds = useWatch({ control, name: 'ewayBillIds' }) || [];
    const selectedPartyId = useWatch({ control, name: 'partyId' });

    const activeSelectedIds = useMemo(() => {
        switch (activeModule) {
            case 'challan': return currentChallanIds;
            case 'purchaseOrder': return currentPoIds;
            case 'ewayBill': return currentEwayBillIds;
            default: return [];
        }
    }, [activeModule, currentChallanIds, currentPoIds, currentEwayBillIds]);

    const handleRemoveLinkedDoc = (key, idToRemove) => {
        if (key === 'challan') {
            const updated = currentChallanIds.filter(id => id !== idToRemove);
            selectedDocument.current = { ...selectedDocument.current, challan: updated };
            setValue('challanIds', updated, { shouldValidate: true, shouldDirty: true });
            if (updated.length === 0) setValue('hasChallan', false, { shouldValidate: true });
        } else if (key === 'purchaseOrder') {
            const updated = currentPoIds.filter(id => id !== idToRemove);
            selectedDocument.current = { ...selectedDocument.current, purchaseOrder: updated };
            setValue('poIds', updated, { shouldValidate: true, shouldDirty: true });
            if (updated.length === 0) setValue('hasPo', false, { shouldValidate: true });
        } else if (key === 'ewayBill') {
            const updated = currentEwayBillIds.filter(id => id !== idToRemove);
            selectedDocument.current = { ...selectedDocument.current, ewayBill: updated };
            setValue('ewayBillIds', updated, { shouldValidate: true, shouldDirty: true });
            if (updated.length === 0) setValue('hasEwayBill', false, { shouldValidate: true });
        }
    };

    const safeInvoiceId = invoiceId || 0;

    const fetchChallanQuery = useUnmappedInvoiceChallanByInvoiceId(safeInvoiceId, selectedPartyId, {
        enabled: activeModule === 'challan' || currentChallanIds.length > 0
    });
    const fetchPOQuery = useUnmappedPurchaseOrderByInvoiceId(safeInvoiceId, selectedPartyId, {
        enabled: activeModule === 'purchaseOrder' || currentPoIds.length > 0
    });
    const fetchEWBQuery = useUnmappedEwayBillByInvoiceId(safeInvoiceId, {
        enabled: activeModule === 'ewayBill' || currentEwayBillIds.length > 0
    });

    const deleteChallanQuery = useDeleteInvoiceChallan();
    const deletePOQuery = useDeletePurchaseOrder();
    const deleteEWBQuery = useDeleteEwayBill();

    const fetchModuleFun = (module) => {
        const fetchDocument = () => {
            switch (module) {
                case "challan": return fetchChallanQuery;
                case "purchaseOrder": return fetchPOQuery;
                case "ewayBill": return fetchEWBQuery;
                default:
                    return { data: [], isLoading: false, refetch: () => { } };
            }
        };

        const deleteDocument = () => {
            switch (module) {
                case "challan": return deleteChallanQuery;
                case "purchaseOrder": return deletePOQuery;
                case "ewayBill": return deleteEWBQuery;
                default:
                    return { isSuccess: false, mutate: () => { } };
            }
        };

        return {
            fetchDocument,
            deleteDocument
        };
    };

    const openModule = (key) => {
        setActiveModule(key);
    };

    const closeModule = () => {
        if (activeModule) {
            const flagKey = moduleToFlagKey[activeModule];
            const currentIds = selectedDocument.current[activeModule] || [];
            if (flagKey) {
                setValue(flagKey, currentIds.length > 0, { shouldValidate: true });
            }
        }
        setActiveModule(null);
    };

    const [docNameMap, setDocNameMap] = useState({});

    const registerDocumentLabel = useCallback((key, id, label) => {
        if (!key || !id || !label) return;
        setDocNameMap(prev => {
            const mapKey = `${key}-${id}`;
            if (prev[mapKey] === label) return prev;
            return { ...prev, [mapKey]: label };
        });
    }, []);

    // Keep ref, label map, and form fields synchronized when linking documents outside the modal (e.g. ?fromPoId=...)
    const syncLinkedDocuments = useCallback((key, ids = [], items = []) => {
        const formKey = moduleToFormKey[key];
        const flagKey = moduleToFlagKey[key];
        const normalizedIds = (Array.isArray(ids) ? ids : []).map(Number).filter(Boolean);

        if (Array.isArray(items) && items.length > 0) {
            setDocNameMap(prev => {
                const updated = { ...prev };
                items.forEach(item => {
                    const itemId = Number(item.id || item.documentId);
                    const docNumber = item.documentNo || item.label;
                    if (itemId && docNumber) {
                        updated[`${key}-${itemId}`] = docNumber;
                    }
                });
                return updated;
            });
        }

        selectedDocument.current = {
            ...selectedDocument.current,
            [key]: normalizedIds
        };

        if (formKey) {
            setValue(formKey, normalizedIds, { shouldValidate: true, shouldDirty: true });
            if (flagKey) {
                setValue(flagKey, normalizedIds.length > 0, { shouldValidate: true, shouldDirty: true });
            }
        }
    }, [setValue]);

    const updateModuleData = (key, arr) => {
        setModuleData(prev => ({ ...prev, [key]: arr }));
    };

    const submitModule = (key, selectedIds = [], selectedItems = []) => {
        const formKey = moduleToFormKey[key];
        const flagKey = moduleToFlagKey[key];

        // Store human-readable document numbers in map
        if (Array.isArray(selectedItems) && selectedItems.length > 0) {
            setDocNameMap(prev => {
                const updated = { ...prev };
                selectedItems.forEach(item => {
                    const docNumber = item.documentNo || (item.text ? item.text.split(' - ')[0] : null);
                    if (item.id && docNumber) {
                        updated[`${key}-${item.id}`] = docNumber;
                    }
                });
                return updated;
            });
        }

        selectedDocument.current = {
            ...selectedDocument.current,
            [key]: selectedIds
        };

        if (formKey) {
            setValue(formKey, selectedIds, { shouldValidate: true, shouldDirty: true });
            if (flagKey) {
                setValue(flagKey, selectedIds.length > 0, { shouldValidate: true, shouldDirty: true });
            }
        }

        if (typeof onModuleConfirm === 'function') {
            onModuleConfirm(key, selectedIds, selectedItems);
        }

        closeModule();
    };

    const getDocumentLabel = (key, id) => {
        if (docNameMap[`${key}-${id}`]) {
            return docNameMap[`${key}-${id}`];
        }

        const list = key === 'challan' ? fetchChallanQuery.data :
                     key === 'purchaseOrder' ? fetchPOQuery.data :
                     key === 'ewayBill' ? fetchEWBQuery.data : [];

        const match = list?.find(item => item.documentId === id);
        if (match && match.documentNo) {
            return match.documentNo;
        }

        // Generic friendly fallback without exposing database IDs
        const title = key === 'challan' ? 'Challan' : key === 'purchaseOrder' ? 'PO' : 'E-Way';
        return `${title} Doc`;
    };

    return {
        isLoading,
        moduleData: moduleData[activeModule] || [],
        activeModule,
        fetchModuleFun,
        openModule,
        closeModule,
        updateModuleData,
        submitModule,
        syncLinkedDocuments,
        registerDocumentLabel,
        getDocumentLabel,
        activeSelectedIds,
        handleRemoveLinkedDoc,
        currentChallanIds,
        currentPoIds,
        currentEwayBillIds
    };
}
