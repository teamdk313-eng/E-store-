import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  calculateCartTotals,
  filterAndSortProducts,
  findOrderByIdAndMobile,
  formatPKR,
  generateNextOrderCode,
  getEffectivePrice,
  getOrderStepIndex,
  isValidPakistanMobile,
} from './storeLogic.ts';
import type { CartItem, OrderRecord, Product } from '../types/store.ts';

const sampleProducts: Product[] = [
  {
    id: '1',
    slug: 'puffer',
    name: 'Alpine Navy Puffer Jacket',
    category: 'Jackets & Coats',
    description: 'Warm puffer',
    price: 5500,
    salePrice: 4200,
    sizes: ['M', 'L'],
    colors: ['Deep Navy'],
    stock: 10,
    imageUrl: 'a.jpg',
    gallery: [],
    badge: 'Sale',
    isFeatured: true,
    isNewArrival: false,
    soldCount: 50,
    createdAt: '2026-11-20T00:00:00Z',
  },
  {
    id: '2',
    slug: 'sweater',
    name: 'Cable-Knit Crew Sweater',
    category: 'Sweaters & Jerseys',
    description: 'Wool knit',
    price: 3200,
    salePrice: null,
    sizes: ['S', 'M'],
    colors: ['Rust Orange'],
    stock: 0,
    imageUrl: 'b.jpg',
    gallery: [],
    badge: 'New',
    isFeatured: false,
    isNewArrival: true,
    soldCount: 90,
    createdAt: '2026-12-01T00:00:00Z',
  },
];

test('formatPKR formats currency with thousand separators', () => {
  assert.equal(formatPKR(4200), 'PKR 4,200');
  assert.equal(formatPKR(0), 'PKR 0');
});

test('getEffectivePrice uses valid salePrice when lower than regular price', () => {
  assert.equal(getEffectivePrice(sampleProducts[0]), 4200);
  assert.equal(getEffectivePrice(sampleProducts[1]), 3200);
});

test('isValidPakistanMobile validates 03XX and +923XX numbers', () => {
  assert.equal(isValidPakistanMobile('0300-4128890'), true);
  assert.equal(isValidPakistanMobile('+92 321 8890123'), true);
  assert.equal(isValidPakistanMobile('12345'), false);
});

test('calculateCartTotals applies promo codes and free shipping threshold', () => {
  const cart: CartItem[] = [
    {
      productId: '1',
      name: 'Alpine Navy Puffer Jacket',
      size: 'M',
      color: 'Deep Navy',
      quantity: 1,
      unitPrice: 4200,
      imageUrl: 'a.jpg',
    },
  ];
  const settings = { shippingFee: 250, freeShippingThreshold: 6000 };
  const standard = calculateCartTotals(cart, '', settings, true);
  assert.equal(standard.subtotal, 4200);
  assert.equal(standard.shippingCost, 250);
  assert.equal(standard.total, 4450);

  const discounted = calculateCartTotals(cart, 'WINTER10', settings, true);
  assert.equal(discounted.discountAmount, 420);
  assert.equal(discounted.total, 4200 - 420 + 250);
});

test('filterAndSortProducts filters by search query, stock, and sorts by price', () => {
  const inStock = filterAndSortProducts(sampleProducts, { inStockOnly: true });
  assert.equal(inStock.length, 1);
  assert.equal(inStock[0].id, '1');

  const sortedAsc = filterAndSortProducts(sampleProducts, { sortBy: 'price-asc' });
  assert.equal(sortedAsc[0].id, '2');
});

test('WhatsApp message & order tracking helpers work deterministically', () => {
  const msg = buildWhatsAppOrderMessage(
    [
      {
        productId: '1',
        name: 'Alpine Navy Puffer Jacket',
        size: 'M',
        color: 'Deep Navy',
        quantity: 1,
        unitPrice: 4200,
        imageUrl: 'a.jpg',
      },
    ],
    { subtotal: 4200, discountAmount: 0, total: 4200 },
  );
  assert.match(msg, /Alpine Navy Puffer Jacket/);
  assert.match(buildWhatsAppUrl('923004128890', msg), /^https:\/\/wa\.me\/923004128890\?text=/);

  const orders: OrderRecord[] = [
    {
      id: 'o1',
      orderCode: 'WW-1042',
      customerName: 'Hamza Tariq',
      mobile: '0300-4128890',
      whatsapp: '+92 300 4128890',
      city: 'Lahore',
      postalCode: '54000',
      address: 'Gulberg',
      notes: '',
      promoCode: '',
      discountAmount: 0,
      subtotal: 4200,
      shippingCost: 0,
      total: 4200,
      paymentMethod: 'Cash on Delivery (COD)',
      codStatus: 'Pending',
      status: 'Shipped',
      channel: 'website',
      items: [],
      createdAt: '2026-12-05T00:00:00Z',
    },
  ];
  assert.equal(generateNextOrderCode(orders), 'WW-1043');
  assert.equal(getOrderStepIndex('Shipped'), 3);
  assert.ok(findOrderByIdAndMobile(orders, '#WW-1042', '+92 300 4128890'));
  assert.equal(findOrderByIdAndMobile(orders, '#WW-1042', '03999999999'), null);
});

import {
  computePasswordStrength,
  formatAdminRoleLabel,
  getAdminInitials,
  sanitizeAvatarUrl,
  validateAdminEmailChange,
  validateAdminPasswordChange,
  validateAdminProfileInput,
} from './adminProfile.ts';

test('sanitizeAvatarUrl permits safe https, relative, and raster data URLs while blocking XSS schemes', () => {
  assert.equal(sanitizeAvatarUrl('https://cdn.example.com/avatar.jpg'), 'https://cdn.example.com/avatar.jpg');
  assert.equal(sanitizeAvatarUrl('/assets/avatar.png'), '/assets/avatar.png');
  assert.equal(sanitizeAvatarUrl('data:image/png;base64,iVBORw0KGgo='), 'data:image/png;base64,iVBORw0KGgo=');
  assert.equal(sanitizeAvatarUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeAvatarUrl('data:image/svg+xml;base64,PHN2Zz4='), '');
  assert.equal(sanitizeAvatarUrl('http://insecure.example.com/a.jpg'), '');
});

test('admin profile validation, initials, email, and password helpers enforce constraints', () => {
  assert.equal(getAdminInitials('Bilal Tariq', 'Bilal Tariq', 'admin@winterwear.pk'), 'BT');
  assert.equal(getAdminInitials('', '', 'owner@winterwear.pk'), 'OW');
  assert.equal(formatAdminRoleLabel('super_admin'), 'Super Admin');

  const okProfile = validateAdminProfileInput({
    fullName: 'Hamza Tariq',
    displayName: 'Hamza T.',
    phone: '0300-4128890',
    avatarUrl: 'https://example.com/photo.webp',
  });
  assert.equal(okProfile.valid, true);
  assert.equal(okProfile.normalized.displayName, 'Hamza T.');

  const badAvatar = validateAdminProfileInput({
    fullName: 'Hamza Tariq',
    displayName: 'Hamza',
    phone: '',
    avatarUrl: 'javascript:alert(1)',
  });
  assert.equal(badAvatar.valid, false);

  assert.equal(validateAdminEmailChange('a@b.com', 'a@b.com').valid, false);
  assert.equal(validateAdminEmailChange('a@b.com', 'new@winterwear.pk').valid, true);

  assert.equal(validateAdminPasswordChange('OldPass1!', 'short', 'short', true).valid, false);
  assert.equal(validateAdminPasswordChange('OldPass1!', 'NewPass99!', 'Mismatch99!', true).valid, false);
  assert.equal(validateAdminPasswordChange('OldPass1!', 'NewPass99!', 'NewPass99!', true).valid, true);
  assert.equal(computePasswordStrength('WinterWear#2026').label, 'Very Strong');
});

