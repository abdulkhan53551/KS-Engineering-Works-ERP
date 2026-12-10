import React from 'react'
import Index from '../views/dashboard/index'
// import { Switch, Route } from 'react-router-dom'
// user
import UserProfile from '../views/dashboard/app/user-profile';
import UserAdd from '../views/dashboard/app/user-add';
import UserList from '../views/dashboard/app/user-list';
import Default from '../layouts/dashboard/default';
import ProtectedRoute from '../providers/ProtectedRoute';
import FirmList from '../views/firms/FirmList';
import FirmForm from '../views/firms/FirmForm';
import SettingsPage from '../views/settings/pages/SettingsPage';
import InvoiceChallan from '../views/invoice-challan/pages/InvoiceChallanForm';
import InvoiceForm from '../views/invoice/pages/InvoiceForm';
import InvoiceList from '../views/invoice/pages/InvoiceList';
import QuotationList from '../views/quotation/pages/QuotationList';
import QuotationForm from '../views/quotation/pages/QuotationForm';
import ProformaList from '../views/proforma-invoice/pages/ProformaList';
import ProformaForm from '../views/proforma-invoice/pages/ProformaForm';
import InvoiceChallanList from '../views/invoice-challan/pages/InvoiceChallanList';
import EwayBillForm from '../views/eway-bill/pages/EwayBillForm';
import EwayBillList from '../views/eway-bill/pages/EwayBillList';
import PurchaseOrderForm from '../views/purchase-order/pages/PurchaseOrderForm';
import PurchaseOrderList from '../views/purchase-order/pages/PurchaseOrderList';
import PartyList from '../views/party/pages/PartyList';
import PartyForm from '../views/party/pages/PartyForm';
import PartyLedgerPage from '../views/party/pages/PartyLedgerPage';
import ContactRoleList from '../views/masters/contact-roles/pages/ContactRoleList';
import PartyRoleList from '../views/masters/party-roles/pages/PartyRoleList';
import ProductList from '../views/products/pages/ProductList';
import ProductForm from '../views/products/pages/ProductForm';
import ProductView from '../views/products/pages/ProductView';
import PaymentReceiptList from '../views/payments/pages/PaymentReceiptList';
import PaymentReceiptForm from '../views/payments/pages/PaymentReceiptForm';
import PaymentReceiptDetail from '../views/payments/pages/PaymentReceiptDetail';
import VendorBillList from '../views/vendor-bills/pages/VendorBillList';
import VendorBillForm from '../views/vendor-bills/pages/VendorBillForm';
import VendorBillDetail from '../views/vendor-bills/pages/VendorBillDetail';
import VendorPaymentList from '../views/payments/pages/VendorPaymentList';
import VendorPaymentForm from '../views/payments/pages/VendorPaymentForm';
import VendorPaymentDetail from '../views/payments/pages/VendorPaymentDetail';
import RolesPermissionStudio from '../views/admin/roles-permissions/RolesPermissionStudio';

// Employee & Payroll Management
import EmployeeList from '../views/employee/directory/pages/EmployeeList';
import EmployeeForm from '../views/employee/directory/pages/EmployeeForm';
import EmployeeDetail from '../views/employee/directory/pages/EmployeeDetail';
import AttendanceSheet from '../views/employee/attendance/pages/AttendanceSheet';
import AttendanceSummary from '../views/employee/attendance/pages/AttendanceSummary';
import ShiftList from '../views/employee/shifts/pages/ShiftList';
import LeaveList from '../views/employee/leaves/pages/LeaveList';
import PayrollRun from '../views/employee/payroll/pages/PayrollRun';
import PayrollSettings from '../views/employee/payroll/pages/PayrollSettings';
import SalaryTemplates from '../views/employee/payroll/pages/SalaryTemplates';
import SalarySlipView from '../views/employee/payroll/pages/SalarySlipView';
import AdvanceList from '../views/employee/advances/pages/AdvanceList';


const guardRoute = (moduleName, action, element) => (
    <ProtectedRoute module={moduleName} action={action}>
        {element}
    </ProtectedRoute>
);

export const DefaultRouter = [
    {
        element: <ProtectedRoute />,
        children: [
            {
                path: '/',
                element: <Default />,
                children: [
                    { path: 'dashboard', element: <Index /> },

                    /* Organization */
                    // Settings Route
                    { path: 'settings', element: guardRoute('firms', ['read', 'update'], <SettingsPage />) },

                    // Firm Routes
                    { path: 'firms', element: guardRoute('firms', 'read', <FirmList />) },
                    { path: 'firms/create', element: guardRoute('firms', 'create', <FirmForm mode="create" />) },
                    { path: 'firms/:id/edit', element: guardRoute('firms', 'update', <FirmForm mode="edit" />) },

                    // Party Routes
                    { path: 'parties', element: guardRoute('parties', 'read', <PartyList />) },
                    { path: 'parties/create', element: guardRoute('parties', 'create', <PartyForm mode="create" />) },
                    { path: 'parties/:id/edit', element: guardRoute('parties', 'update', <PartyForm mode="edit" />) },
                    { path: 'parties/:id/ledger', element: guardRoute('parties', 'read', <PartyLedgerPage />) },
                    { path: 'parties/party-roles', element: guardRoute('parties', 'read', <PartyRoleList />) },
                    { path: 'organization/party-roles', element: guardRoute('parties', 'read', <PartyRoleList />) },

                    /* Masters */
                    { path: 'masters/products', element: guardRoute('products', 'read', <ProductList />) },
                    { path: 'masters/products/create', element: guardRoute('products', 'create', <ProductForm mode="create" />) },
                    { path: 'masters/products/:id/edit', element: guardRoute('products', 'update', <ProductForm mode="edit" />) },
                    { path: 'masters/products/:id', element: guardRoute('products', 'read', <ProductView />) },
                    { path: 'masters/contact-roles', element: guardRoute('masters', 'read', <ContactRoleList />) },

                    /* Sales */
                    // Quotation Routes
                    { path: 'sales/quotation', element: guardRoute('quotations', 'read', <QuotationList />) },
                    { path: 'sales/quotation/create', element: guardRoute('quotations', 'create', <QuotationForm mode="create" />) },
                    { path: 'sales/quotation/:id/edit', element: guardRoute('quotations', 'update', <QuotationForm mode="edit" />) },
                    { path: 'sales/quotation/:id/duplicate', element: guardRoute('quotations', 'create', <QuotationForm mode="duplicate" />) },

                    // Proforma Invoice Routes
                    { path: 'sales/proforma-invoice', element: guardRoute('proforma-invoices', 'read', <ProformaList />) },
                    { path: 'sales/proforma-invoice/create', element: guardRoute('proforma-invoices', 'create', <ProformaForm mode="create" />) },
                    { path: 'sales/proforma-invoice/:id/edit', element: guardRoute('proforma-invoices', 'update', <ProformaForm mode="edit" />) },
                    { path: 'sales/proforma-invoice/:id/duplicate', element: guardRoute('proforma-invoices', 'create', <ProformaForm mode="duplicate" />) },

                    // Invoice Routes
                    { path: 'sales/invoice', element: guardRoute('invoices', 'read', <InvoiceList />) },
                    { path: 'sales/invoice/create', element: guardRoute('invoices', 'create', <InvoiceForm mode="create" />) },
                    { path: 'sales/invoice/:id/edit', element: guardRoute('invoices', 'update', <InvoiceForm mode="edit" />) },
                    { path: 'sales/invoice/:id/duplicate', element: guardRoute('invoices', 'create', <InvoiceForm mode="duplicate" />) },

                    // Challan Routes
                    { path: 'sales/challans', element: guardRoute('challans', 'read', <InvoiceChallanList />) },
                    { path: 'sales/challans/create', element: guardRoute('challans', 'create', <InvoiceChallan mode="create" />) },
                    { path: 'sales/challans/:id/edit', element: guardRoute('challans', 'update', <InvoiceChallan mode="edit" />) },

                    // Eway bill Routes
                    { path: 'sales/eway-bill', element: guardRoute('eway-bills', 'read', <EwayBillList />) },
                    { path: 'sales/eway-bill/create', element: guardRoute('eway-bills', 'create', <EwayBillForm mode="create" />) },
                    { path: 'sales/eway-bill/:id/edit', element: guardRoute('eway-bills', 'update', <EwayBillForm mode="edit" />) },

                    /* Purchase */
                    // Purchase order Routes
                    { path: 'purchase/purchase-order', element: guardRoute('purchase-orders', 'read', <PurchaseOrderList />) },
                    { path: 'purchase/purchase-order/create', element: guardRoute('purchase-orders', 'create', <PurchaseOrderForm mode="create" />) },
                    { path: 'purchase/purchase-order/:id/edit', element: guardRoute('purchase-orders', 'update', <PurchaseOrderForm mode="edit" />) },

                    // Vendor Bills (Accounts Payable) Routes
                    { path: 'purchase/vendor-bills', element: guardRoute('vendor-bills', 'read', <VendorBillList />) },
                    { path: 'purchase/vendor-bills/create', element: guardRoute('vendor-bills', 'create', <VendorBillForm mode="create" />) },
                    { path: 'purchase/vendor-bills/:id', element: guardRoute('vendor-bills', 'read', <VendorBillDetail />) },
                    { path: 'purchase/vendor-bills/:id/edit', element: guardRoute('vendor-bills', 'update', <VendorBillForm mode="edit" />) },

                    /* Payments */
                    // Customer Receipts (Inward)
                    { path: 'payments', element: guardRoute('payments', 'read', <PaymentReceiptList />) },
                    { path: 'payments/receipts', element: guardRoute('payments', 'read', <PaymentReceiptList />) },
                    { path: 'payments/receipts/create', element: guardRoute('payments', 'create', <PaymentReceiptForm />) },
                    { path: 'payments/receipts/:id', element: guardRoute('payments', 'read', <PaymentReceiptDetail />) },

                    // Vendor Payments (Outward)
                    { path: 'payments/vendor-payments', element: guardRoute('payments', 'read', <VendorPaymentList />) },
                    { path: 'payments/vendor-payments/create', element: guardRoute('payments', 'create', <VendorPaymentForm />) },
                    { path: 'payments/vendor-payments/:id', element: guardRoute('payments', 'read', <VendorPaymentDetail />) },

                    /* Employee & Payroll Management */
                    { path: 'employee', element: <ProtectedRoute module="employees" action="read"><EmployeeList /></ProtectedRoute> },
                    { path: 'employee/create', element: <ProtectedRoute module="employees" action="create"><EmployeeForm mode="create" /></ProtectedRoute> },
                    { path: 'employee/:id/edit', element: <ProtectedRoute module="employees" action="update"><EmployeeForm mode="edit" /></ProtectedRoute> },
                    { path: 'employee/:id', element: <ProtectedRoute module="employees" action="read"><EmployeeDetail /></ProtectedRoute> },
                    { path: 'employee/attendance', element: <ProtectedRoute module="attendance" action="read"><AttendanceSheet /></ProtectedRoute> },
                    { path: 'employee/attendance-summary', element: <ProtectedRoute module="attendance" action="read"><AttendanceSummary /></ProtectedRoute> },
                    { path: 'employee/shifts', element: <ProtectedRoute module="shifts" action="read"><ShiftList /></ProtectedRoute> },
                    { path: 'employee/leaves', element: <ProtectedRoute module="leaves" action="read"><LeaveList /></ProtectedRoute> },
                    { path: 'employee/payroll', element: <ProtectedRoute module="payroll" action="read"><PayrollRun /></ProtectedRoute> },
                    { path: 'employee/payroll-settings', element: <ProtectedRoute module="payroll-settings" action="read"><PayrollSettings /></ProtectedRoute> },
                    { path: 'employee/salary-templates', element: <ProtectedRoute module="salary-templates" action="read"><SalaryTemplates /></ProtectedRoute> },
                    { path: 'employee/salary-slip/:id', element: <ProtectedRoute module="payroll" action="read"><SalarySlipView /></ProtectedRoute> },
                    { path: 'employee/advances', element: <ProtectedRoute module="payroll" action="read"><AdvanceList /></ProtectedRoute> },

                    // Also support /dashboard/employee/* paths
                    { path: 'dashboard/employee', element: <ProtectedRoute module="employees" action="read"><EmployeeList /></ProtectedRoute> },
                    { path: 'dashboard/employee/create', element: <ProtectedRoute module="employees" action="create"><EmployeeForm mode="create" /></ProtectedRoute> },
                    { path: 'dashboard/employee/:id/edit', element: <ProtectedRoute module="employees" action="update"><EmployeeForm mode="edit" /></ProtectedRoute> },
                    { path: 'dashboard/employee/:id', element: <ProtectedRoute module="employees" action="read"><EmployeeDetail /></ProtectedRoute> },
                    { path: 'dashboard/employee/attendance', element: <ProtectedRoute module="attendance" action="read"><AttendanceSheet /></ProtectedRoute> },
                    { path: 'dashboard/employee/attendance-summary', element: <ProtectedRoute module="attendance" action="read"><AttendanceSummary /></ProtectedRoute> },
                    { path: 'dashboard/employee/shifts', element: <ProtectedRoute module="shifts" action="read"><ShiftList /></ProtectedRoute> },
                    { path: 'dashboard/employee/leaves', element: <ProtectedRoute module="leaves" action="read"><LeaveList /></ProtectedRoute> },
                    { path: 'dashboard/employee/payroll', element: <ProtectedRoute module="payroll" action="read"><PayrollRun /></ProtectedRoute> },
                    { path: 'dashboard/employee/payroll-settings', element: <ProtectedRoute module="payroll-settings" action="read"><PayrollSettings /></ProtectedRoute> },
                    { path: 'dashboard/employee/salary-templates', element: <ProtectedRoute module="salary-templates" action="read"><SalaryTemplates /></ProtectedRoute> },
                    { path: 'dashboard/employee/salary-slip/:id', element: <ProtectedRoute module="payroll" action="read"><SalarySlipView /></ProtectedRoute> },
                    { path: 'dashboard/employee/advances', element: <ProtectedRoute module="payroll" action="read"><AdvanceList /></ProtectedRoute> },
                    // User Management & Security
                    {
                        path: 'dashboard/app/user-profile',
                        element: <ProtectedRoute><UserProfile /></ProtectedRoute>
                    },
                    {
                        path: 'dashboard/app/user-add',
                        element: <ProtectedRoute module="users" action="create"><UserAdd /></ProtectedRoute>
                    },
                    {
                        path: 'dashboard/app/user-list',
                        element: <ProtectedRoute module="users" action="read"><UserList /></ProtectedRoute>
                    },
                    {
                        path: 'dashboard/admin/roles-permissions',
                        element: <ProtectedRoute module="users" action="read"><RolesPermissionStudio /></ProtectedRoute>
                    },
                    {
                        path: 'admin/roles-permissions',
                        element: <ProtectedRoute module="users" action="read"><RolesPermissionStudio /></ProtectedRoute>
                    }
                ]
            }
        ]
    }
];
