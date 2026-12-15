import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import QuickPaymentModal from './QuickPaymentModal';

const mockCreatePayment = { mutate: jest.fn(), isPending: false };
const mockNextReceipt = { data: 'REC-001' };
const mockPaymentModes = { data: [{ id: 1, name: 'Cash' }] };
const mockInvoiceById = { data: null };

jest.mock('../../hooks/usePaymentApi', () => ({
    useCreatePayment: () => mockCreatePayment,
    useNextReceiptNumber: () => mockNextReceipt
}));

jest.mock('../../../dashboard/hooks/api.hooks', () => ({
    usePaymentMode: () => mockPaymentModes
}));

jest.mock('../../../invoice/hooks/useApi', () => ({
    useInvoiceById: () => mockInvoiceById
}));

describe('QuickPaymentModal cash amount onChange behavior', () => {
    test('sets cash amount to "0" via RHF onChange when cleared after entering write-off amount', async () => {
        const invoice = {
            id: 101,
            invoiceNo: 'INV-001',
            partyId: 10,
            customerName: 'Test Customer',
            total: 100,
            paidAmount: 0,
            balanceAmount: 100
        };

        render(<QuickPaymentModal show={true} onHide={jest.fn()} invoice={invoice} />);

        // Expand TDS & Write-off section
        fireEvent.click(screen.getByText(/TDS Deductions & Write-off Adjustments/i));

        const writeOffInput = screen.getByLabelText(/Write-off \/ Discount/i);
        fireEvent.change(writeOffInput, { target: { value: '1' } });

        const cashInput = document.getElementById('heroTotalAmount');
        fireEvent.change(cashInput, { target: { value: '' } });

        await waitFor(() => {
            expect(cashInput.value).toBe('0');
        });
    });
});
