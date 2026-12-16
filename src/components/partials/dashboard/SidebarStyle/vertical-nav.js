import React, { useMemo, useState, useEffect, useContext, memo, Fragment } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Accordion, useAccordionButton, AccordionContext } from 'react-bootstrap';
import {
    FiGrid,
    FiTrendingUp,
    FiShoppingCart,
    FiCreditCard,
    FiUsers,
    FiBriefcase,
    FiSliders,
    FiShield,
    FiPlus,
    FiChevronRight
} from 'react-icons/fi';
import { usePermission } from '../../../../hooks/usePermission';

function CustomToggle({ eventKey, icon: Icon, title, onClick }) {
    const { activeEventKey } = useContext(AccordionContext);
    const decoratedOnClick = useAccordionButton(eventKey, (active) => onClick && onClick({ state: !active, eventKey }));
    const isCurrentEventKey = activeEventKey === eventKey;

    return (
        <Link
            to="#"
            aria-expanded={isCurrentEventKey ? 'true' : 'false'}
            className="nav-link"
            role="button"
            title={title}
            onClick={(e) => {
                e.preventDefault();
                decoratedOnClick(isCurrentEventKey);
            }}
        >
            {Icon && (
                <i className="icon">
                    <Icon size={17} />
                </i>
            )}
            <span className="item-name">{title}</span>
            <i className="right-icon">
                <FiChevronRight size={14} />
            </i>
        </Link>
    );
}

const SubNavItem = ({ to, label, miniLetter, createTo, createTitle, isActive }) => {
    const letter = miniLetter || label.charAt(0).toUpperCase();

    return (
        <li className="subnav-item-wrapper" title={label}>
            <Link className={`subnav-link ${isActive ? 'active' : ''}`} to={to}>
                <span className="subnav-bullet" />
                <span className="subnav-label">{label}</span>
                <span className="subnav-mini-letter">{letter}</span>
            </Link>
            {createTo && (
                <Link
                    to={createTo}
                    className="subnav-quick-add"
                    title={createTitle || `Create ${label}`}
                    onClick={(e) => e.stopPropagation()}
                >
                    <FiPlus size={12} />
                </Link>
            )}
        </li>
    );
};

const NAV_SECTIONS = [
    {
        eventKey: 'sidebar-sales',
        icon: FiTrendingUp,
        title: 'Sales',
        items: [
            {
                to: '/sales/quotation',
                label: 'Quotation',
                miniLetter: 'Q',
                module: 'quotations',
                createTo: '/sales/quotation/create',
                isActive: (p) => p.includes('/sales/quotation'),
            },
            {
                to: '/sales/proforma-invoice',
                label: 'Proforma Invoice',
                miniLetter: 'P',
                module: 'proforma-invoices',
                createTo: '/sales/proforma-invoice/create',
                isActive: (p) => p.includes('/sales/proforma-invoice'),
            },
            {
                to: '/sales/invoice',
                label: 'Invoice',
                miniLetter: 'I',
                module: 'invoices',
                createTo: '/sales/invoice/create',
                isActive: (p) => p.includes('/sales/invoice'),
            },
            {
                to: '/sales/challans',
                label: 'Challan',
                miniLetter: 'C',
                module: 'challans',
                createTo: '/sales/challans/create',
                isActive: (p) => p.includes('/sales/challans'),
            },
            {
                to: '/sales/eway-bill',
                label: 'E Way Bill',
                miniLetter: 'E',
                module: 'eway-bills',
                createTo: '/sales/eway-bill/create',
                isActive: (p) => p.includes('/sales/eway-bill'),
            },
        ],
    },
    {
        eventKey: 'sidebar-purchase',
        icon: FiShoppingCart,
        title: 'Purchase',
        items: [
            {
                to: '/purchase/purchase-order',
                label: 'Purchase Order',
                miniLetter: 'P',
                module: 'purchase-orders',
                createTo: '/purchase/purchase-order/create',
                isActive: (p) => p.includes('/purchase/purchase-order'),
            },
            {
                to: '/purchase/vendor-bills',
                label: 'Vendor Bills',
                miniLetter: 'V',
                module: 'vendor-bills',
                createTo: '/purchase/vendor-bills/create',
                isActive: (p) => p.includes('/purchase/vendor-bills'),
            },
        ],
    },
    {
        eventKey: 'sidebar-payments',
        icon: FiCreditCard,
        title: 'Payments',
        items: [
            {
                to: '/payments/receipts',
                label: 'Customer Receipts',
                miniLetter: 'R',
                module: 'payments',
                createTo: '/payments/receipts/create',
                isActive: (p) => p === '/payments' || p.startsWith('/payments/receipts'),
            },
            {
                to: '/payments/vendor-payments',
                label: 'Vendor Payments',
                miniLetter: 'P',
                module: 'payments',
                createTo: '/payments/vendor-payments/create',
                isActive: (p) => p.startsWith('/payments/vendor-payments'),
            },
        ],
    },
    {
        eventKey: 'sidebar-employees',
        icon: FiUsers,
        title: 'Employees & HR',
        items: [
            {
                to: '/dashboard/employee',
                label: 'Employee Directory',
                miniLetter: 'E',
                module: 'employees',
                createTo: '/dashboard/employee/create',
                isActive: (p) => p === '/dashboard/employee' || p === '/employee',
            },
            {
                to: '/dashboard/employee/attendance',
                label: 'Attendance Sheet',
                miniLetter: 'A',
                module: 'attendance',
                isActive: (p) => p.includes('/employee/attendance') && !p.includes('/attendance-summary'),
            },
            {
                to: '/dashboard/employee/attendance-summary',
                label: 'Attendance Summary',
                miniLetter: 'S',
                module: 'attendance',
                isActive: (p) => p.includes('/employee/attendance-summary'),
            },
            {
                to: '/dashboard/employee/shifts',
                label: 'Shifts & Rosters',
                miniLetter: 'R',
                module: 'shifts',
                isActive: (p) => p.includes('/employee/shifts'),
            },
            {
                to: '/dashboard/employee/leaves',
                label: 'Leave Requests',
                miniLetter: 'L',
                module: 'leaves',
                isActive: (p) => p.includes('/employee/leaves'),
            },
            {
                to: '/dashboard/employee/payroll',
                label: 'Payroll & Slips',
                miniLetter: 'P',
                module: 'payroll',
                isActive: (p) => p === '/dashboard/employee/payroll' || p === '/employee/payroll',
            },
            {
                to: '/dashboard/employee/advances',
                label: 'Advances & Loans',
                miniLetter: 'A',
                module: 'payroll',
                isActive: (p) => p.includes('/employee/advances'),
            },
            {
                to: '/dashboard/employee/salary-templates',
                label: 'Salary Templates',
                miniLetter: 'T',
                module: 'salary-templates',
                isActive: (p) => p.includes('/employee/salary-templates'),
            },
            {
                to: '/dashboard/employee/payroll-settings',
                label: 'Payroll Settings',
                miniLetter: 'S',
                module: 'payroll-settings',
                isActive: (p) => p.includes('/employee/payroll-settings'),
            },
        ],
    },
    {
        eventKey: 'sidebar-organization',
        icon: FiBriefcase,
        title: 'Organization',
        items: [
            {
                to: '/settings',
                label: 'Firm Settings & Numbering',
                miniLetter: 'S',
                module: 'firms',
                actions: ['read', 'update'],
                isActive: (p) => p.startsWith('/settings'),
            },
            {
                to: '/firms',
                label: 'Firms & Branches',
                miniLetter: 'F',
                module: 'firms',
                createTo: '/firms/create',
                isActive: (p) => p.startsWith('/firms'),
            },
            {
                to: '/parties',
                label: 'Parties & Customers',
                miniLetter: 'P',
                module: 'parties',
                createTo: '/parties/create',
                isActive: (p) => p === '/parties' || (p.startsWith('/parties') && !p.includes('party-roles')),
            },
            {
                to: '/parties/party-roles',
                label: 'Party Roles',
                miniLetter: 'R',
                module: 'parties',
                isActive: (p) => p.includes('party-roles'),
            },
        ],
    },
    {
        eventKey: 'sidebar-masters',
        icon: FiSliders,
        title: 'Masters',
        items: [
            {
                to: '/masters/products',
                label: 'Product Catalog',
                miniLetter: 'P',
                module: 'products',
                createTo: '/masters/products/create',
                isActive: (p) => p.startsWith('/masters/products'),
            },
            {
                to: '/masters/contact-roles',
                label: 'Contact Roles',
                miniLetter: 'C',
                module: 'masters',
                isActive: (p) => p.includes('/masters/contact-roles'),
            },
        ],
    },
    {
        eventKey: 'sidebar-user',
        icon: FiShield,
        title: 'Users',
        items: [
            {
                to: '/dashboard/app/user-list',
                label: 'User List',
                miniLetter: 'U',
                module: 'users',
                isActive: (p) => p === '/dashboard/app/user-list',
            },
            {
                to: '/dashboard/admin/roles-permissions',
                label: 'Roles & Permissions',
                miniLetter: 'R',
                module: 'users',
                isActive: (p) => p === '/admin/roles-permissions' || p === '/dashboard/admin/roles-permissions',
            },
            {
                to: '/dashboard/app/user-profile',
                label: 'User Profile',
                miniLetter: 'P',
                alwaysVisible: true,
                isActive: (p) => p === '/dashboard/app/user-profile',
            },
        ],
    },
];

const VerticalNav = memo(() => {
    const location = useLocation();
    const pathname = location.pathname;

    const { isSuperAdmin, can } = usePermission();

    const visibleSections = useMemo(() => {
        const hasItemAccess = (item) => {
            if (item.alwaysVisible || isSuperAdmin) return true;
            if (!item.module) return false;
            const actions = Array.isArray(item.actions) ? item.actions : [item.action || 'read'];
            return actions.some((act) => can(item.module, act));
        };

        return NAV_SECTIONS
            .map((section) => {
                const permittedItems = section.items
                    .filter(hasItemAccess)
                    .map((item) => ({
                        ...item,
                        resolvedCreateTo:
                            item.createTo && (isSuperAdmin || can(item.module, item.createAction || 'create'))
                                ? item.createTo
                                : null,
                    }));

                if (permittedItems.length === 0) return null;
                return { ...section, items: permittedItems };
            })
            .filter(Boolean);
    }, [isSuperAdmin, can]);

    // Determine current active section from URL
    const currentSectionKey = useMemo(() => {
        if (pathname.startsWith('/sales')) return 'sidebar-sales';
        if (pathname.startsWith('/purchase')) return 'sidebar-purchase';
        if (pathname.startsWith('/payments')) return 'sidebar-payments';
        if (pathname.includes('/employee')) return 'sidebar-employees';
        if (pathname.includes('/firms') || pathname.startsWith('/parties') || pathname.startsWith('/settings')) return 'sidebar-organization';
        if (pathname.startsWith('/masters')) return 'sidebar-masters';
        if (pathname.includes('/user') || pathname.includes('/admin/roles-permissions')) return 'sidebar-user';
        return null;
    }, [pathname]);

    const [activeSection, setActiveSection] = useState(currentSectionKey);

    useEffect(() => {
        if (currentSectionKey) {
            setActiveSection(currentSectionKey);
        }
    }, [currentSectionKey]);

    const handleToggle = (key) => {
        setActiveSection((prev) => (prev === key ? null : key));
    };

    return (
        <Fragment>
            <Accordion as="ul" className="navbar-nav iq-main-menu" activeKey={activeSection}>
                {/* Home / Overview */}
                <li className="nav-item static-item">
                    <span className="default-icon">Home</span>
                </li>

                {/* Dashboard */}
                <li className={`${pathname === '/dashboard' ? 'active' : ''} nav-item`}>
                    <Link
                        className={`${pathname === '/dashboard' ? 'active' : ''} nav-link`}
                        to="/dashboard"
                        title="Dashboard"
                    >
                        <i className="icon">
                            <FiGrid size={17} />
                        </i>
                        <span className="item-name">Dashboard</span>
                    </Link>
                </li>

                {/* Permission-Driven ERP Sections */}
                {visibleSections.map((section) => (
                    <Accordion.Item key={section.eventKey} as="li" eventKey={section.eventKey} bsPrefix="nav-item">
                        <CustomToggle
                            eventKey={section.eventKey}
                            icon={section.icon}
                            title={section.title}
                            onClick={() => handleToggle(section.eventKey)}
                        />
                        <Accordion.Collapse eventKey={section.eventKey}>
                            <ul className="sub-nav">
                                {section.items.map((item) => (
                                    <SubNavItem
                                        key={item.to}
                                        to={item.to}
                                        label={item.label}
                                        miniLetter={item.miniLetter}
                                        createTo={item.resolvedCreateTo}
                                        isActive={item.isActive(pathname)}
                                    />
                                ))}
                            </ul>
                        </Accordion.Collapse>
                    </Accordion.Item>
                ))}
            </Accordion>
        </Fragment>
    );
});

export default VerticalNav;
