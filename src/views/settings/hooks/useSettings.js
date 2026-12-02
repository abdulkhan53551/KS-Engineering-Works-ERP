import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getFirmSettingsApi, updateFirmSettingsApi } from "../api";
import { toast } from "react-toastify";

export const useGetSettings = (firmId) => {
    return useQuery({
        queryKey: ["firmSettings", firmId],
        queryFn: () => getFirmSettingsApi(firmId),
        select: (res) => res?.data || {},
        enabled: !!firmId,
        staleTime: 5 * 60 * 1000 // 5 minutes
    });
};

export const useUpdateSettings = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: updateFirmSettingsApi,
        onSuccess: (res, variables) => {
            queryClient.invalidateQueries({ queryKey: ["firmSettings", variables.firmId] });
            queryClient.invalidateQueries({ queryKey: ["nextChallanNumber"] });
            queryClient.invalidateQueries({ queryKey: ["nextQuotationNumber"] });
            queryClient.invalidateQueries({ queryKey: ["nextProformaNumber"] });
            queryClient.invalidateQueries({ queryKey: ["getNextInvoiceNumber"] });
            queryClient.invalidateQueries({ queryKey: ["nextReceiptNumber"] });
            queryClient.invalidateQueries({ queryKey: ["nextOutwardPaymentNumber"] });
            toast.success(res?.message || "Settings saved successfully!");
        },
        onError: (err) => {
            toast.error(err?.response?.data?.message || "Failed to save settings.");
        }
    });
};
