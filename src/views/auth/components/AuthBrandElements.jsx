import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Row, Col } from 'react-bootstrap';
import Logo, { LogoWatermark } from '../../../components/partials/components/logo';
import { APP_NAME } from '../../../config/branding';
import './AuthBrand.css';

/**
 * 60fps 3D perspective isometric mesh wave canvas (industrial precision aesthetic).
 */
const PrecisionMeshCanvas = () => {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;

        const ctx = canvas.getContext('2d');
        if (!ctx) return undefined;

        const prefersReduced =
            typeof window !== 'undefined' &&
            window.matchMedia &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        let animFrameId = null;
        let width = 0;
        let height = 0;
        let pointerX = 0;
        let pointerY = 0;
        let smoothX = 0;
        let smoothY = 0;

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const rect = canvas.getBoundingClientRect();
            width = rect.width || 600;
            height = rect.height || 800;
            canvas.width = width * dpr;
            canvas.height = height * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };

        const handleMouseMove = (e) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
            pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        };

        const handleMouseLeave = () => {
            pointerX = 0;
            pointerY = 0;
        };

        resize();
        window.addEventListener('resize', resize);
        const parentEl = canvas.parentElement;
        if (parentEl) {
            parentEl.addEventListener('mousemove', handleMouseMove);
            parentEl.addEventListener('mouseleave', handleMouseLeave);
        }

        const COLS = 26;
        const ROWS = 24;
        const projected = Array.from({ length: ROWS }, () => new Array(COLS));

        const render = (timeMs) => {
            const t = timeMs * 0.00085;
            smoothX += (pointerX - smoothX) * 0.04;
            smoothY += (pointerY - smoothY) * 0.04;

            ctx.clearRect(0, 0, width, height);

            const fov = 560;
            const spacing = Math.max(width, 640) * 0.068;
            const centerX = width * 0.5 + smoothX * 24;
            const horizonY = height * 0.52 + smoothY * 14;
            const tiltCos = 0.92;
            const tiltSin = 0.39;

            // Project 3D harmonic surface points
            for (let r = 0; r < ROWS; r++) {
                const zWorld = (r - ROWS * 0.35) * spacing * 0.95 + 280;
                for (let c = 0; c < COLS; c++) {
                    const xWorld = (c - (COLS - 1) / 2) * spacing;
                    const wave1 = Math.sin(c * 0.34 + t * 1.35) * 32;
                    const wave2 = Math.cos(r * 0.38 - t * 1.05) * 26;
                    const wave3 = Math.sin((c + r) * 0.22 + t * 0.8) * 16;
                    const yWorld = 135 + wave1 + wave2 + wave3;

                    // Apply mild pitch tilt
                    const yTilted = yWorld * tiltCos - zWorld * tiltSin * 0.14;
                    const zTilted = zWorld * tiltCos + yWorld * tiltSin;

                    const scale = fov / (fov + zTilted);
                    const sx = centerX + xWorld * scale;
                    const sy = horizonY + yTilted * scale;

                    // Fade smoothly near back horizon and outer edges
                    const depthFade = Math.max(0, Math.min(1, 1 - r / (ROWS - 1)));
                    const edgeFade = Math.max(
                        0,
                        1 - Math.pow(Math.abs(c - (COLS - 1) / 2) / ((COLS - 1) * 0.52), 2.2)
                    );
                    const crest = (wave1 + wave2 + wave3 + 74) / 148;

                    projected[r][c] = {
                        x: sx,
                        y: sy,
                        scale,
                        alpha: depthFade * edgeFade,
                        crest: Math.max(0, Math.min(1, crest))
                    };
                }
            }

            // Draw longitudinal & latitudinal precision mesh lines
            ctx.lineWidth = 0.9;
            for (let r = 0; r < ROWS; r++) {
                for (let c = 0; c < COLS; c++) {
                    const p = projected[r][c];
                    if (p.alpha <= 0.02) continue;

                    if (c < COLS - 1) {
                        const right = projected[r][c + 1];
                        const lineAlpha = Math.min(p.alpha, right.alpha) * (0.12 + p.crest * 0.24);
                        if (lineAlpha > 0.01) {
                            ctx.strokeStyle = `rgba(254, 202, 202, ${lineAlpha.toFixed(3)})`;
                            ctx.beginPath();
                            ctx.moveTo(p.x, p.y);
                            ctx.lineTo(right.x, right.y);
                            ctx.stroke();
                        }
                    }

                    if (r < ROWS - 1) {
                        const front = projected[r + 1][c];
                        const lineAlpha = Math.min(p.alpha, front.alpha) * (0.10 + p.crest * 0.20);
                        if (lineAlpha > 0.01) {
                            ctx.strokeStyle = `rgba(248, 113, 113, ${lineAlpha.toFixed(3)})`;
                            ctx.beginPath();
                            ctx.moveTo(p.x, p.y);
                            ctx.lineTo(front.x, front.y);
                            ctx.stroke();
                        }
                    }
                }
            }

            // Draw crisp nodes on wave crests
            for (let r = 0; r < ROWS; r++) {
                for (let c = 0; c < COLS; c++) {
                    const p = projected[r][c];
                    if (p.alpha <= 0.04) continue;
                    const nodeAlpha = p.alpha * (0.22 + p.crest * 0.68);
                    const radius = (0.9 + p.crest * 1.15) * Math.min(1.2, p.scale * 1.15);

                    ctx.fillStyle =
                        p.crest > 0.82
                            ? `rgba(255, 255, 255, ${nodeAlpha.toFixed(3)})`
                            : `rgba(254, 202, 202, ${nodeAlpha.toFixed(3)})`;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            if (!prefersReduced) {
                animFrameId = window.requestAnimationFrame(render);
            }
        };

        render(0);

        return () => {
            window.removeEventListener('resize', resize);
            if (parentEl) {
                parentEl.removeEventListener('mousemove', handleMouseMove);
                parentEl.removeEventListener('mouseleave', handleMouseLeave);
            }
            if (animFrameId !== null) {
                window.cancelAnimationFrame(animFrameId);
            }
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none'
            }}
            aria-hidden="true"
        />
    );
};

/**
 * Right/Left visual panel showcasing the 3D isometric wave field and quiet brand identity.
 */
export const AuthVisualPanel = () => (
    <Col md="6" className="d-none d-md-flex p-0 ks-auth-visual">
        <PrecisionMeshCanvas />

        {/* Soft bottom vignette so foreground brand lockup stays effortless to read */}
        <div
            style={{
                position: 'absolute',
                inset: 0,
                background:
                    'linear-gradient(180deg, rgba(10, 3, 5, 0.35) 0%, rgba(10, 3, 5, 0.05) 50%, rgba(10, 3, 5, 0.78) 100%)',
                pointerEvents: 'none'
            }}
        />

        {/* Minimal Executive Brand Anchor positioned cleanly above the 3D horizon */}
        <div
            className="position-relative text-center px-4"
            style={{ zIndex: 2, marginTop: '-16vh' }}
        >
            <div className="ks-emblem-halo mb-3">
                <div className="ks-emblem-core">
                    <Logo
                        width={32}
                        height={32}
                        color="#ffffff"
                        style={{ filter: 'drop-shadow(0 2px 8px rgba(15, 23, 42, 0.35))' }}
                    />
                </div>
            </div>

            <h2
                className="text-white mb-1"
                style={{
                    fontSize: '1.55rem',
                    fontWeight: 600,
                    letterSpacing: '-0.025em'
                }}
            >
                K.S. Engineering Works
            </h2>
            <p
                className="mb-0"
                style={{
                    fontSize: '0.86rem',
                    color: 'rgba(254, 226, 226, 0.80)',
                    letterSpacing: '0.01em'
                }}
            >
                {APP_NAME} &bull; Precision Manufacturing &amp; GST Operations
            </p>
        </div>
    </Col>
);

/**
 * Balanced 50/50 split authentication layout combining crisp enterprise form controls
 * with the 3D isometric precision wave canvas.
 */
export const AuthLayoutShell = ({
    title,
    subtitle,
    maxWidth = '400px',
    brandHref = '/sign-in',
    visualPosition = 'right',
    children
}) => {
    const formColumn = (
        <Col
            md="6"
            className="position-relative d-flex flex-column justify-content-center align-items-center px-4 py-5 bg-white"
            style={{ minHeight: '100vh' }}
        >
            {/* Subtle corner KS monogram watermark */}
            <div
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    pointerEvents: 'none',
                    userSelect: 'none'
                }}
            >
                <LogoWatermark width={190} height={190} opacity={0.035} color="#0f172a" />
            </div>

            <div className="position-relative w-100" style={{ maxWidth, zIndex: 1 }}>
                {/* Clean Horizontal Brand Lockup */}
                <Link
                    to={brandHref}
                    className="d-inline-flex align-items-center text-decoration-none mb-4"
                >
                    <Logo width={28} height={28} />
                    <span
                        className="ms-2 fw-bold"
                        style={{
                            fontSize: '1.1rem',
                            letterSpacing: '-0.025em',
                            color: '#0f172a',
                            lineHeight: 1
                        }}
                    >
                        {APP_NAME}
                    </span>
                </Link>

                {(title || subtitle) && (
                    <div className="mb-4">
                        {title && (
                            <h1
                                className="mb-1"
                                style={{
                                    fontSize: '1.55rem',
                                    fontWeight: 700,
                                    letterSpacing: '-0.025em',
                                    color: '#0f172a',
                                    lineHeight: 1.25
                                }}
                            >
                                {title}
                            </h1>
                        )}
                        {subtitle && (
                            <p className="mb-0" style={{ fontSize: '0.88rem', color: '#64748b' }}>
                                {subtitle}
                            </p>
                        )}
                    </div>
                )}

                {children}
            </div>
        </Col>
    );

    return (
        <section className="ks-auth-shell">
            <Row className="m-0 min-vh-100">
                {visualPosition === 'left' ? (
                    <>
                        <AuthVisualPanel />
                        {formColumn}
                    </>
                ) : (
                    <>
                        {formColumn}
                        <AuthVisualPanel />
                    </>
                )}
            </Row>
        </section>
    );
};
