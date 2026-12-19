import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Row, Col, Table, Button, Form, InputGroup, OverlayTrigger, Tooltip, Badge, FormCheck } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import Card from '../../../../components/Card';
import {
    FaPen,
    FaTrash,
    FaEye,
    FaPlus,
    FaSearch,
    FaTimes,
    FaSort,
    FaSortAlphaUpAlt,
    FaSortAlphaDownAlt,
    FaSyncAlt,
    FaUndo,
    FaExclamationTriangle
} from 'react-icons/fa';
import PageLoader from '../../../../components/PageLoader';
import PaginationBar from '../../../../components/PaginationBar';
import {
    useContactRolesList,
    useDeleteContactRole,
    useRestoreContactRole,
    useBulkDeleteContactRoles,
    useBulkRestoreContactRoles
} from '../../hooks/useMastersApi';
import ContactRoleModal from '../components/ContactRoleModal';
import TrashTabFilter from '../../../../components/trash/TrashTabFilter';
import BulkActionBar from '../../../../components/trash/BulkActionBar';
import moment from 'moment';
import { useListPagination, useRowSelection } from '../../../../hooks/useListManager';
import useTrashActions from '../../../../hooks/useTrashActions';
import usePermission from '../../../../hooks/usePermission';

/**
 * ContactRoleList Component
 * Master list for Contact Roles with Recycle Bin, Multi-Selection, and Debounced Search.
 */
const ContactRoleList = () => {
    const { can } = usePermission();
    const canCreate = can('masters', 'create');
    const canUpdate = can('masters', 'update');
    const canDelete = can('masters', 'delete');
    const [searchParams, setSearchParams] = useSearchParams();
    const [statusFilter, setStatusFilter] = useState('');
    const [sortConfig, setSortConfig] = useState({ key: '', direction: 'asc' });

    const [modalState, setModalState] = useState({
        show: false,
        mode: 'create',
        selectedItem: null
    });

    // 1. Trash Actions Hook
    const {
        confirmSoftDelete,
        confirmRestore,
        confirmPermanentDelete,
        confirmBulkSoftDelete,
        confirmBulkRestore,
        confirmBulkPermanentDelete
    } = useTrashActions({ entityName: 'Contact Role' });

    // 2. Mutations
    const { mutate: deleteRole, isPending: isDeleting } = useDeleteContactRole();
    const { mutate: restoreRole, isPending: isRestoring } = useRestoreContactRole();
    const { mutate: bulkDeleteRoles } = useBulkDeleteContactRoles();
    const { mutate: bulkRestoreRoles } = useBulkRestoreContactRoles();

    // 3. Pagination & Search Hook
    const {
        page,
        setPage,
        pageSize,
        setPageSize,
        search: searchTerm,
        debouncedSearch,
        handleSearch,
        clearSearch: handleClearSearch,
        isTrash,
        handlePageChange,
        handlePageSizeChange,
        handleTabChange: handlePaginationTabChange
    } = useListPagination({
        initialPageSize: 10
    });

    const { data: contactRoles = [], isLoading, isFetching, refetch } = useContactRolesList({ trash: isTrash });

    // Auto-open modal if URL has ?action=create
    useEffect(() => {
        if (searchParams.get('action') === 'create') {
            setModalState({
                show: true,
                mode: 'create',
                selectedItem: null
            });
            searchParams.delete('action');
            setSearchParams(searchParams, { replace: true });
        }
    }, [searchParams, setSearchParams]);

    // Sorting handler
    const handleSort = (key) => {
        setSortConfig((prev) => {
            if (prev.key === key) {
                return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
            }
            return { key, direction: 'asc' };
        });
    };

    const renderSortIcon = (key) => {
        if (sortConfig.key === key) {
            return sortConfig.direction === 'asc' ? (
                <FaSortAlphaUpAlt className="text-primary ms-1" size={10} />
            ) : (
                <FaSortAlphaDownAlt className="text-primary ms-1" size={10} />
            );
        }
        return <FaSort className="text-muted ms-1 opacity-25" size={10} />;
    };

    // Filter and Sort Data (Client-side)
    const sortedAndFilteredList = useMemo(() => {
        let items = [...contactRoles];

        // Search Filter
        if (debouncedSearch.trim()) {
            const term = debouncedSearch.toLowerCase().trim();
            items = items.filter((item) => {
                const idStr = String(item.id || '');
                const code = (item.code || item.roleCode || '').toLowerCase();
                const name = (item.name || item.roleName || '').toLowerCase();
                const desc = (item.description || '').toLowerCase();
                const delBy = (item.deletedBy || '').toLowerCase();
                return idStr.includes(term) || code.includes(term) || name.includes(term) || desc.includes(term) || delBy.includes(term);
            });
        }

        // Status Filter
        if (!isTrash && statusFilter !== '') {
            const isActive = statusFilter === 'ACTIVE';
            items = items.filter((item) => Boolean(item.isActive !== false) === isActive);
        }

        // Sorting
        if (sortConfig.key) {
            items.sort((a, b) => {
                let aVal = '';
                let bVal = '';

                if (sortConfig.key === 'id') {
                    aVal = a.id ?? 0;
                    bVal = b.id ?? 0;
                    return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
                } else if (sortConfig.key === 'code') {
                    aVal = (a.code || a.roleCode || '').toLowerCase();
                    bVal = (b.code || b.roleCode || '').toLowerCase();
                } else if (sortConfig.key === 'name') {
                    aVal = (a.name || a.roleName || '').toLowerCase();
                    bVal = (b.name || b.roleName || '').toLowerCase();
                } else if (sortConfig.key === 'description') {
                    aVal = (a.description || '').toLowerCase();
                    bVal = (b.description || '').toLowerCase();
                } else if (sortConfig.key === 'status') {
                    aVal = a.isActive !== false ? 1 : 0;
                    bVal = b.isActive !== false ? 1 : 0;
                    return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
                } else if (sortConfig.key === 'updatedAt' || sortConfig.key === 'lastModified') {
                    const aTime = a.updatedAt ? new Date(a.updatedAt).getTime() : (a.createdAt ? new Date(a.createdAt).getTime() : 0);
                    const bTime = b.updatedAt ? new Date(b.updatedAt).getTime() : (b.createdAt ? new Date(b.createdAt).getTime() : 0);
                    return sortConfig.direction === 'asc' ? aTime - bTime : bTime - aTime;
                }

                if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
                if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
                return 0;
            });
        }

        return items;
    }, [contactRoles, debouncedSearch, statusFilter, sortConfig, isTrash]);

    // Pagination calculations
    const total = sortedAndFilteredList.length;
    const totalPages = Math.ceil(total / pageSize) || 1;
    const pageStart = total === 0 ? 0 : (page - 1) * pageSize + 1;
    const pageEnd = Math.min(page * pageSize, total);

    const pagedList = useMemo(() => {
        const start = (page - 1) * pageSize;
        return sortedAndFilteredList.slice(start, start + pageSize);
    }, [sortedAndFilteredList, page, pageSize]);

    // Row Selection Hook directly operates on pagedList
    const {
        selectedIds,
        handleSelectAll,
        handleSelectRow,
        handleDeselectAll,
        isAllSelected,
        isIndeterminate,
        selectedCount
    } = useRowSelection({
        items: pagedList,
        idKey: 'id'
    });

    const handleTabChange = useCallback((trashState) => {
        handlePaginationTabChange(trashState);
        handleDeselectAll();
    }, [handlePaginationTabChange, handleDeselectAll]);

    const handleOpenModal = (mode = 'create', item = null) => {
        setModalState({
            show: true,
            mode,
            selectedItem: item
        });
    };

    const handleCloseModal = () => {
        setModalState({
            show: false,
            mode: 'create',
            selectedItem: null
        });
    };

    return (
        <>
            <Row>
                <Col sm="12">
                    <Card>
                        {/* 1. Header with Title, Tabs, Count, and Add Button */}
                        <Card.Header className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                            <div className="header-title d-flex align-items-center gap-2">
                                <h4 className="card-title mb-0">Contact Roles</h4>
                                {!isLoading && total > 0 && (
                                    <Badge bg="soft-primary" className="text-primary fw-semibold px-2 py-1">
                                        {total} Total
                                    </Badge>
                                )}
                            </div>

                            {/* Active vs Recycle Bin Tabs */}
                            {canDelete && <TrashTabFilter isTrash={isTrash} onTabChange={handleTabChange} />}

                            <div className="d-flex align-items-center gap-2">
                                {!isTrash && canCreate && (
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        className="d-flex align-items-center gap-1.5 shadow-sm"
                                        onClick={() => handleOpenModal('create')}
                                        style={{ fontSize: '0.82rem', fontWeight: 600 }}
                                    >
                                        <FaPlus size={11} />
                                        <span>Add Contact Role</span>
                                    </Button>
                                )}
                            </div>
                        </Card.Header>

                        {/* Bulk Action Bar */}
                        {canDelete && (
                            <BulkActionBar
                                selectedCount={selectedCount}
                                isTrash={isTrash}
                                onBulkDelete={() => confirmBulkSoftDelete(selectedCount, () => {
                                    bulkDeleteRoles({ ids: selectedIds, isPermanentDelete: false });
                                    handleDeselectAll();
                                })}
                                onBulkRestore={() => confirmBulkRestore(selectedCount, () => {
                                    bulkRestoreRoles({ ids: selectedIds });
                                    handleDeselectAll();
                                })}
                                onBulkPermanentDelete={() => confirmBulkPermanentDelete(selectedCount, () => {
                                    bulkDeleteRoles({ ids: selectedIds, isPermanentDelete: true });
                                    handleDeselectAll();
                                })}
                                onDeselectAll={handleDeselectAll}
                            />
                        )}

                        <Card.Body className="px-0">
                            {/* PageLoader for background refetching */}
                            <PageLoader loading={isFetching && !isLoading} />

                            {/* 2. Controls & Filter Bar with Integrated Search & Refresh */}
                            <Col className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3" style={{ marginLeft: '1rem', marginRight: '1rem' }}>
                                {/* Show Entries Selector */}
                                <div className="d-flex align-items-center">
                                    <Form.Label className="mb-0 text-muted small">Show</Form.Label>
                                    <Form.Select
                                        className="form-select-sm"
                                        style={{ marginLeft: '0.5rem', marginRight: '0.5rem', width: '5.8rem', minWidth: '5.8rem' }}
                                        value={pageSize}
                                        onChange={(e) => {
                                            setPageSize(Number(e.target.value));
                                            setPage(1);
                                            handleDeselectAll();
                                        }}
                                    >
                                        <option value="10">10</option>
                                        <option value="25">25</option>
                                        <option value="50">50</option>
                                        <option value="100">100</option>
                                    </Form.Select>
                                    <Form.Label className="mb-0 text-muted small">entries</Form.Label>
                                </div>

                                {/* Filters & Integrated Search + Refresh */}
                                <div className="d-flex align-items-center flex-wrap gap-2">
                                    {!isTrash && (
                                        <Form.Select
                                            size="sm"
                                            style={{ width: '8.5rem' }}
                                            value={statusFilter}
                                            onChange={(e) => {
                                                setStatusFilter(e.target.value);
                                                setPage(1);
                                                handleDeselectAll();
                                            }}
                                        >
                                            <option value="">All Status</option>
                                            <option value="ACTIVE">Active</option>
                                            <option value="INACTIVE">Inactive</option>
                                        </Form.Select>
                                    )}

                                    {/* Integrated Search & Refresh Input Group */}
                                    <InputGroup size="sm" style={{ width: '19rem' }}>
                                        <InputGroup.Text className="bg-white border-end-0">
                                            <FaSearch className="text-muted" size={12} />
                                        </InputGroup.Text>
                                        <Form.Control
                                            type="search"
                                            placeholder="Search contact roles..."
                                            value={searchTerm}
                                            onChange={handleSearch}
                                            className="border-start-0 border-end-0 ps-0"
                                            style={{ fontSize: '0.84rem' }}
                                        />
                                        {searchTerm && (
                                            <Button
                                                variant="outline-secondary"
                                                className="bg-white border-start-0 border-end-0 px-2"
                                                onClick={handleClearSearch}
                                                title="Clear search"
                                            >
                                                <FaTimes size={11} className="text-muted" />
                                            </Button>
                                        )}
                                        <OverlayTrigger placement="top" overlay={<Tooltip>Refresh list</Tooltip>}>
                                            <Button
                                                variant="outline-secondary"
                                                className="bg-white border-start-0 px-2.5 d-flex align-items-center"
                                                onClick={() => refetch()}
                                                disabled={isFetching}
                                            >
                                                <FaSyncAlt size={11} className={isFetching ? 'fa-spin text-primary' : 'text-muted'} />
                                            </Button>
                                        </OverlayTrigger>
                                    </InputGroup>
                                </div>
                            </Col>

                            {/* 3. Table Content */}
                            <div className="table-responsive">
                                <Table className="table-sortable ms-1 me-1 align-middle mb-0" striped bordered hover responsive>
                                    <thead className="light">
                                        <tr style={{ fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                                            <th className="text-center" style={{ width: '40px', minWidth: '40px', padding: '0.45rem 0.3rem' }}>
                                                <FormCheck
                                                    type="checkbox"
                                                    checked={isAllSelected}
                                                    ref={(el) => {
                                                        if (el) el.indeterminate = isIndeterminate;
                                                    }}
                                                    onChange={handleSelectAll}
                                                />
                                            </th>
                                            <th
                                                className="text-center cursor-pointer user-select-none py-2"
                                                style={{ width: '55px', minWidth: '55px', padding: '0.45rem 0.3rem' }}
                                                onClick={() => handleSort('id')}
                                            >
                                                #ID {renderSortIcon('id')}
                                            </th>
                                            <th
                                                className="cursor-pointer user-select-none py-2"
                                                style={{ width: '160px', minWidth: '160px', padding: '0.45rem 0.5rem' }}
                                                onClick={() => handleSort('code')}
                                            >
                                                Role Code {renderSortIcon('code')}
                                            </th>
                                            <th
                                                className="cursor-pointer user-select-none py-2"
                                                style={{ minWidth: '200px', padding: '0.45rem 0.5rem' }}
                                                onClick={() => handleSort('name')}
                                            >
                                                Role Name {renderSortIcon('name')}
                                            </th>
                                            <th
                                                className="cursor-pointer user-select-none py-2"
                                                style={{ minWidth: '220px', padding: '0.45rem 0.5rem' }}
                                                onClick={() => handleSort('description')}
                                            >
                                                Description {renderSortIcon('description')}
                                            </th>
                                            {!isTrash && (
                                                <th
                                                    className="cursor-pointer user-select-none py-2"
                                                    style={{ width: '105px', minWidth: '105px', padding: '0.45rem 0.5rem' }}
                                                    onClick={() => handleSort('status')}
                                                >
                                                    Status {renderSortIcon('status')}
                                                </th>
                                            )}
                                            <th
                                                className="cursor-pointer user-select-none py-2"
                                                style={{ minWidth: '165px', padding: '0.45rem 0.5rem' }}
                                                onClick={() => handleSort('updatedAt')}
                                            >
                                                Last Modified {renderSortIcon('updatedAt')}
                                            </th>
                                            {isTrash && (
                                                <>
                                                    <th style={{ minWidth: '165px', padding: '0.45rem 0.5rem' }}>Deleted Date</th>
                                                    <th style={{ minWidth: '130px', padding: '0.45rem 0.5rem' }}>Deleted By</th>
                                                </>
                                            )}
                                            <th
                                                className="text-center py-2"
                                                style={{ width: '120px', minWidth: '120px', padding: '0.45rem 0.5rem' }}
                                            >
                                                Action
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody style={{ fontSize: '0.86rem' }}>
                                        {isLoading ? (
                                            Array.from({ length: 4 }).map((_, idx) => (
                                                <tr key={`contact-role-skel-${idx}`}>
                                                    <td className="text-center py-2"><span className="placeholder col-6 rounded" /></td>
                                                    <td className="text-center py-2"><span className="placeholder col-6 rounded" /></td>
                                                    <td className="py-2"><span className="placeholder col-8 rounded" /></td>
                                                    <td className="py-2"><span className="placeholder col-10 rounded" /></td>
                                                    <td className="py-2"><span className="placeholder col-12 rounded" /></td>
                                                    {!isTrash && <td className="py-2"><span className="placeholder col-8 rounded" /></td>}
                                                    <td className="py-2"><span className="placeholder col-10 rounded" /></td>
                                                    {isTrash && (
                                                        <>
                                                            <td className="py-2"><span className="placeholder col-8 rounded" /></td>
                                                            <td className="py-2"><span className="placeholder col-8 rounded" /></td>
                                                        </>
                                                    )}
                                                    <td className="text-center py-2"><span className="placeholder col-8 rounded" /></td>
                                                </tr>
                                            ))
                                        ) : pagedList.length === 0 ? (
                                            <tr>
                                                <td colSpan={isTrash ? 9 : 8} className="text-center py-5 text-muted">
                                                    <div className="mb-2">
                                                        {isTrash
                                                            ? (searchTerm ? `No deleted contact roles matching "${searchTerm}"` : 'Recycle Bin is empty.')
                                                            : (searchTerm ? `No contact roles matching "${searchTerm}"` : 'No contact roles found.')
                                                        }
                                                    </div>
                                                    {!searchTerm && !isTrash && canCreate && (
                                                        <Button
                                                            variant="outline-primary"
                                                            size="sm"
                                                            onClick={() => handleOpenModal('create')}
                                                            style={{ fontSize: '0.80rem' }}
                                                        >
                                                            + Add First Contact Role
                                                        </Button>
                                                    )}
                                                </td>
                                            </tr>
                                        ) : (
                                            pagedList.map((item) => (
                                                <tr key={item.id} className={selectedIds.includes(item.id) ? 'table-active' : ''}>
                                                    <td className="text-center" style={{ padding: '0.45rem 0.3rem' }}>
                                                        <FormCheck
                                                            type="checkbox"
                                                            checked={selectedIds.includes(item.id)}
                                                            onChange={() => handleSelectRow(item.id)}
                                                        />
                                                    </td>
                                                    <td className="text-center text-muted fw-medium" style={{ padding: '0.45rem 0.3rem' }}>
                                                        {item.id}
                                                    </td>
                                                    <td style={{ padding: '0.45rem 0.5rem' }}>
                                                        <Badge bg="soft-info" className="text-info fw-bold font-monospace px-2 py-1" style={{ fontSize: '0.78rem' }}>
                                                            {item.code || item.roleCode || '—'}
                                                        </Badge>
                                                    </td>
                                                    <td style={{ padding: '0.45rem 0.5rem' }}>
                                                        <span className="fw-semibold text-dark">{item.name || item.roleName || '—'}</span>
                                                    </td>
                                                    <td style={{ padding: '0.45rem 0.5rem' }}>
                                                        <span className="text-muted small">{item.description || '—'}</span>
                                                    </td>
                                                    {!isTrash && (
                                                        <td style={{ padding: '0.45rem 0.5rem' }}>
                                                            <Badge
                                                                bg={item.isActive !== false ? 'soft-success' : 'soft-danger'}
                                                                className={`px-2 py-1 ${item.isActive !== false ? 'text-success' : 'text-danger'}`}
                                                                style={{ fontSize: '0.76rem' }}
                                                            >
                                                                {item.isActive !== false ? 'Active' : 'Inactive'}
                                                            </Badge>
                                                        </td>
                                                    )}
                                                    <td style={{ padding: '0.45rem 0.5rem' }}>
                                                        <span className="text-muted small font-monospace" style={{ fontSize: '0.78rem' }}>
                                                            {item.updatedAt ? moment(item.updatedAt).format('DD/MM/YYYY, hh:mm A') : (item.createdAt ? moment(item.createdAt).format('DD/MM/YYYY, hh:mm A') : '—')}
                                                        </span>
                                                    </td>
                                                    {isTrash && (
                                                        <>
                                                            <td style={{ padding: '0.45rem 0.5rem' }}>
                                                                <span className="text-muted small font-monospace" style={{ fontSize: '0.78rem' }}>
                                                                    {item.deletedAt ? moment(item.deletedAt).format('DD/MM/YYYY hh:mm A') : '—'}
                                                                </span>
                                                            </td>
                                                            <td style={{ padding: '0.45rem 0.5rem' }}>
                                                                <span className="text-dark small">
                                                                    {item.deletedBy || '—'}
                                                                </span>
                                                            </td>
                                                        </>
                                                    )}
                                                    <td className="text-center" style={{ padding: '0.45rem 0.5rem' }}>
                                                        <div className="d-inline-flex align-items-center gap-1">
                                                            {!isTrash ? (
                                                                <>
                                                                    <OverlayTrigger placement="top" overlay={<Tooltip>View Details</Tooltip>}>
                                                                        <Button
                                                                            variant="outline-info"
                                                                            size="sm"
                                                                            className="p-1 px-2 d-inline-flex align-items-center justify-content-center"
                                                                            onClick={() => handleOpenModal('view', item)}
                                                                        >
                                                                            <FaEye size={11} />
                                                                        </Button>
                                                                    </OverlayTrigger>

                                                                    {canUpdate && (
                                                                        <OverlayTrigger placement="top" overlay={<Tooltip>Edit Role</Tooltip>}>
                                                                            <Button
                                                                                variant="outline-success"
                                                                                size="sm"
                                                                                className="p-1 px-2 d-inline-flex align-items-center justify-content-center"
                                                                                onClick={() => handleOpenModal('edit', item)}
                                                                            >
                                                                                <FaPen size={10} />
                                                                            </Button>
                                                                        </OverlayTrigger>
                                                                    )}

                                                                    {canDelete && (
                                                                        <OverlayTrigger placement="top" overlay={<Tooltip>Move to Bin</Tooltip>}>
                                                                            <Button
                                                                                variant="outline-danger"
                                                                                size="sm"
                                                                                className="p-1 px-2 d-inline-flex align-items-center justify-content-center"
                                                                                disabled={isDeleting}
                                                                                onClick={() => confirmSoftDelete(item.name || item.roleName || item.code, () => deleteRole({ id: item.id, isPermanentDelete: false }))}
                                                                            >
                                                                                <FaTrash size={10} />
                                                                            </Button>
                                                                        </OverlayTrigger>
                                                                    )}
                                                                </>
                                                            ) : (
                                                                <>
                                                                    {canDelete && (
                                                                        <>
                                                                            <OverlayTrigger placement="top" overlay={<Tooltip>Restore Role</Tooltip>}>
                                                                                <Button
                                                                                    variant="outline-success"
                                                                                    size="sm"
                                                                                    className="p-1 px-2 d-inline-flex align-items-center justify-content-center"
                                                                                    disabled={isRestoring}
                                                                                    onClick={() => confirmRestore(item.name || item.roleName || item.code, () => restoreRole(item.id))}
                                                                                >
                                                                                    <FaUndo size={11} />
                                                                                </Button>
                                                                            </OverlayTrigger>

                                                                            <OverlayTrigger placement="top" overlay={<Tooltip>Permanently Delete</Tooltip>}>
                                                                                <Button
                                                                                    variant="outline-danger"
                                                                                    size="sm"
                                                                                    className="p-1 px-2 d-inline-flex align-items-center justify-content-center"
                                                                                    disabled={isDeleting}
                                                                                    onClick={() => confirmPermanentDelete(item.name || item.roleName || item.code, () => deleteRole({ id: item.id, isPermanentDelete: true }))}
                                                                                >
                                                                                    <FaExclamationTriangle size={11} />
                                                                                </Button>
                                                                            </OverlayTrigger>
                                                                        </>
                                                                    )}
                                                                </>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </Table>
                            </div>

                            {/* 4. Pagination Bar Footer */}
                            {!isLoading && total > 0 && (
                                <Row className="align-items-center justify-content-between g-2 px-3 pt-3">
                                    <Col xs={12} md={6}>
                                        <div className="text-muted small">
                                            Showing {pageStart} to {pageEnd} of {total} entries
                                        </div>
                                    </Col>
                                    <Col xs={12} md={6} className="d-flex justify-content-md-end">
                                        <PaginationBar
                                            page={page}
                                            pageSize={pageSize}
                                            total={total}
                                            totalPages={totalPages}
                                            onPageChange={(newPage) => {
                                                setPage(newPage);
                                                handleDeselectAll();
                                            }}
                                        />
                                    </Col>
                                </Row>
                            )}
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {modalState.show && (
                <ContactRoleModal
                    show={modalState.show}
                    onHide={handleCloseModal}
                    mode={modalState.mode}
                    initialData={modalState.selectedItem}
                />
            )}
        </>
    );
};

export default ContactRoleList;
