const MAX_SAFE_PAISE = BigInt(Number.MAX_SAFE_INTEGER);

export function rupeesToPaise(value) {
  if (typeof value !== 'string' || !/^\d+(?:\.\d{1,2})?$/.test(value.trim())) {
    throw new TypeError('Enter a non-negative rupee amount with at most two decimal places');
  }

  const [rupees, fraction = ''] = value.trim().split('.');
  const paise = BigInt(rupees) * 100n + BigInt(fraction.padEnd(2, '0'));
  if (paise > MAX_SAFE_PAISE) throw new RangeError('Amount is too large');
  return Number(paise);
}

export function paiseToRupees(paise, { currency = false } = {}) {
  if (!Number.isSafeInteger(paise)) throw new TypeError('Paise must be a safe integer');

  const amount = BigInt(Math.abs(paise));
  const rupees = amount / 100n;
  const fraction = String(amount % 100n).padStart(2, '0');
  const formattedRupees = currency
    ? new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(rupees)
    : rupees.toLocaleString('en-IN');
  return `${paise < 0 ? '-' : ''}${formattedRupees}.${fraction}`;
}
