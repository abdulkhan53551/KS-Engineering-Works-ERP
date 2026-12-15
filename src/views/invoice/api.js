import api from "../../lib/axios";
import { requestMethod } from "../../utilities/api/constants";
import { asyncHandler } from "../../utilities/asyncHandler";

// Get invoice pagination
export const getInvoicePagination = asyncHandler(async ({
    page = 1,
    pageSize = 10,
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
}) => {
    const params = { page, pageSize };
    if (search) params.search = search;
    if (trash) params.trash = trash;
    if (paymentStatus) params.paymentStatus = paymentStatus;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (hasEwayBill !== '' && hasEwayBill !== undefined && hasEwayBill !== null) params.hasEwayBill = hasEwayBill;
    if (partyId) params.partyId = partyId;
    if (isOverdue !== '' && isOverdue !== undefined && isOverdue !== null) params.isOverdue = isOverdue;
    if (minAmount !== '' && minAmount !== undefined && minAmount !== null) params.minAmount = minAmount;
    if (maxAmount !== '' && maxAmount !== undefined && maxAmount !== null) params.maxAmount = maxAmount;

    const res = await api.request({
        url: '/invoice/pagination',
        method: requestMethod.GET,
        params
    });

    return res.data;
});

// Get invoice financial KPI summary
export const getInvoiceSummary = asyncHandler(async ({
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
    const params = {};
    if (search) params.search = search;
    if (trash) params.trash = trash;
    if (paymentStatus) params.paymentStatus = paymentStatus;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (hasEwayBill !== '' && hasEwayBill !== undefined && hasEwayBill !== null) params.hasEwayBill = hasEwayBill;
    if (partyId) params.partyId = partyId;
    if (isOverdue !== '' && isOverdue !== undefined && isOverdue !== null) params.isOverdue = isOverdue;
    if (minAmount !== '' && minAmount !== undefined && minAmount !== null) params.minAmount = minAmount;
    if (maxAmount !== '' && maxAmount !== undefined && maxAmount !== null) params.maxAmount = maxAmount;

    const res = await api.request({
        url: '/invoice/summary',
        method: requestMethod.GET,
        params
    });

    return res.data;
});

// Get invoice list
export const getInvoice = asyncHandler(async ({
    page = 1,
    pageSize = 10,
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
}) => {
    const params = { page, pageSize };
    if (search) params.search = search;
    if (trash) params.trash = trash;
    if (paymentStatus) params.paymentStatus = paymentStatus;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (hasEwayBill !== '' && hasEwayBill !== undefined && hasEwayBill !== null) params.hasEwayBill = hasEwayBill;
    if (partyId) params.partyId = partyId;
    if (isOverdue !== '' && isOverdue !== undefined && isOverdue !== null) params.isOverdue = isOverdue;
    if (minAmount !== '' && minAmount !== undefined && minAmount !== null) params.minAmount = minAmount;
    if (maxAmount !== '' && maxAmount !== undefined && maxAmount !== null) params.maxAmount = maxAmount;

    const res = await api.request({
        url: '/invoice',
        method: requestMethod.GET,
        params
    });

    return res.data;
});

// Get invoice by id
export const getInvoiceById = asyncHandler(async (id) => {
    const res = await api.request({
        url: `/invoice/${id}`,
        method: requestMethod.GET
    });

    return res.data;
});

// Create invoice
export const createInvoice = asyncHandler(async (request) => {
    const res = await api.request({
        url: '/invoice',
        method: requestMethod.POST,
        data: request
    });

    return res.data;
});

// Update invoice
export const updateInvoice = asyncHandler(async (id, request) => {
    const res = await api.request({
        url: `/invoice/${id}`,
        method: requestMethod.PATCH,
        data: request
    });

    return res.data;
});

// Delete invoice (Soft delete or Permanent delete)
export const deleteInvoice = asyncHandler(async (id, isPermanentDelete = false) => {
    const res = await api.request({
        url: `/invoice/${id}`,
        method: requestMethod.DELETE,
        params: { isPermanentDelete }
    });
    return res.data;
});

// Restore invoice from trash
export const restoreInvoice = asyncHandler(async (id) => {
    const res = await api.request({
        url: `/invoice/${id}/restore`,
        method: requestMethod.PATCH
    });
    return res.data;
});

// Cancel invoice
export const cancelInvoice = asyncHandler(async (payload) => {
    const id = (typeof payload === 'object' && payload !== null) ? (payload.id || payload.invoiceId) : payload;
    const cancelReason = (typeof payload === 'object' && payload !== null) ? (payload.cancelReason || '') : '';
    const res = await api.request({
        url: `/invoice/${id}/cancel`,
        method: requestMethod.PATCH,
        data: { cancelReason }
    });
    return res.data;
});

// Bulk delete invoices (Soft delete or Permanent delete)
export const bulkDeleteInvoices = asyncHandler(async ({ ids = [], isPermanentDelete = false }) => {
    const res = await api.request({
        url: '/invoice/bulk-delete',
        method: requestMethod.POST,
        data: { ids, isPermanentDelete }
    });
    return res.data;
});

// Bulk restore invoices from trash
export const bulkRestoreInvoices = asyncHandler(async ({ ids = [] }) => {
    const res = await api.request({
        url: '/invoice/bulk-restore',
        method: requestMethod.PATCH,
        data: { ids }
    });
    return res.data;
});

// Get unmapped invoice challan by invoice id
export const getUnmappedInvoiceChallanByInvoiceId = asyncHandler(async (id, partyId = null) => {
    const safeId = id || 0;
    let url = `/invoice-challan/invoice/${safeId}?includeUnmappedChallans=true`;
    if (partyId) {
        url += `&partyId=${partyId}`;
    }
    const res = await api.request({
        url,
        method: requestMethod.GET
    });

    return res.data;
})

// Get unmapped purchase order by invoice id
export const getUnmappedPurchaseOrderByInvoiceId = asyncHandler(async (id, partyId = null) => {
    const safeId = id || 0;
    let url = `/purchase-order/invoice/${safeId}?includeUnmappedPurchaseOrders=true`;
    if (partyId) {
        url += `&partyId=${partyId}`;
    }
    const res = await api.request({
        url,
        method: requestMethod.GET
    });

    return res.data;
})

// Get unmapped eway bill by invoice id
export const getUnmappedEwayBillByInvoiceId = asyncHandler(async (id) => {
    const safeId = id || 0;
    const res = await api.request({
        url: `/ewaybill/invoice/${safeId}?includeUnmappedEwayBills=true`,
        method: requestMethod.GET
    });

    return res.data;
})

// Download invoice PDF
export const downloadInvoice = asyncHandler(async (id, { signal, onDownloadProgress } = {}) => {
    const invoiceId = (typeof id === 'object' && id !== null) ? (id.invoiceId || id.id) : id;
    try {
        const res = await api.request({
            url: `/invoice/${invoiceId}/pdf`,
            method: requestMethod.GET,
            responseType: "blob",
            timeout: 60000,
            signal,
            onDownloadProgress,
        });

        return {
            data: res.data,
            headers: res.headers,
        };
    } catch (error) {
        if (error.response?.data instanceof Blob) {
            try {
                const text = await error.response.data.text();
                error.response.data = JSON.parse(text);
            } catch {
                // Keep original error if response body is not valid JSON
            }
        }

        throw error;
    }
});

// Get next invoice number
export const getNextInvoiceNumber = asyncHandler(async () => {
    const res = await api.request({
        url: "/invoice/next-invoice-number",
        method: requestMethod.GET,
    });

    return res.data;
});