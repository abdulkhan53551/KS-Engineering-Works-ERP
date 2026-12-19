import api from "../../lib/axios";
import { requestMethod } from "../../utilities/api/constants";
import { asyncHandler } from "../../utilities/asyncHandler";

// Fetch firm settings
export const getFirmSettingsApi = asyncHandler(async (firmId) => {
    const res = await api.request({
        url: '/settings',
        method: requestMethod.GET,
        params: firmId ? { firmId } : undefined
    });
    return res.data;
});

// Update firm settings
export const updateFirmSettingsApi = asyncHandler(async ({ firmId, settings }) => {
    const res = await api.request({
        url: '/settings',
        method: requestMethod.PUT,
        data: { firmId, settings }
    });
    return res.data;
});
