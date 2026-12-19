import { useEffect, useMemo, useRef } from "react";
import { useSelector } from "react-redux";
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

/**
 * Resolves the active firm from Redux (with localStorage fallback)
 * and fetches the firm's settings document.
 */
export const useActiveFirmSettings = () => {
    const { activeFirm, activeBranch } = useSelector((state) => state.firmReducer || state.firm || {});

    const resolvedActiveFirm = useMemo(() => {
        if (activeFirm) return activeFirm;
        try {
            const saved = localStorage.getItem("activeFirm");
            return saved ? JSON.parse(saved) : null;
        } catch {
            return null;
        }
    }, [activeFirm]);

    const rawFirmId = resolvedActiveFirm?.id ?? resolvedActiveFirm?.firm_id;
    const firmId = rawFirmId && rawFirmId !== "all" ? Number(rawFirmId) : null;

    const queryResult = useGetSettings(firmId);

    return {
        activeFirm: resolvedActiveFirm,
        activeBranch,
        firmId,
        firmSettings: queryResult.data,
        isLoading: queryResult.isLoading,
        isError: queryResult.isError,
        error: queryResult.error,
        refetch: queryResult.refetch
    };
};

/**
 * Hydrates form defaults from firmSettings exactly once when enabled (e.g. Create mode),
 * preventing background query refetches from overwriting user edits.
 */
export const useHydrateModuleDefaults = ({ enabled = true, defaults, onApply }) => {
    const appliedRef = useRef(false);
    const onApplyRef = useRef(onApply);
    onApplyRef.current = onApply;

    useEffect(() => {
        if (!enabled) {
            appliedRef.current = false;
            return;
        }

        if (defaults && !appliedRef.current) {
            onApplyRef.current?.(defaults);
            appliedRef.current = true;
        }
    }, [enabled, defaults]);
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
