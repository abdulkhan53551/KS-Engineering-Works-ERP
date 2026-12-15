import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    bulkDeleteInvoices,
    bulkRestoreInvoices,
    createInvoice,
    deleteInvoice,
    downloadInvoice,
    getInvoice,
    getInvoiceById,
    getInvoicePagination,
    getInvoiceSummary,
    getNextInvoiceNumber,
    getUnmappedEwayBillByInvoiceId,
    getUnmappedInvoiceChallanByInvoiceId,
    getUnmappedPurchaseOrderByInvoiceId,
    restoreInvoice,
    cancelInvoice,
    updateInvoice
} from "../api";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import { clearLoading } from "../../../store/uiModal.slice";
import { useDispatch } from "react-redux";
import { useUIManager } from "../../../contexts/UIManagerContext";
import { useDownloadManager } from "../../../contexts/DownloadManagerContext";
import { useCallback } from "react";

// Get invoice pagination
export const useInvoicePagination = ({
    page,
    pageSize,
    search,
    trash = false,
    paymentStatus = '',
    startDate = '',
    endDate = '',
    hasEwayBill = '',
    partyId = '',
    isOverdue = '',
    minAmount = '',
    maxAmount = ''
}) => {
    return useQuery({
        queryKey: ["invoicePagination", page, pageSize, search, trash, paymentStatus, startDate, endDate, hasEwayBill, partyId, isOverdue, minAmount, maxAmount],
        queryFn: () => getInvoicePagination({ page, pageSize, search, trash, paymentStatus, startDate, endDate, hasEwayBill, partyId, isOverdue, minAmount, maxAmount }),
        keepPreviousData: true,
        staleTime: 30 * 1000, // 30s fresh cache prevents redundant window refocus refetches
        select: (result) => {
            const pagination = result?.data?.pagination ?? {};
            const total = pagination.total ?? 0;
            const totalPages = pagination.totalPages ?? (total > 0 && pageSize ? Math.ceil(total / pageSize) : 1);

            const pageStart = total === 0 ? 0 : (page - 1) * pageSize + 1;
            const pageEnd = Math.min(page * pageSize, total);

            return {
                ...pagination,
                totalPages,
                pageStart,
                pageEnd
            };
        }
    });
};

// Get invoice financial KPI summary (database-wide, all pages matching active filters)
export const useInvoiceSummary = ({
    search = '',
    trash = false,
    paymentStatus = '',
    startDate = '',
    endDate = '',
    hasEwayBill = '',
    partyId = '',
    isOverdue = '',
    minAmount = '',
    maxAmount = ''
} = {}) => {
    return useQuery({
        queryKey: ["invoiceSummary", search, trash, paymentStatus, startDate, endDate, hasEwayBill, partyId, isOverdue, minAmount, maxAmount],
        queryFn: () => getInvoiceSummary({ search, trash, paymentStatus, startDate, endDate, hasEwayBill, partyId, isOverdue, minAmount, maxAmount }),
        keepPreviousData: true,
        staleTime: 30 * 1000,
        select: (result) => result?.data ?? {
            totalInvoiced: 0,
            totalPaid: 0,
            totalBalance: 0,
            fullyPaidCount: 0,
            partialCount: 0,
            unpaidCount: 0,
            totalCount: 0
        }
    });
};

// Get invoice
export const useInvoice = ({
    page,
    pageSize,
    search,
    trash = false,
    paymentStatus = '',
    startDate = '',
    endDate = '',
    hasEwayBill = '',
    partyId = '',
    isOverdue = '',
    minAmount = '',
    maxAmount = ''
}) => {
    return useQuery({
        queryKey: ["invoiceList", page, pageSize, search, trash, paymentStatus, startDate, endDate, hasEwayBill, partyId, isOverdue, minAmount, maxAmount],
        queryFn: () => getInvoice({ page, pageSize, search, trash, paymentStatus, startDate, endDate, hasEwayBill, partyId, isOverdue, minAmount, maxAmount }),
        keepPreviousData: true,
        staleTime: 30 * 1000, // 30s fresh cache prevents redundant window refocus refetches
        select: (result) => {
            const paymentStatusColor = {
                PENDING: 'bg-warning',
                PAID: 'bg-success',
                PARTIAL: 'bg-info',
                FAILED: 'bg-danger',
                CANCELLED: 'bg-secondary',
                REFUNDED: 'bg-primary',
                UNPAID: 'bg-warning',
                OVERDUE: 'bg-danger'
            };

            const data = result?.data?.map(item => {
                const code = (item.paymentStatusCode || item.paymentStatus || '').toUpperCase();
                return {
                    ...item,
                    color: paymentStatusColor[code] ?? 'bg-secondary'
                };
            }) ?? [];

            return data;
        }
    });
};

// Get invoice by id
export const useInvoiceById = (id = 0) => {
    return useQuery({
        queryKey: ["invoiceById", id],
        queryFn: () => getInvoiceById(id),
        enabled: !!id,
        select: (result) => {
            const data = result?.data ?? {};

            // Inspect invoice contacts array if returned by backend
            const contactsList = Array.isArray(data.invoice_contacts)
                ? data.invoice_contacts
                : (Array.isArray(data.invoiceContacts) ? data.invoiceContacts : (Array.isArray(data.contacts) ? data.contacts : []));

            const billingContact = contactsList.find(c =>
                String(c.type || c.contactType || '').toUpperCase() === 'BILLING' || c.isBilling === true
            ) || {};

            const shippingContact = contactsList.find(c =>
                String(c.type || c.contactType || '').toUpperCase() === 'SHIPPING' || c.isShipping === true
            ) || {};

            const rawBilling = (typeof data.billingAddress === 'object' && data.billingAddress !== null) ? data.billingAddress : {};
            const rawShipping = (typeof data.shippingAddress === 'object' && data.shippingAddress !== null) ? data.shippingAddress : {};

            const billingBranchName = data.billing_branch_name || data.billingBranchName || rawBilling.branchName || rawBilling.branch_name || billingContact.branch_name || billingContact.branchName || "";
            const billingGstin = data.billing_gstin || data.billingGstin || rawBilling.gstin || billingContact.gstin || "";

            const shippingBranchName = data.shipping_branch_name || data.shippingBranchName || rawShipping.branchName || rawShipping.branch_name || shippingContact.branch_name || shippingContact.branchName || "";
            const shippingGstin = data.shipping_gstin || data.shippingGstin || rawShipping.gstin || shippingContact.gstin || "";

            const invoiceData = {
                ...result?.data,
                // Normalized root-level branch snapshot names for easy access
                billing_branch_name: billingBranchName,
                shipping_branch_name: shippingBranchName,
                billing_gstin: billingGstin,
                shipping_gstin: shippingGstin,

                billingAddress: {
                    ...rawBilling,
                    id: data.billingId ?? rawBilling.id ?? billingContact.id,
                    branchName: billingBranchName,
                    gstin: billingGstin,
                    email: data.billingEmail ?? rawBilling.email ?? billingContact.email,
                    phoneNumber: data.billingPhoneNumber ?? rawBilling.phoneNumber ?? rawBilling.mobile ?? billingContact.phoneNumber ?? billingContact.mobile,
                    website: data.billingWebsite ?? rawBilling.website ?? billingContact.website,
                    addressLine1: typeof data.billingAddress === 'string'
                        ? data.billingAddress
                        : (rawBilling.addressLine1 || rawBilling.address || billingContact.address || billingContact.addressLine1 || ""),
                    cityId: data.billingCityId ?? rawBilling.cityId ?? rawBilling.city_id ?? billingContact.cityId ?? billingContact.city_id,
                    stateId: data.billingStateId ?? rawBilling.stateId ?? rawBilling.state_id ?? billingContact.stateId ?? billingContact.state_id,
                    pincode: data.billingPincode ?? rawBilling.pincode ?? billingContact.pincode
                },
                shippingAddress: {
                    ...rawShipping,
                    id: data.shippingId ?? rawShipping.id ?? shippingContact.id,
                    branchName: shippingBranchName,
                    gstin: shippingGstin,
                    email: data.shippingEmail ?? rawShipping.email ?? shippingContact.email,
                    phoneNumber: data.shippingPhoneNumber ?? rawShipping.phoneNumber ?? rawShipping.mobile ?? shippingContact.phoneNumber ?? shippingContact.mobile,
                    addressLine1: typeof data.shippingAddress === 'string'
                        ? data.shippingAddress
                        : (rawShipping.addressLine1 || rawShipping.address || shippingContact.address || shippingContact.addressLine1 || ""),
                    cityId: data.shippingCityId ?? rawShipping.cityId ?? rawShipping.city_id ?? shippingContact.cityId ?? shippingContact.city_id,
                    stateId: data.shippingStateId ?? rawShipping.stateId ?? rawShipping.state_id ?? shippingContact.stateId ?? shippingContact.state_id,
                    pincode: data.shippingPincode ?? rawShipping.pincode ?? shippingContact.pincode
                }
            };

            return invoiceData;
        }
    });
};

// Create invoice
export const useCreateInvoice = (options = {}) => {
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: ["createInvoice"],
        mutationFn: createInvoice,
        onSuccess: (res, variables) => {
            if (res.success) {
                const id = res.data?.id;
                toast.success(res.message || "Invoice created successfully.");
                queryClient.invalidateQueries({ queryKey: ['invoiceList'] });
                queryClient.invalidateQueries({ queryKey: ['invoicePagination'] });
                queryClient.invalidateQueries({ queryKey: ['invoiceChallanList'] });
                queryClient.invalidateQueries({ queryKey: ['purchaseOrderList'] });
                queryClient.invalidateQueries({ queryKey: ['ewayBillList'] });

                if (typeof options.onSuccess === 'function') {
                    options.onSuccess(res, variables);
                } else {
                    navigate(`/sales/invoice/${id}/edit`, { replace: true });
                }
            }
        },
        onError: (err) => {
            const message = err?.response?.data?.message || err?.message || "Failed to create invoice.";
            toast.error(message);
            if (typeof options.onError === 'function') {
                options.onError(err);
            }
        }
    });
};

// Update invoice
export const useUpdateInvoice = (id, options = {}) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: ["updateInvoice", id],
        mutationFn: (data) => updateInvoice(id, data),
        onSuccess: (res, variables) => {
            if (res.success) {
                toast.success(res.message || "Invoice updated successfully.");
                queryClient.invalidateQueries({ queryKey: ['invoiceList'] });
                queryClient.invalidateQueries({ queryKey: ['invoicePagination'] });
                queryClient.invalidateQueries({ queryKey: ['invoiceById'] });
                queryClient.invalidateQueries({ queryKey: ['unmappedInvoiceChallan'] });
                queryClient.invalidateQueries({ queryKey: ['unmappedPurchaseOrder'] });
                queryClient.invalidateQueries({ queryKey: ['unmappedEwayBill'] });
                queryClient.invalidateQueries({ queryKey: ['invoiceChallanList'] });
                queryClient.invalidateQueries({ queryKey: ['purchaseOrderList'] });
                queryClient.invalidateQueries({ queryKey: ['ewayBillList'] });

                if (typeof options.onSuccess === 'function') {
                    options.onSuccess(res, variables);
                }
            }
        },
        onError: (err) => {
            const message = err?.response?.data?.message || err?.message || "Failed to update invoice.";
            toast.error(message);
            if (typeof options.onError === 'function') {
                options.onError(err);
            }
        }
    });
};

// Delete invoice (Soft delete or Permanent delete)
export const useDeleteInvoice = () => {
    const queryClient = useQueryClient();
    const dispatch = useDispatch();
    const { closeModal } = useUIManager();

    return useMutation({
        mutationKey: ["deleteInvoice"],
        mutationFn: ({ id, isPermanentDelete = false }) => deleteInvoice(id, isPermanentDelete),
        onSuccess: (res) => {
            dispatch(clearLoading());
            closeModal();
            toast.success(res.message || "Invoice deleted successfully.");
            // Refresh the lists
            queryClient.invalidateQueries({ queryKey: ["invoiceList"] });
            queryClient.invalidateQueries({ queryKey: ["invoicePagination"] });
            queryClient.invalidateQueries({ queryKey: ["invoiceChallanList"] });
            queryClient.invalidateQueries({ queryKey: ["purchaseOrderList"] });
            queryClient.invalidateQueries({ queryKey: ["ewayBillList"] });
        },
        onError: (error) => {
            dispatch(clearLoading());
            closeModal();
            const message =
                error?.response?.data?.message ||
                error?.message ||
                "Something went wrong while deleting";

            toast.error(message);
        }
    });
};

// Restore invoice from trash
export const useRestoreInvoice = () => {
    const queryClient = useQueryClient();
    const dispatch = useDispatch();
    const { closeModal } = useUIManager();

    return useMutation({
        mutationKey: ["restoreInvoice"],
        mutationFn: (id) => restoreInvoice(id),
        onSuccess: (res) => {
            dispatch(clearLoading());
            closeModal();
            toast.success(res.message || "Invoice restored successfully.");
            queryClient.invalidateQueries({ queryKey: ["invoiceList"] });
            queryClient.invalidateQueries({ queryKey: ["invoicePagination"] });
        },
        onError: (error) => {
            dispatch(clearLoading());
            closeModal();
            const message =
                error?.response?.data?.message ||
                error?.message ||
                "Failed to restore invoice.";
            toast.error(message);
        }
    });
};

// Cancel invoice
export const useCancelInvoice = () => {
    const queryClient = useQueryClient();
    const dispatch = useDispatch();
    const { closeModal } = useUIManager();

    return useMutation({
        mutationKey: ["cancelInvoice"],
        mutationFn: (payload) => cancelInvoice(payload),
        onSuccess: (res) => {
            dispatch(clearLoading());
            closeModal();
            toast.success(res.message || "Invoice cancelled successfully.");
            queryClient.invalidateQueries({ queryKey: ["invoiceList"] });
            queryClient.invalidateQueries({ queryKey: ["invoicePagination"] });
            queryClient.invalidateQueries({ queryKey: ["invoiceById"] });
            queryClient.invalidateQueries({ queryKey: ["unmappedInvoiceChallan"] });
            queryClient.invalidateQueries({ queryKey: ["unmappedPurchaseOrder"] });
            queryClient.invalidateQueries({ queryKey: ["unmappedEwayBill"] });
            queryClient.invalidateQueries({ queryKey: ["invoiceChallanList"] });
            queryClient.invalidateQueries({ queryKey: ["purchaseOrderList"] });
            queryClient.invalidateQueries({ queryKey: ["ewayBillList"] });
        },
        onError: (error) => {
            dispatch(clearLoading());
            closeModal();
            const message =
                error?.response?.data?.message ||
                error?.message ||
                "Failed to cancel invoice.";
            toast.error(message);
        }
    });
};

// Bulk delete invoices (Soft delete or Permanent delete)
export const useBulkDeleteInvoices = () => {
    const queryClient = useQueryClient();
    const dispatch = useDispatch();
    const { closeModal } = useUIManager();

    return useMutation({
        mutationKey: ["bulkDeleteInvoices"],
        mutationFn: ({ ids, isPermanentDelete = false }) => bulkDeleteInvoices({ ids, isPermanentDelete }),
        onSuccess: (res) => {
            dispatch(clearLoading());
            closeModal();
            toast.success(res.message || "Selected invoices deleted successfully.");
            queryClient.invalidateQueries({ queryKey: ["invoiceList"] });
            queryClient.invalidateQueries({ queryKey: ["invoicePagination"] });
            queryClient.invalidateQueries({ queryKey: ["invoiceChallanList"] });
            queryClient.invalidateQueries({ queryKey: ["purchaseOrderList"] });
            queryClient.invalidateQueries({ queryKey: ["ewayBillList"] });
        },
        onError: (error) => {
            dispatch(clearLoading());
            closeModal();
            const message =
                error?.response?.data?.message ||
                error?.message ||
                "Failed to delete selected invoices.";
            toast.error(message);
        }
    });
};

// Bulk restore invoices from trash
export const useBulkRestoreInvoices = () => {
    const queryClient = useQueryClient();
    const dispatch = useDispatch();
    const { closeModal } = useUIManager();

    return useMutation({
        mutationKey: ["bulkRestoreInvoices"],
        mutationFn: ({ ids }) => bulkRestoreInvoices({ ids }),
        onSuccess: (res) => {
            dispatch(clearLoading());
            closeModal();
            toast.success(res.message || "Selected invoices restored successfully.");
            queryClient.invalidateQueries({ queryKey: ["invoiceList"] });
            queryClient.invalidateQueries({ queryKey: ["invoicePagination"] });
        },
        onError: (error) => {
            dispatch(clearLoading());
            const message =
                error?.response?.data?.message ||
                error?.message ||
                "Failed to restore selected invoices.";
            toast.error(message);
        }
    });
};

// Get unmapped invoice challan by invoice id (scoped optionally by party)
export const useUnmappedInvoiceChallanByInvoiceId = (id = 0, partyId = null, options = {}) => {
    // If 2nd parameter is options object (backward compatibility)
    const actualPartyId = (typeof partyId === 'object' && partyId !== null) ? null : partyId;
    const actualOptions = (typeof partyId === 'object' && partyId !== null) ? partyId : options;

    return useQuery({
        queryKey: ["unmappedInvoiceChallan", id, actualPartyId],
        queryFn: () => getUnmappedInvoiceChallanByInvoiceId(id, actualPartyId),
        staleTime: 5 * 60 * 1000,
        refetchOnMount: true,
        ...actualOptions,
        select: (result) => {
            const structuredData = result?.data?.map(item => ({
                documentId: item.challanId,
                documentNo: item.challanNo,
                documentDate: item.challanDate,
                isInvoiced: item.isInvoiced,
                invoiceId: item.invoiceId,
                customerName: item.customerName,
                vehicleNo: item.vehicleNo,
                totalQuantity: item.totalQuantity,
            })) ?? [];

            return structuredData;
        }
    });
}

// Get unmapped purchase order by invoice id (scoped optionally by party)
export const useUnmappedPurchaseOrderByInvoiceId = (id = 0, partyId = null, options = {}) => {
    const actualPartyId = (typeof partyId === 'object' && partyId !== null) ? null : partyId;
    const actualOptions = (typeof partyId === 'object' && partyId !== null) ? partyId : options;
    const safeId = id || 0;

    return useQuery({
        queryKey: ["unmappedPurchaseOrder", safeId, actualPartyId],
        queryFn: () => getUnmappedPurchaseOrderByInvoiceId(safeId, actualPartyId),
        staleTime: 5 * 60 * 1000,
        refetchOnMount: true,
        ...actualOptions,
        select: (result) => {
            const structuredData = result?.data?.map(item => ({
                documentId: item.poId,
                documentNo: item.poNo,
                documentDate: item.poDate,
                isInvoiced: item.isInvoiced,
                invoiceId: item.invoiceId,
                customerName: item.customerName,
            })) ?? [];

            return structuredData;
        }
    });
}

// Get unmapped eway bill by invoice id
export const useUnmappedEwayBillByInvoiceId = (id = 0, options = {}) => {
    return useQuery({
        queryKey: ["unmappedEwayBill", id],
        queryFn: () => getUnmappedEwayBillByInvoiceId(id),
        staleTime: 5 * 60 * 1000,
        refetchOnMount: true,
        ...options,
        select: (result) => {
            const structuredData = result?.data?.map(item => ({
                documentId: item.ewayBillId,
                documentNo: item.ewayBillNo,
                documentDate: item.ewayBillDate,
                validUpto: item.validUpto,
                isInvoiced: item.isInvoiced,
                invoiceId: item.invoiceId,
                customerName: item.customerName,
            })) ?? [];

            return structuredData;
        }
    });
}

// Download invoice with interactive floating progress dock
export const useDownloadInvoice = () => {
    const { startDownload, activeKeys, isDownloadingKey } = useDownloadManager();

    const mutate = useCallback((payload) => {
        const invoiceId = (typeof payload === 'object' && payload !== null) ? (payload.invoiceId || payload.id) : payload;
        const fallbackNo = (typeof payload === 'object' && payload !== null) ? payload.invoiceNo : null;
        if (!invoiceId) return Promise.resolve(null);

        const safeNo = fallbackNo ? String(fallbackNo).replace(/[<>:"/\\|?*]/g, '_') : null;
        const fileName = safeNo ? `Invoice_${safeNo}.pdf` : `Invoice_${invoiceId}.pdf`;

        return startDownload({
            key: `invoice-${invoiceId}`,
            fileName,
            fetcher: ({ signal, onDownloadProgress }) =>
                downloadInvoice(invoiceId, { signal, onDownloadProgress })
        }).catch(() => null);
    }, [startDownload]);

    const activeInvoiceKey = activeKeys.find((k) => k.startsWith('invoice-'));
    const downloadingInvoiceId = activeInvoiceKey
        ? Number(activeInvoiceKey.replace('invoice-', '')) || activeInvoiceKey.replace('invoice-', '')
        : null;

    const isInvoiceDownloading = useCallback(
        (invoiceId) => Boolean(invoiceId && isDownloadingKey(`invoice-${invoiceId}`)),
        [isDownloadingKey]
    );

    return {
        mutate,
        mutateAsync: mutate,
        downloadingInvoiceId,
        isInvoiceDownloading
    };
};

// Get next invoice number
export const useGetNextInvoiceNumber = (enabled) => {
    return useQuery({
        queryKey: ["getNextInvoiceNumber"],
        queryFn: getNextInvoiceNumber,
        enabled: enabled,
        staleTime: 0,
        cacheTime: 0,
        gcTime: 0,
        refetchOnMount: "always",
        refetchOnReconnect: true,
        select: (result) => result?.data ?? {},
    });
};