import { calculateLineItemTotals } from './useQuotationCalculation';

describe('calculateLineItemTotals - row discount recalculation', () => {
    test('resets discountPercent and discountAmount to 0 and recalculates taxableAmount when discountPercent is cleared or set to 0', () => {
        const baseItem = {
            itemName: 'CNC Shaft',
            qty: 2,
            rate: 500,
            discountPercent: 0,
            discountAmount: 0,
            taxRate: 18
        };

        const initial = calculateLineItemTotals(baseItem, false);
        expect(initial.subTotal).toBe(1000);
        expect(initial.discountAmount).toBe(0);
        expect(initial.taxableAmount).toBe(1000);
        expect(initial.cgst).toBe(90);
        expect(initial.sgst).toBe(90);
        expect(initial.total).toBe(1180);

        const withDiscount = calculateLineItemTotals({ ...initial, discountPercent: '10' }, false);
        expect(withDiscount.discountPercent).toBe(10);
        expect(withDiscount.discountAmount).toBe(100);
        expect(withDiscount.taxableAmount).toBe(900);
        expect(withDiscount.cgst).toBe(81);
        expect(withDiscount.sgst).toBe(81);
        expect(withDiscount.total).toBe(1062);

        const cleared = calculateLineItemTotals({ ...withDiscount, discountPercent: '' }, false);
        expect(cleared.discountPercent).toBe(0);
        expect(cleared.discountAmount).toBe(0);
        expect(cleared.taxableAmount).toBe(1000);
        expect(cleared.cgst).toBe(90);
        expect(cleared.sgst).toBe(90);
        expect(cleared.total).toBe(1180);

        const zeroed = calculateLineItemTotals({ ...withDiscount, discountPercent: '0' }, false);
        expect(zeroed.discountPercent).toBe(0);
        expect(zeroed.discountAmount).toBe(0);
        expect(zeroed.taxableAmount).toBe(1000);
        expect(zeroed.total).toBe(1180);
    });
});
