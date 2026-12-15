import React, { useState, useEffect } from 'react';
import { Container, Nav, Button, Spinner, Alert } from 'react-bootstrap';
import { FaCogs, FaHashtag, FaFileContract, FaSave, FaBuilding, FaUndo, FaExclamationCircle } from 'react-icons/fa';
import { useActiveFirmSettings, useUpdateSettings } from '../hooks/useSettings';
import { validateFirmSettings } from '../../../validation/settings.validation';
import NumberingSettingsTab from '../components/NumberingSettingsTab';
import DefaultsSettingsTab from '../components/DefaultsSettingsTab';
import { usePermission } from '../../../hooks/usePermission';
import './settings.scss';

const SettingsPage = () => {
    const { can } = usePermission();
    const canUpdateSettings = can('firms', 'update');
    const { firmId, firmSettings: serverSettings, isLoading, isError, error, refetch } = useActiveFirmSettings();
    const updateMutation = useUpdateSettings();

    const [activeTab, setActiveTab] = useState('numbering');
    const [localSettings, setLocalSettings] = useState(null);
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
    const [validationErrors, setValidationErrors] = useState({});
    const [errorFocusTarget, setErrorFocusTarget] = useState(null);

    // Sync server data to local form state
    useEffect(() => {
        if (serverSettings) {
            setLocalSettings(serverSettings);
            setHasUnsavedChanges(false);
            setValidationErrors({});
            setErrorFocusTarget(null);
        }
    }, [serverSettings]);

    const handleSettingsChange = (updated) => {
        setLocalSettings(updated);
        setHasUnsavedChanges(true);
        if (Object.keys(validationErrors).length > 0) {
            const { errors } = validateFirmSettings(updated);
            setValidationErrors(errors);
        }
    };

    const handleSave = () => {
        if (!firmId || !localSettings) return;
        const { isValid, errors, firstErrorPath } = validateFirmSettings(localSettings);
        if (!isValid) {
            setValidationErrors(errors);
            if (firstErrorPath?.startsWith('defaults.')) {
                setActiveTab('defaults');
            } else if (firstErrorPath?.startsWith('numbering.')) {
                setActiveTab('numbering');
            }
            setErrorFocusTarget(firstErrorPath ? { path: firstErrorPath, nonce: Date.now() } : null);
            return;
        }

        setValidationErrors({});
        setErrorFocusTarget(null);
        updateMutation.mutate(
            { firmId, settings: localSettings },
            {
                onSuccess: () => {
                    setHasUnsavedChanges(false);
                }
            }
        );
    };

    const handleReset = () => {
        if (serverSettings) {
            setLocalSettings(serverSettings);
            setHasUnsavedChanges(false);
            setValidationErrors({});
            setErrorFocusTarget(null);
        }
    };

    if (!firmId) {
        return (
            <Container fluid className="py-4 settings-module">
                <Alert variant="warning" className="d-flex align-items-center gap-3 border-0 shadow-sm rounded-3">
                    <FaBuilding className="fs-3 text-warning" />
                    <div>
                        <h6 className="fw-bold mb-1">No Active Firm Selected</h6>
                        <p className="mb-0 small text-muted">
                            Please select a specific active firm from the top navbar to configure document numbering and business settings.
                        </p>
                    </div>
                </Alert>
            </Container>
        );
    }

    if (isLoading) {
        return (
            <Container fluid className="py-5 text-center settings-module">
                <Spinner animation="border" variant="primary" />
                <p className="text-muted mt-2 small">Loading firm settings...</p>
            </Container>
        );
    }

    if (isError) {
        return (
            <Container fluid className="py-4 settings-module">
                <Alert variant="danger" className="rounded-3 shadow-sm border-0">
                    <h6 className="fw-bold">Failed to load settings</h6>
                    <p className="small mb-2">{error?.message || 'An unexpected error occurred.'}</p>
                    <Button size="sm" variant="outline-danger" onClick={() => refetch()}>Retry</Button>
                </Alert>
            </Container>
        );
    }

    return (
        <Container fluid className="py-3 settings-module">
            {/* Professional Header Banner */}
            <div className="settings-header-card">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                    <div className="d-flex align-items-center gap-3">
                        <div className="header-icon-box">
                            <FaCogs />
                        </div>
                        <div>
                            <h4 className="fw-bold mb-0 text-dark" style={{ letterSpacing: '-0.02em' }}>
                                Firm & Module Settings
                            </h4>
                            <p className="text-muted small mb-0 mt-0.5">
                                Configure document numbering series, default commercial terms, and print rules for this firm.
                            </p>
                        </div>
                    </div>

                    {canUpdateSettings && (
                        <div className="d-flex align-items-center gap-2.5">
                            {hasUnsavedChanges && (
                                <>
                                    <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2.5 py-1.5 d-flex align-items-center gap-1.5" style={{ fontSize: '0.75rem' }}>
                                        <FaExclamationCircle /> Unsaved changes
                                    </span>
                                    <Button
                                        variant="outline-secondary"
                                        size="sm"
                                        className="d-flex align-items-center gap-1.5 px-3 py-2 rounded-2"
                                        onClick={handleReset}
                                        disabled={updateMutation.isPending}
                                    >
                                        <FaUndo /> Discard
                                    </Button>
                                </>
                            )}
                            <Button
                                variant="primary"
                                size="sm"
                                className="d-flex align-items-center gap-2 px-3.5 py-2 fw-semibold shadow-sm rounded-2"
                                onClick={handleSave}
                                disabled={updateMutation.isPending || !hasUnsavedChanges}
                                style={{
                                    background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                                    border: 'none'
                                }}
                            >
                                {updateMutation.isPending ? (
                                    <>
                                        <Spinner animation="border" size="sm" />
                                        <span>Saving...</span>
                                    </>
                                ) : (
                                    <>
                                        <FaSave />
                                        <span>Save Settings</span>
                                    </>
                                )}
                            </Button>
                        </div>
                    )}
                </div>

                {/* Modern Segmented Navigation Tabs */}
                <div className="mt-4 pt-3 border-top">
                    <Nav className="settings-nav-segmented">
                        <Nav.Item>
                            <Nav.Link
                                className={activeTab === 'numbering' ? 'active' : ''}
                                onClick={() => setActiveTab('numbering')}
                            >
                                <FaHashtag /> Document Numbering
                            </Nav.Link>
                        </Nav.Item>
                        <Nav.Item>
                            <Nav.Link
                                className={activeTab === 'defaults' ? 'active' : ''}
                                onClick={() => setActiveTab('defaults')}
                            >
                                <FaFileContract /> Terms & Commercial Defaults
                            </Nav.Link>
                        </Nav.Item>
                    </Nav>
                </div>
            </div>

            {/* Content Area */}
            <div>
                {activeTab === 'numbering' && (
                    <NumberingSettingsTab
                        settings={localSettings}
                        onChange={handleSettingsChange}
                        errors={validationErrors}
                        focusTarget={errorFocusTarget}
                    />
                )}
                {activeTab === 'defaults' && (
                    <DefaultsSettingsTab
                        settings={localSettings}
                        onChange={handleSettingsChange}
                        errors={validationErrors}
                    />
                )}
            </div>
        </Container>
    );
};

export default SettingsPage;
