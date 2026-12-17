import { describe, expect, it } from 'vitest';
import { paiseToRupees, rupeesToPaise } from './money.js';

describe('rupeesToPaise', () => {
  it('converts whole and decimal rupees without float arithmetic', () => {
    expect(rupeesToPaise('9000')).toBe(900000);
    expect(rupeesToPaise('3334.01')).toBe(333401);
    expect(rupeesToPaise('0.5')).toBe(50);
  });

  it('rejects invalid input and precision beyond paise', () => {
    for (const value of ['1.001', '-2', '1e2', '1,000.00', '']) {
      expect(() => rupeesToPaise(value)).toThrow();
    }
    expect(() => rupeesToPaise('90071992547409.92')).toThrow(RangeError);
  });
});

describe('paiseToRupees', () => {
  it('formats exact paise and balances without rounding', () => {
    expect(paiseToRupees(333401)).toBe('3,334.01');
    expect(paiseToRupees(-50)).toBe('-0.50');
    expect(paiseToRupees(900000, { currency: true })).toBe('₹9,000.00');
  });

  it('rejects values that are not safe integer paise', () => {
    expect(() => paiseToRupees(1.5)).toThrow(TypeError);
    expect(() => paiseToRupees(Number.MAX_SAFE_INTEGER + 1)).toThrow(TypeError);
  });
});
