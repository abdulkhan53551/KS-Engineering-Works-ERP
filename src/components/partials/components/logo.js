import React, { useId } from 'react';

const KS_LOGO_PATH =
    'm127.57 629.78l0.01-130.04 0.4-76.31 424.5-360.8h179.42l-499.06 465.55zm67.17-629.78v857.78h-158.4v-857.78zm542.01 766.48l-132.15 46.78-407.03-250 94.52-121.97zm2.89 0.07l-449.07 229.31-252.61 4.14 485.93-242.19z';
const KS_CUTOUT_PATH = 'm180.35 535.37l-107.24-75.71 107.24-75.7z';

/**
 * Brand monogram logo for KS Engineering Works (centered SVG with transparent cutout).
 */
const Logo = ({ width = 30, height = 30, className = '', style = {}, opacity = 1, color = '#c62828' }) => {
    const rawId = useId();
    const maskId = `ks-logo-cutout-${rawId.replace(/:/g, '')}`;

    return (
        <svg
            width={width}
            height={height}
            viewBox="-112 -20 1000 1040"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
            style={{ flexShrink: 0, display: 'inline-block', ...style }}
            aria-label="KS Engineering Works Logo"
        >
            <defs>
                <mask id={maskId}>
                    <rect x="-112" y="-20" width="1000" height="1040" fill="#ffffff" />
                    <path d={KS_CUTOUT_PATH} fill="#000000" />
                </mask>
            </defs>
            <g opacity={opacity}>
                <path fill={color} mask={`url(#${maskId})`} d={KS_LOGO_PATH} />
            </g>
        </svg>
    );
};

/**
 * Subtle corner background watermark using the KS Engineering Works monogram.
 */
export const LogoWatermark = ({ width = 180, height = 180, opacity = 0.03, color = '#0f172a', style = {} }) => (
    <Logo
        width={width}
        height={height}
        opacity={opacity}
        color={color}
        style={{
            pointerEvents: 'none',
            userSelect: 'none',
            transform: 'translate(-24px, -24px)',
            ...style
        }}
    />
);

export default Logo;
