import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS, SEED_ORDERS } from '../data/products';
import {
  addToCart,
  calculateCartTotals,
  createOrder,
  filterProducts,
  findOrderById,
  formatTaka,
  pushRecentProductId,
  sanitizeAssetUrl,
  sanitizeExternalUrl,
  sanitizeHexColor,
  updateCartQuantity,
  validateCheckoutInput,
  validateSignupInput,
} from './storeLogic';

test('formatTaka formats numbers with comma separator and Taka sign', () => {
  assert.equal(formatTaka(499), '499৳');
  assert.equal(formatTaka(1259), '1,259৳');
});

test('cart operations add, merge by product+size, and calculate delivery totals', () => {
  let cart = addToCart([], PRODUCTS[0], 'L', 1);
  cart = addToCart(cart, PRODUCTS[0], 'L', 2);
  cart = addToCart(cart, PRODUCTS[1], 'M', 1);

  assert.equal(cart.length, 2);
  assert.equal(cart[0].quantity, 3);

  const dhakaTotals = calculateCartTotals(cart, 'dhaka');
  assert.equal(dhakaTotals.itemCount, 4);
  assert.equal(dhakaTotals.subtotal, 499 * 4);
  assert.equal(dhakaTotals.deliveryFee, 70);
  assert.equal(dhakaTotals.total, 499 * 4 + 70);

  const outsideTotals = calculateCartTotals(cart, 'outside');
  assert.equal(outsideTotals.deliveryFee, 130);

  cart = updateCartQuantity(cart, PRODUCTS[0].id, 'L', 0);
  assert.equal(cart.length, 1);
});

test('filterProducts filters by category and search query', () => {
  const eidItems = filterProducts(PRODUCTS, { category: 'eid' });
  assert.equal(eidItems.length, 8);

  const bestItems = filterProducts(PRODUCTS, { category: 'best-selling' });
  assert.equal(bestItems.length, 4);

  const searchResult = filterProducts(PRODUCTS, { query: '506' });
  assert.equal(searchResult.length, 1);
  assert.equal(searchResult[0].code, '506');
});

test('pushRecentProductId keeps unique items in MRU order bounded to 4', () => {
  let recents: string[] = [];
  recents = pushRecentProductId(recents, 'pb-264');
  recents = pushRecentProductId(recents, 'pb-301');
  recents = pushRecentProductId(recents, 'pb-264');
  assert.deepEqual(recents, ['pb-264', 'pb-301']);
});

test('checkout validation, signup validation, and order lookup work accurately', () => {
  assert.equal(
    validateCheckoutInput({
      customerName: 'A',
      phone: '01712345678',
      address: 'Dhaka 1205',
    }).valid,
    false,
  );
  assert.equal(
    validateCheckoutInput({
      customerName: 'Rakib Hasan',
      phone: '01712345678',
      address: 'House 12, Mirpur 10, Dhaka',
    }).valid,
    true,
  );
  assert.equal(
    validateSignupInput({
      name: 'Rakib Hasan',
      username: 'rakib@example.com',
      password: 'password123',
    }).valid,
    true,
  );
  assert.equal(
    validateSignupInput({
      name: 'Rakib Hasan',
      username: 'bad user',
      password: '123',
    }).valid,
    false,
  );

  const order = createOrder({
    idSuffix: 8899,
    customerName: 'Rakib Hasan',
    phone: '01712345678',
    address: 'House 12, Mirpur 10, Dhaka',
    deliveryZone: 'dhaka',
    paymentMethod: 'cod',
    items: [{ product: PRODUCTS[0], size: 'L', quantity: 2 }],
  });
  assert.equal(order.id, 'PB-2026-8899');
  assert.equal(order.total, 499 * 2 + 70);

  const found = findOrderById([...SEED_ORDERS, order], 'pb-2026-8899');
  assert.equal(found?.customerName, 'Rakib Hasan');
});

test('URL and hex color sanitizers reject unsafe schemes', () => {
  assert.equal(sanitizeAssetUrl('javascript:alert(1)', ''), '');
  assert.equal(sanitizeAssetUrl('/uploads/logo.png'), '/uploads/logo.png');
  assert.equal(
    sanitizeAssetUrl('https://example.com/logo.png'),
    'https://example.com/logo.png',
  );
  assert.equal(sanitizeExternalUrl('javascript:alert(1)', '#'), '#');
  assert.equal(sanitizeHexColor('#e85d04', '#000000'), '#e85d04');
  assert.equal(sanitizeHexColor('red', '#e85d04'), '#e85d04');
});
