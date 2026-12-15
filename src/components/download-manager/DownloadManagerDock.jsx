import React, { useState, useEffect, useRef } from 'react';
import {
    FaFilePdf,
    FaCheck,
    FaCheckCircle,
    FaExclamationCircle,
    FaExclamation,
    FaBan,
    FaChevronDown,
    FaTimes,
    FaExternalLinkAlt,
    FaDownload,
    FaRedoAlt
} from 'react-icons/fa';
import './downloadManager.scss';

const formatBytes = (bytes) => {
    if (!bytes || bytes <= 0) return '0 KB';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDuration = (ms) => {
    if (!ms || ms < 1000) return '<1s';
    return `${(ms / 1000).toFixed(1)}s`;
};

const formatSpeed = (bps) => {
    if (!bps || bps <= 0) return '';
    if (bps < 1024 * 1024) return `${Math.round(bps / 1024)} KB/s`;
    return `${(bps / (1024 * 1024)).toFixed(1)} MB/s`;
};

const DownloadManagerDock = ({
    tasks = [],
    onCancelTask,
    onRetryTask,
    onOpenPreview,
    onSaveAgain,
    onRemoveTask,
    onClearFinished,
    onDismissAll,
    onCancelAll
}) => {
    const [isHovered, setIsHovered] = useState(false);
    const [isPinned, setIsPinned] = useState(false);
    const [confirmingClose, setConfirmingClose] = useState(false);
    const [peekState, setPeekState] = useState(null); // { text, cta, taskId }

    const dockRef = useRef(null);
    const hoverOpenTimerRef = useRef(null);
    const hoverCloseTimerRef = useRef(null);
    const peekTimerRef = useRef(null);
    const autoFadeTimerRef = useRef(null);
    const prevTasksSnapshotRef = useRef([]);

    const activeTasks = tasks.filter(
        (t) => t.status === 'preparing' || t.status === 'downloading'
    );
    const activeCount = activeTasks.length;
    const completedCount = tasks.filter((t) => t.status === 'completed').length;
    const errorCount = tasks.filter((t) => t.status === 'error').length;
    const finishedCount = tasks.length - activeCount;

    const overallProgress = tasks.length > 0
        ? Math.round(
            tasks.reduce((sum, t) => sum + (t.status === 'completed' ? 100 : (t.progress || 0)), 0) /
            tasks.length
        )
        : 0;

    const isExpanded = isHovered || isPinned || confirmingClose;

    // Reset local UI flags when queue clears
    useEffect(() => {
        if (tasks.length === 0) {
            setIsHovered(false);
            setIsPinned(false);
            setConfirmingClose(false);
            setPeekState(null);
        }
    }, [tasks.length]);

    // Detect newly started tasks, newly completed tasks, and failures
    useEffect(() => {
        const prevMap = new Map(prevTasksSnapshotRef.current.map((t) => [t.id, t]));
        let hasNewError = false;
        let newlyStarted = null;
        let newlyCompleted = null;

        tasks.forEach((task) => {
            const prev = prevMap.get(task.id);
            if (!prev) {
                newlyStarted = task;
            } else {
                if (prev.status !== 'error' && task.status === 'error') {
                    hasNewError = true;
                }
                if (prev.status !== 'completed' && task.status === 'completed') {
                    newlyCompleted = task;
                }
            }
        });

        prevTasksSnapshotRef.current = tasks.map((t) => ({ id: t.id, status: t.status }));

        if (hasNewError) {
            setIsPinned(true);
            setPeekState(null);
            return;
        }

        if (newlyStarted && !isExpanded) {
            if (peekTimerRef.current) clearTimeout(peekTimerRef.current);
            setPeekState({ text: `Preparing ${newlyStarted.fileName}`, cta: null, taskId: newlyStarted.id });
            peekTimerRef.current = setTimeout(() => setPeekState(null), 1600);
        } else if (newlyCompleted && !isExpanded) {
            if (peekTimerRef.current) clearTimeout(peekTimerRef.current);
            setPeekState({ text: `${newlyCompleted.fileName} ready`, cta: 'Open', taskId: newlyCompleted.id });
            peekTimerRef.current = setTimeout(() => setPeekState(null), 3200);
        }
    }, [tasks, isExpanded]);

    // Auto-clear completed downloads gracefully after 10s when unfocused & error-free
    useEffect(() => {
        if (autoFadeTimerRef.current) {
            clearTimeout(autoFadeTimerRef.current);
            autoFadeTimerRef.current = null;
        }

        const allDoneWithoutError =
            tasks.length > 0 && activeCount === 0 && errorCount === 0 && !isHovered && !isPinned && !confirmingClose;

        if (allDoneWithoutError) {
            autoFadeTimerRef.current = setTimeout(() => {
                onDismissAll();
            }, 10000);
        }

        return () => {
            if (autoFadeTimerRef.current) clearTimeout(autoFadeTimerRef.current);
        };
    }, [tasks.length, activeCount, errorCount, isHovered, isPinned, confirmingClose, onDismissAll]);

    // Collapse back to circular orb when clicking outside pinned card
    useEffect(() => {
        if (!isPinned || confirmingClose) return undefined;

        const handleOutsideMouseDown = (e) => {
            if (dockRef.current && !dockRef.current.contains(e.target)) {
                setIsPinned(false);
            }
        };

        document.addEventListener('mousedown', handleOutsideMouseDown);
        return () => document.removeEventListener('mousedown', handleOutsideMouseDown);
    }, [isPinned, confirmingClose]);

    // Cleanup timers on unmount
    useEffect(() => {
        return () => {
            if (hoverOpenTimerRef.current) clearTimeout(hoverOpenTimerRef.current);
            if (hoverCloseTimerRef.current) clearTimeout(hoverCloseTimerRef.current);
            if (peekTimerRef.current) clearTimeout(peekTimerRef.current);
            if (autoFadeTimerRef.current) clearTimeout(autoFadeTimerRef.current);
        };
    }, []);

    if (!tasks.length) return null;

    const handleMouseEnter = () => {
        if (hoverCloseTimerRef.current) {
            clearTimeout(hoverCloseTimerRef.current);
            hoverCloseTimerRef.current = null;
        }
        if (!isHovered) {
            hoverOpenTimerRef.current = setTimeout(() => {
                setIsHovered(true);
                setPeekState(null);
            }, 90);
        }
    };

    const handleMouseLeave = () => {
        if (hoverOpenTimerRef.current) {
            clearTimeout(hoverOpenTimerRef.current);
            hoverOpenTimerRef.current = null;
        }
        hoverCloseTimerRef.current = setTimeout(() => {
            setIsHovered(false);
        }, 350);
    };

    const handleOrbClick = () => {
        setPeekState(null);
        setIsPinned(true);
    };

    const handleCollapseClick = (e) => {
        e.stopPropagation();
        setConfirmingClose(false);
        setIsPinned(false);
        setIsHovered(false);
    };

    const handleCloseClick = (e) => {
        e.stopPropagation();
        if (activeCount > 0) {
            setConfirmingClose(true);
            setIsPinned(true);
        } else {
            setConfirmingClose(false);
            onDismissAll();
        }
    };

    let headerText = '';
    if (activeCount > 0) {
        headerText = activeCount === 1 ? 'Preparing PDF Download' : `Processing ${activeCount} PDFs`;
    } else if (errorCount > 0 && completedCount === 0) {
        headerText = errorCount === 1 ? '1 download failed' : `${errorCount} downloads failed`;
    } else if (completedCount > 0) {
        headerText = completedCount === 1 ? '1 download complete' : `${completedCount} downloads complete`;
    } else {
        headerText = 'Downloads cancelled';
    }

    // Compact Circular Orb geometry (56px)
    const orbSize = 56;
    const orbRadius = 24;
    const orbCircumference = 2 * Math.PI * orbRadius;
    const orbOffset = orbCircumference - (overallProgress / 100) * orbCircumference;

    return (
        <div
            ref={dockRef}
            className="dm-dock-anchor"
            role="region"
            aria-label="PDF Download Manager"
            aria-live="polite"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
        >
            {/* MODE 1: Unfocused Compact Circular Progress Orb */}
            {!isExpanded && (
                <div className="dm-orb-shell">
                    {peekState && (
                        <div
                            className="dm-peek-pill"
                            onClick={() => {
                                if (peekState.cta === 'Open' && peekState.taskId) {
                                    onOpenPreview(peekState.taskId);
                                } else {
                                    handleOrbClick();
                                }
                            }}
                        >
                            <span className="dm-peek-text">{peekState.text}</span>
                            {peekState.cta && <span className="dm-peek-cta">{peekState.cta}</span>}
                        </div>
                    )}

                    <button
                        type="button"
                        className="dm-orb-btn"
                        onClick={handleOrbClick}
                        title={`${headerText} (${overallProgress}%) — Click or hover for details`}
                        aria-label={`${headerText} ${overallProgress}%`}
                    >
                        <svg className="dm-orb-svg" width={orbSize} height={orbSize} viewBox={`0 0 ${orbSize} ${orbSize}`}>
                            <circle className="dm-orb-track" cx={orbSize / 2} cy={orbSize / 2} r={orbRadius} />
                            <circle
                                className={`dm-orb-progress ${
                                    activeCount === 0 && errorCount > 0
                                        ? 'is-error'
                                        : activeCount === 0 && completedCount > 0
                                            ? 'is-done'
                                            : ''
                                }`}
                                cx={orbSize / 2}
                                cy={orbSize / 2}
                                r={orbRadius}
                                strokeDasharray={orbCircumference}
                                strokeDashoffset={orbOffset}
                            />
                        </svg>

                        <div className="dm-orb-center">
                            {activeCount > 0 ? (
                                <>
                                    <FaFilePdf className="text-danger" size={14} />
                                    <span className="dm-orb-pct">{overallProgress}%</span>
                                </>
                            ) : errorCount > 0 ? (
                                <FaExclamation className="text-danger" size={16} />
                            ) : completedCount > 0 ? (
                                <FaCheck className="text-success" size={18} />
                            ) : (
                                <FaBan className="text-secondary" size={15} />
                            )}
                        </div>

                        {tasks.length > 1 && (
                            <span className="dm-orb-count-badge">{tasks.length}</span>
                        )}
                    </button>
                </div>
            )}

            {/* MODE 2: Focused Expanded Transfer Card */}
            {isExpanded && (
                <div className="dm-dock-card">
                    <div className="dm-header">
                        <div className="dm-header-left">
                            {activeCount > 0 ? (
                                <span
                                    className="spinner-border spinner-border-sm text-info flex-shrink-0"
                                    role="status"
                                    style={{ width: '14px', height: '14px', borderWidth: '2px' }}
                                />
                            ) : completedCount > 0 && errorCount === 0 ? (
                                <FaCheckCircle className="text-success flex-shrink-0" size={14} />
                            ) : (
                                <FaFilePdf className="text-danger flex-shrink-0" size={14} />
                            )}
                            <span className="dm-header-title">{headerText}</span>
                            {activeCount > 0 ? (
                                <span className="dm-header-badge">{overallProgress}%</span>
                            ) : completedCount > 0 ? (
                                <span className="dm-header-badge is-done">{completedCount}/{tasks.length}</span>
                            ) : null}
                        </div>

                        <div className="dm-header-actions">
                            <button
                                type="button"
                                className="dm-icon-btn"
                                title="Collapse to compact ring"
                                onClick={handleCollapseClick}
                            >
                                <FaChevronDown size={12} />
                            </button>
                            <button
                                type="button"
                                className="dm-icon-btn"
                                title={activeCount > 0 ? 'Cancel & close' : 'Close'}
                                onClick={handleCloseClick}
                            >
                                <FaTimes size={13} />
                            </button>
                        </div>
                    </div>

                    {confirmingClose && activeCount > 0 && (
                        <div className="dm-confirm-strip">
                            <span>Cancel {activeCount} active PDF download{activeCount > 1 ? 's' : ''}?</span>
                            <div className="dm-confirm-actions">
                                <button
                                    type="button"
                                    className="dm-confirm-btn"
                                    onClick={() => setConfirmingClose(false)}
                                >
                                    Keep
                                </button>
                                <button
                                    type="button"
                                    className="dm-confirm-btn is-danger"
                                    onClick={() => {
                                        setConfirmingClose(false);
                                        onCancelAll();
                                    }}
                                >
                                    Cancel all
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="dm-body">
                        {tasks.map((task) => {
                            const isPreparing = task.status === 'preparing';
                            const isDownloading = task.status === 'downloading';
                            const isActive = isPreparing || isDownloading;
                            const isCompleted = task.status === 'completed';
                            const isError = task.status === 'error';
                            const isCancelled = task.status === 'cancelled';

                            let statusText = '';
                            if (isPreparing) {
                                statusText = `${task.elapsedSec || 0}s elapsed`;
                            } else if (isDownloading) {
                                const speedStr = formatSpeed(task.speedBps);
                                const sizeStr = task.totalBytes
                                    ? `${formatBytes(task.loadedBytes)} / ${formatBytes(task.totalBytes)}`
                                    : `${formatBytes(task.loadedBytes)}`;
                                statusText = speedStr ? `${sizeStr} • ${speedStr}` : sizeStr;
                            } else if (isCompleted) {
                                statusText = `Saved • ${formatBytes(task.totalBytes)} • ${formatDuration(task.durationMs)}`;
                            } else if (isCancelled) {
                                statusText = 'Cancelled by user';
                            } else if (isError) {
                                statusText = task.errorMessage || 'Failed to generate PDF';
                            }

                            let badgeClass = 'is-pdf';
                            if (isCompleted) badgeClass = 'is-done';
                            else if (isError) badgeClass = 'is-error';
                            else if (isCancelled) badgeClass = 'is-cancelled';

                            return (
                                <div key={task.id} className="dm-item">
                                    <div className="dm-item-row">
                                        <div className="dm-item-left">
                                            <div className={`dm-file-badge ${badgeClass}`}>
                                                {isCompleted ? (
                                                    <FaCheckCircle />
                                                ) : isError ? (
                                                    <FaExclamationCircle />
                                                ) : isCancelled ? (
                                                    <FaBan />
                                                ) : (
                                                    <FaFilePdf />
                                                )}
                                            </div>

                                            <div className="dm-file-meta">
                                                <div className="dm-file-name" title={task.fileName}>
                                                    {task.fileName}
                                                </div>
                                                <div className="dm-file-subrow">
                                                    {isPreparing && (
                                                        <span className="dm-stage-pill is-preparing">
                                                            <span className="dm-pulse-dot" />
                                                            Rendering PDF
                                                        </span>
                                                    )}
                                                    {isDownloading && (
                                                        <span className="dm-stage-pill is-downloading">
                                                            <span className="dm-pulse-dot" />
                                                            Saving
                                                        </span>
                                                    )}
                                                    <span
                                                        className={`dm-file-status ${isError ? 'is-error' : ''} ${isCompleted ? 'is-done' : ''}`}
                                                        title={statusText}
                                                    >
                                                        {statusText}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="dm-item-right">
                                            {isActive && (
                                                <>
                                                    <span className="dm-pct-pill">{task.progress || 0}%</span>
                                                    <button
                                                        type="button"
                                                        className="dm-cancel-btn"
                                                        title="Cancel download"
                                                        onClick={() => onCancelTask(task.id)}
                                                    >
                                                        <FaTimes />
                                                    </button>
                                                </>
                                            )}

                                            {isCompleted && (
                                                <>
                                                    <button
                                                        type="button"
                                                        className="dm-pill-btn is-primary"
                                                        title="Open PDF in new browser tab"
                                                        onClick={() => onOpenPreview(task.id)}
                                                    >
                                                        <FaExternalLinkAlt size={10} />
                                                        <span>Open</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="dm-action-btn"
                                                        title="Save another copy"
                                                        onClick={() => onSaveAgain(task.id)}
                                                    >
                                                        <FaDownload />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="dm-action-btn"
                                                        title="Dismiss"
                                                        onClick={() => onRemoveTask(task.id)}
                                                    >
                                                        <FaTimes />
                                                    </button>
                                                </>
                                            )}

                                            {(isError || isCancelled) && (
                                                <>
                                                    <button
                                                        type="button"
                                                        className="dm-pill-btn is-retry"
                                                        title="Retry PDF download"
                                                        onClick={() => onRetryTask(task.id)}
                                                    >
                                                        <FaRedoAlt size={10} />
                                                        <span>Retry</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="dm-action-btn"
                                                        title="Remove"
                                                        onClick={() => onRemoveTask(task.id)}
                                                    >
                                                        <FaTimes />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {isActive && (
                                        <div className="dm-linear-track" aria-hidden="true">
                                            <div
                                                className={`dm-linear-fill ${isDownloading ? 'is-transferring' : ''}`}
                                                style={{ width: `${Math.max(5, Math.min(100, task.progress || 0))}%` }}
                                            />
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {tasks.length > 1 && finishedCount > 0 && (
                        <div className="dm-footer">
                            <span>
                                {completedCount} saved{errorCount > 0 ? ` • ${errorCount} failed` : ''}
                            </span>
                            <button
                                type="button"
                                className="dm-footer-clear"
                                onClick={onClearFinished}
                            >
                                Clear finished
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default DownloadManagerDock;
