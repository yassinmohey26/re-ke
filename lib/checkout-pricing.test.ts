import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CheckoutPricingError,
  resolveServerCheckout,
  sanitizeExtraIds,
  validateExtraSelection,
  validateParticipantQuantities,
} from './checkout-pricing';
import { calculateDepositAmount, toStripeCents } from './participant-pricing';
import { getTourPricingTiers, getTourStartingPrice } from './tour-pricing';
import { computeTierPrice, type TourChildDiscount } from './child-discounts';
import { parseDiscount } from './tour-discount';

// Server-loaded database rows (shapes returned by Supabase for this tour).
const tour = { price: 100, max_guests: 8 };
const participantRows = [
  { person_type: 'adult', price: 50, currency: 'EUR', min_age: 12, max_age: 120, is_active: true },
  { person_type: 'child', price: 25, currency: 'EUR', min_age: 3, max_age: 11, is_active: true },
  { person_type: 'infant', price: 0, currency: 'EUR', min_age: 0, max_age: 2, is_active: true },
];
// Active extras approved by the database FOR THIS TOUR. An extra belonging to
// a different tour is never present in this list.
const approvedExtras = [
  { id: 'extra-1', name: 'Hotel Transfer', price: 15 },
  { id: 'extra-2', name: 'Lunch', price: 9.5 },
];

const baseArgs = {
  tour,
  participantRows,
  quantities: { adult: 2, child: 1, infant: 1 },
  requestedExtraIds: ['extra-1'],
  approvedExtras,
};

test('server total includes participant prices and approved extras', () => {
  const { calculation, guests, legacyFallback } = resolveServerCheckout(baseArgs);
  assert.equal(guests, 4);
  assert.equal(legacyFallback, false);
  assert.equal(calculation.participantSubtotal, 125); // 2×50 + 1×25 + 1×0
  assert.equal(calculation.extrasSubtotal, 45); // 15 × 3 paying guests (infants excluded)
  assert.equal(calculation.subtotal, 170);
});

test('free infants contribute nothing to the total', () => {
  const { calculation } = resolveServerCheckout({
    ...baseArgs,
    quantities: { adult: 1, child: 0, infant: 3 },
    requestedExtraIds: [],
  });
  const infantLine = calculation.lines.find((line) => line.personType === 'infant');
  assert.equal(infantLine?.unitPrice, 0);
  assert.equal(infantLine?.subtotal, 0);
  assert.equal(calculation.subtotal, 50);
  assert.equal(calculation.extrasSubtotal, 0);
});

test('a tampered client total can never influence the result', () => {
  // The client claims a 1 € total; resolveServerCheckout has no total input,
  // so the extra property is ignored and the DB-derived total wins.
  const tampered = { ...baseArgs, totalPrice: 1 };
  const honest = resolveServerCheckout(baseArgs);
  const attacked = resolveServerCheckout(tampered);
  assert.equal(attacked.calculation.subtotal, honest.calculation.subtotal);
  assert.equal(attacked.calculation.subtotal, 170);
});

test('tampered extra prices are ignored — database price wins', () => {
  // Even if the browser claimed extra-1 costs 0.01 €, only the approved DB
  // rows enter the calculation.
  const { calculation } = resolveServerCheckout({
    ...baseArgs,
    quantities: { adult: 1, child: 0, infant: 0 },
  });
  const extra = calculation.extras.find((e) => e.id === 'extra-1');
  assert.equal(extra?.unitPrice, 15);
  assert.equal(extra?.quantity, 1);
  assert.equal(extra?.subtotal, 15);
  assert.equal(calculation.extrasSubtotal, 15);
});

test('unauthorized extra ID is rejected', () => {
  assert.throws(
    () => resolveServerCheckout({ ...baseArgs, requestedExtraIds: ['forged-id'] }),
    (error: unknown) => error instanceof CheckoutPricingError && error.message === 'Invalid extra selected'
  );
});

test('extra belonging to another tour is rejected', () => {
  // 'extra-other-tour' exists in tour_extras but was not returned for THIS
  // tour (the query filters by tour_id), so it must be rejected.
  assert.throws(
    () => resolveServerCheckout({ ...baseArgs, requestedExtraIds: ['extra-other-tour'] }),
    CheckoutPricingError
  );
  assert.throws(
    () => validateExtraSelection(['extra-other-tour'], approvedExtras),
    CheckoutPricingError
  );
});

test('duplicate extra IDs are rejected', () => {
  assert.throws(
    () => validateExtraSelection(['extra-1', 'extra-1'], approvedExtras),
    (error: unknown) => error instanceof CheckoutPricingError && error.message === 'Duplicate extras are not allowed'
  );
});

test('inactive extra is rejected (absent from approved rows)', () => {
  assert.throws(
    () => validateExtraSelection(['inactive-extra'], approvedExtras),
    CheckoutPricingError
  );
});

test('display-only participant rows (_adults etc.) are stripped', () => {
  assert.deepEqual(
    sanitizeExtraIds(['extra-1', '_adults', '_children', '_infants', '']),
    ['extra-1']
  );
});

test('missing child override uses the child discount tier', () => {
  const rowsWithoutChild = participantRows.filter((row) => row.person_type !== 'child');
  const { calculation } = resolveServerCheckout({ ...baseArgs, participantRows: rowsWithoutChild });
  assert.equal(calculation.lines.find(line => line.personType === 'child')?.unitPrice, 25);
  assert.equal(calculation.subtotal, 170);
});

test('group price overrides a stale adult row for both display and checkout', () => {
  const { calculation } = resolveServerCheckout({
    ...baseArgs,
    tour: { price: 220, max_guests: 8, discount: {
      active: false, percentage: 0,
      pricingTiers: [{ min: 1, max: 1, price: 450 }, { min: 2, max: 2, price: 300 }],
    } },
    participantRows: participantRows.filter(row => row.person_type === 'adult'),
    requestedExtraIds: [],
  });
  assert.equal(calculation.lines.find(line => line.personType === 'adult')?.unitPrice, 300);
  assert.equal(calculation.lines.find(line => line.personType === 'child')?.unitPrice, 150);
  assert.equal(calculation.subtotal, 750);
});

test('per-tier discount and custom child discount affect server total', () => {
  const { calculation } = resolveServerCheckout({
    ...baseArgs,
    tour: { price: 220, max_guests: 8, discount: {
      active: true, percentage: 10, tierPrices: [null, 270],
      pricingTiers: [{ min: 1, max: 1, price: 450 }, { min: 2, max: 2, price: 300 }],
    } },
    participantRows: [],
    childDiscountRows: [
      { age_from: 0, age_to: 2, discount_type: 'free', discount_value: null, sort_order: 0 },
      { age_from: 3, age_to: 10, discount_type: 'fixed_price', discount_value: 40, sort_order: 1 },
      { age_from: 11, age_to: null, discount_type: 'full_price', discount_value: null, sort_order: 2 },
    ],
    requestedExtraIds: [],
  });
  assert.equal(calculation.lines.find(line => line.personType === 'adult')?.unitPrice, 270);
  assert.equal(calculation.lines.find(line => line.personType === 'child')?.unitPrice, 36); // 40 € follows the 300 → 270 sale
  assert.equal(calculation.subtotal, 576);
});

test('structured group prices take priority over an older HTML table', () => {
  const html = '<table class="tour-pricing-table"><tr><th>Teilnehmer</th><th>Preis pro Person</th></tr><tr><td>2 Personen</td><td>170 € p. P.</td></tr></table>';
  const structured = getTourPricingTiers({ pricingTiers: [{ min: 2, max: 2, price: 300 }] }, html);
  assert.equal(structured[0].pricePerPerson, 300);
  const legacy = getTourPricingTiers(null, html);
  assert.equal(legacy[0].pricePerPerson, 170);
});

test('tour card starting price comes from the same group tiers as checkout', () => {
  const starting = getTourStartingPrice({
    basePrice: 220,
    maxGuests: 8,
    discount: { active: false, percentage: 0, pricingTiers: [
      { min: 1, max: 1, price: 450 },
      { min: 2, max: 2, price: 300 },
      { min: 3, max: 8, price: 195 },
    ] },
    participantPrices: { adult: { price: 220 } },
  });
  assert.equal(starting?.price, 195);
});

test('legacy fallback: tour.price for adults, half for children, infants free', () => {
  const { calculation, legacyFallback } = resolveServerCheckout({
    ...baseArgs,
    participantRows: [],
    requestedExtraIds: [],
  });
  assert.equal(legacyFallback, true);
  assert.equal(calculation.participantSubtotal, 250); // 2×100 + 1×50 + 1×0
  assert.equal(calculation.subtotal, 250);
});

test('quantity rules: at least one adult, max guests, integers only', () => {
  assert.throws(
    () => validateParticipantQuantities({ adult: 0, child: 2, infant: 0 }, 8),
    (error: unknown) => error instanceof CheckoutPricingError && error.message === 'At least one adult is required'
  );
  assert.throws(() => validateParticipantQuantities({ adult: 5, child: 3, infant: 2 }, 8), CheckoutPricingError);
  assert.throws(() => validateParticipantQuantities({ adult: -1, child: 0, infant: 0 }, 8), CheckoutPricingError);
  assert.throws(() => validateParticipantQuantities({ adult: 1.5, child: 0, infant: 0 } as never, 8), CheckoutPricingError);
  assert.equal(validateParticipantQuantities({ adult: 6, child: 1, infant: 1 }, 8), 8);
  assert.equal(validateParticipantQuantities({ adult: 1, child: 0, infant: 0 }, null), 1); // default max
});

test('deposit is a rounded 30% of the server total', () => {
  assert.equal(calculateDepositAmount(170), 51);
  assert.equal(calculateDepositAmount(100), 30);
  assert.equal(calculateDepositAmount(19.99), 6); // 5.997 → 6.00
  assert.equal(toStripeCents(calculateDepositAmount(170)), 5100);
});

test('decimal prices round correctly to Stripe cents', () => {
  const decimalRows = [
    { person_type: 'adult', price: 19.95, currency: 'EUR', min_age: 12, max_age: 120, is_active: true },
    { person_type: 'child', price: 9.99, currency: 'EUR', min_age: 3, max_age: 11, is_active: true },
    { person_type: 'infant', price: 0, currency: 'EUR', min_age: 0, max_age: 2, is_active: true },
  ];
  const { calculation } = resolveServerCheckout({
    ...baseArgs,
    participantRows: decimalRows,
    requestedExtraIds: ['extra-2'], // 9.50 × 3 paying guests = 28.5
  });
  assert.equal(calculation.participantSubtotal, 49.89); // 2×19.95 + 9.99
  assert.equal(calculation.extrasSubtotal, 28.5);
  assert.equal(calculation.subtotal, 78.39);
  assert.equal(toStripeCents(calculation.subtotal), 7839);
  assert.equal(toStripeCents(19.99), 1999);
  assert.equal(toStripeCents(0.1 + 0.2), 30); // floating-point safe rounding
});

// ── Tour discounts ──────────────────────────────────────────────────

const groupPrices = [{ min: 1, max: 1, price: 120 }, { min: 2, max: 3, price: 80 }, { min: 4, max: 6, price: 60 }];

function charge(discount: unknown, options: { rows?: Record<string, unknown>[]; childTiers?: TourChildDiscount[]; adult?: number } = {}) {
  const { calculation } = resolveServerCheckout({
    tour: { price: 100, max_guests: 8, discount },
    participantRows: options.rows ?? [],
    childDiscountRows: options.childTiers ?? [],
    quantities: { adult: options.adult ?? 2, child: 1, infant: 0 },
    requestedExtraIds: [],
    approvedExtras: [],
  });
  return calculation.lines.slice(0, 2).map((line) => line.unitPrice);
}

const adultRow = { person_type: 'adult', price: 100, currency: 'EUR', min_age: 11, max_age: 120, is_active: true };
const childRow = { ...adultRow, person_type: 'child', price: 37.5, min_age: 3, max_age: 10 };
const fixedChildTier: TourChildDiscount = { age_from: 3, age_to: 10, discount_type: 'fixed_price', discount_value: 60, sort_order: 0 };

test('a percentage sale also reduces child prices set in euros', () => {
  const sale = { active: true, type: 'percentage', percentage: 20 };
  assert.deepEqual(charge(sale), [80, 40]);
  assert.deepEqual(charge(sale, { rows: [adultRow, childRow] }), [80, 30]);
  assert.deepEqual(charge(sale, { childTiers: [fixedChildTier] }), [80, 48]);
  assert.deepEqual(charge({ ...sale, active: false }, { rows: [adultRow, childRow] }), [100, 37.5]);
});

test('a typed sale price is charged and the child follows by the same share', () => {
  const sale = { active: true, type: 'fixed', percentage: 0, salePrice: 74.5 };
  assert.deepEqual(charge(sale, { rows: [adultRow, childRow] }), [74.5, 27.94]);
  assert.deepEqual(charge({ ...sale, childPrice: 20 }, { rows: [adultRow, childRow] }), [74.5, 20]);
});

test('typed group prices apply per group size and empty ones stay normal', () => {
  const sale = { active: true, type: 'fixed', percentage: 0, tierPrices: [null, 70, 45], pricingTiers: groupPrices };
  assert.equal(charge(sale, { adult: 1 })[0], 120);
  assert.equal(charge(sale, { adult: 2 })[0], 70);
  assert.equal(charge(sale, { adult: 5 })[0], 45);
  assert.equal(charge(sale, { adult: 7 })[0], 45); // above the last row = last row
});

test('a sale never raises a price', () => {
  assert.deepEqual(charge({ active: true, type: 'fixed', percentage: 0, salePrice: 150 }, { rows: [adultRow, childRow] }), [100, 37.5]);
});

test('sales saved before typed prices existed keep working', () => {
  const sale = { active: true, percentage: 10, tierPrices: [null, 70, null], pricingTiers: groupPrices };
  assert.equal(charge(sale, { adult: 1 })[0], 108);
  assert.equal(charge(sale, { adult: 2 })[0], 70);
});

test('the sale badge matches the shown price', () => {
  const badge = (discount: unknown) => getTourStartingPrice({ basePrice: 100, maxGuests: 8, discount: parseDiscount(discount) })?.discountPercent;
  assert.equal(badge({ active: true, percentage: 15 }), 15);
  assert.equal(badge({ active: true, type: 'fixed', percentage: 0, salePrice: 80 }), 20);
  assert.equal(badge({ active: true, type: 'fixed', percentage: 0, tierPrices: [null, null, 45], pricingTiers: groupPrices }), 25);
  assert.equal(badge({ active: true, type: 'fixed', percentage: 0, tierPrices: [100, null, null], pricingTiers: groupPrices }), null);
  assert.equal(badge({ active: true, percentage: 0 }), null);
});

test('a child tier of 30% means 30% off', () => {
  assert.equal(computeTierPrice({ ...fixedChildTier, discount_type: 'percentage', discount_value: 30 }, 100), 70);
});
