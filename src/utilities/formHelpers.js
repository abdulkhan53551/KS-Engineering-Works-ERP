/**
 * Reusable React input handlers that auto-select all text on focus or click
 * for fast keyboard entry in numeric and line-item table inputs.
 */
export const selectOnFocusProps = {
    onFocus: (e) => e.target?.select?.(),
    onClick: (e) => e.target?.select?.(),
};
