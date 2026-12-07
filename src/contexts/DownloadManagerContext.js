import React, { createContext, useContext, useState, useRef, useEffect, useCallback, useMemo } from 'react';
import DownloadManagerDock from '../components/download-manager/DownloadManagerDock';

const DownloadManagerContext = createContext(null);

export const useDownloadManager = () => {
    const ctx = useContext(DownloadManagerContext);
    if (!ctx) {
        throw new Error('useDownloadManager must be used within DownloadManagerProvider');
    }
    return ctx;
};

const extractFilenameFromHeaders = (headers, fallbackName) => {
    const disposition = headers?.['content-disposition'];
    if (disposition) {
        const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
        if (match?.[1]) {
            try {
                return decodeURIComponent(match[1].replace(/"/g, '').trim());
            } catch {
                return match[1].replace(/"/g, '').trim();
            }
        }
    }
    return fallbackName;
};

const triggerBrowserSave = (blobUrl, fileName) => {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

export const DownloadManagerProvider = ({ children }) => {
    const [tasks, setTasks] = useState([]);

    const tasksRef = useRef([]);
    const controllersRef = useRef(new Map());
    const configsRef = useRef(new Map());

    useEffect(() => {
        tasksRef.current = tasks;
    }, [tasks]);

    // Clean up any blob URLs & in-flight requests on unmount
    useEffect(() => {
        const controllers = controllersRef.current;
        return () => {
            controllers.forEach((ctrl) => ctrl.abort());
            controllers.clear();
            tasksRef.current.forEach((t) => {
                if (t.blobUrl) window.URL.revokeObjectURL(t.blobUrl);
            });
        };
    }, []);

    const hasPreparingTask = tasks.some((t) => t.status === 'preparing');

    // Smooth asymptotic progress ticker while server generates PDF via Puppeteer
    useEffect(() => {
        if (!hasPreparingTask) return undefined;

        const timer = setInterval(() => {
            const now = Date.now();
            setTasks((prev) =>
                prev.map((task) => {
                    if (task.status !== 'preparing') return task;
                    const elapsedSec = Math.max(0, Math.floor((now - task.startedAt) / 1000));
                    const elapsedExact = (now - task.startedAt) / 1000;
                    const simulated = Math.min(72, Math.max(6, Math.round(72 * (1 - Math.exp(-elapsedExact / 2.6)))));
                    return {
                        ...task,
                        elapsedSec,
                        progress: Math.max(task.progress, simulated)
                    };
                })
            );
        }, 350);

        return () => clearInterval(timer);
    }, [hasPreparingTask]);

    const runTask = useCallback(async (taskId, config) => {
        const controller = new AbortController();
        controllersRef.current.set(taskId, controller);

        try {
            const response = await config.fetcher({
                signal: controller.signal,
                onDownloadProgress: (progressEvent) => {
                    const loaded = progressEvent.loaded || 0;
                    const total = progressEvent.total || null;
                    const now = Date.now();

                    setTasks((prev) =>
                        prev.map((t) => {
                            if (t.id !== taskId) return t;
                            if (t.status === 'cancelled') return t;

                            const downloadStartAt = t.downloadStartedAt || now;
                            const transferSec = Math.max(0.05, (now - downloadStartAt) / 1000);
                            const speedBps = progressEvent.rate || (loaded / transferSec);

                            let nextProgress = t.progress;
                            if (total && total > 0) {
                                const ratio = Math.min(1, loaded / total);
                                nextProgress = Math.max(t.progress, Math.round(72 + ratio * 27));
                            } else {
                                nextProgress = Math.min(95, Math.max(t.progress + 3, 76));
                            }

                            return {
                                ...t,
                                status: 'downloading',
                                downloadStartedAt: downloadStartAt,
                                speedBps,
                                loadedBytes: loaded,
                                totalBytes: total,
                                progress: nextProgress
                            };
                        })
                    );
                }
            });

            const resolvedFileName = extractFilenameFromHeaders(response?.headers, config.fileName);
            const blob = response?.data instanceof Blob
                ? response.data
                : new Blob([response?.data], { type: 'application/pdf' });
            const blobUrl = window.URL.createObjectURL(blob);

            triggerBrowserSave(blobUrl, resolvedFileName);

            setTasks((prev) =>
                prev.map((t) => {
                    if (t.id !== taskId) return t;
                    if (t.blobUrl && t.blobUrl !== blobUrl) {
                        window.URL.revokeObjectURL(t.blobUrl);
                    }
                    return {
                        ...t,
                        fileName: resolvedFileName,
                        status: 'completed',
                        progress: 100,
                        loadedBytes: blob.size,
                        totalBytes: blob.size,
                        durationMs: Date.now() - t.startedAt,
                        blobUrl,
                        errorMessage: null
                    };
                })
            );

            return response;
        } catch (err) {
            const isAborted =
                controller.signal.aborted ||
                err?.code === 'ERR_CANCELED' ||
                err?.name === 'CanceledError' ||
                err?.name === 'AbortError';

            setTasks((prev) =>
                prev.map((t) => {
                    if (t.id !== taskId) return t;
                    return {
                        ...t,
                        status: isAborted ? 'cancelled' : 'error',
                        errorMessage: isAborted
                            ? 'Download cancelled'
                            : (err?.response?.data?.message || err?.message || 'Failed to generate PDF.')
                    };
                })
            );

            if (!isAborted) {
                throw err;
            }
            return null;
        } finally {
            controllersRef.current.delete(taskId);
        }
    }, []);

    const startDownload = useCallback(({ key, fileName, fetcher }) => {
        if (key) {
            const alreadyActive = tasksRef.current.find(
                (t) => t.key === key && (t.status === 'preparing' || t.status === 'downloading')
            );
            if (alreadyActive) {
                return Promise.resolve(null);
            }
        }

        const taskId = `${key || 'download'}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const config = { key, fileName, fetcher };
        configsRef.current.set(taskId, config);

        const newTask = {
            id: taskId,
            key: key || taskId,
            fileName: fileName || 'document.pdf',
            status: 'preparing',
            progress: 5,
            loadedBytes: 0,
            totalBytes: null,
            elapsedSec: 0,
            durationMs: 0,
            startedAt: Date.now(),
            blobUrl: null,
            errorMessage: null
        };

        setTasks((prev) => [newTask, ...prev.filter((t) => !(key && t.key === key && t.status !== 'preparing' && t.status !== 'downloading'))]);

        return runTask(taskId, config);
    }, [runTask]);

    const cancelTask = useCallback((taskId) => {
        const ctrl = controllersRef.current.get(taskId);
        if (ctrl) ctrl.abort();
    }, []);

    const retryTask = useCallback((taskId) => {
        const config = configsRef.current.get(taskId);
        if (!config) return;

        setTasks((prev) =>
            prev.map((t) =>
                t.id === taskId
                    ? {
                        ...t,
                        status: 'preparing',
                        progress: 5,
                        loadedBytes: 0,
                        totalBytes: null,
                        elapsedSec: 0,
                        startedAt: Date.now(),
                        errorMessage: null
                    }
                    : t
            )
        );
        runTask(taskId, config).catch(() => {});
    }, [runTask]);

    const openPreview = useCallback((taskId) => {
        const task = tasksRef.current.find((t) => t.id === taskId);
        if (task?.blobUrl) {
            window.open(task.blobUrl, '_blank', 'noopener,noreferrer');
        }
    }, []);

    const saveAgain = useCallback((taskId) => {
        const task = tasksRef.current.find((t) => t.id === taskId);
        if (task?.blobUrl) {
            triggerBrowserSave(task.blobUrl, task.fileName);
        }
    }, []);

    const removeTask = useCallback((taskId) => {
        const ctrl = controllersRef.current.get(taskId);
        if (ctrl) ctrl.abort();
        controllersRef.current.delete(taskId);
        configsRef.current.delete(taskId);

        setTasks((prev) => {
            const target = prev.find((t) => t.id === taskId);
            if (target?.blobUrl) window.URL.revokeObjectURL(target.blobUrl);
            return prev.filter((t) => t.id !== taskId);
        });
    }, []);

    const cancelAll = useCallback(() => {
        controllersRef.current.forEach((ctrl) => ctrl.abort());
        controllersRef.current.clear();
        setTasks((prev) =>
            prev.map((t) => {
                if (t.blobUrl) window.URL.revokeObjectURL(t.blobUrl);
                return t;
            })
        );
        configsRef.current.clear();
        setTasks([]);
    }, []);

    const clearFinished = useCallback(() => {
        setTasks((prev) =>
            prev.filter((t) => {
                const isActive = t.status === 'preparing' || t.status === 'downloading';
                if (!isActive) {
                    if (t.blobUrl) window.URL.revokeObjectURL(t.blobUrl);
                    configsRef.current.delete(t.id);
                }
                return isActive;
            })
        );
    }, []);

    const dismissAll = useCallback(() => {
        tasksRef.current.forEach((t) => {
            if (t.blobUrl) window.URL.revokeObjectURL(t.blobUrl);
            configsRef.current.delete(t.id);
        });
        setTasks([]);
    }, []);

    const isDownloadingKey = useCallback(
        (key) => tasks.some((t) => t.key === key && (t.status === 'preparing' || t.status === 'downloading')),
        [tasks]
    );

    const activeKeys = useMemo(
        () => tasks
            .filter((t) => t.status === 'preparing' || t.status === 'downloading')
            .map((t) => t.key),
        [tasks]
    );

    const value = useMemo(
        () => ({
            tasks,
            activeKeys,
            startDownload,
            cancelTask,
            retryTask,
            isDownloadingKey
        }),
        [tasks, activeKeys, startDownload, cancelTask, retryTask, isDownloadingKey]
    );

    return (
        <DownloadManagerContext.Provider value={value}>
            {children}
            <DownloadManagerDock
                tasks={tasks}
                onCancelTask={cancelTask}
                onRetryTask={retryTask}
                onOpenPreview={openPreview}
                onSaveAgain={saveAgain}
                onRemoveTask={removeTask}
                onClearFinished={clearFinished}
                onDismissAll={dismissAll}
                onCancelAll={cancelAll}
            />
        </DownloadManagerContext.Provider>
    );
};
