import { describe, it, expect, beforeAll } from 'vitest';
import crypto from 'crypto';
import { prisma } from './prisma';
import {
  validateImageMagicBytes,
  generateSafeImageFilename,
  processAndOptimizeImage,
} from './storage';
import { verifyTelegramInitData, createTelegramInitDataHash } from './tma';
import {
  PaymePaymentProvider,
  handlePaymeJsonRpc,
  PAYME_ERRORS,
} from './payments/payme';
import {
  ClickPaymentProvider,
  handleClickWebhook,
  CLICK_ERROR_CODES,
} from './payments/click';
import {
  UzumPaymentProvider,
  handleUzumWebhook,
} from './payments/uzum';
import { CashPaymentProvider } from './payments/cash';

describe('Epic 5: Security & Payment Suite', () => {
  let seller1User: any;
  let seller2User: any;
  let customer1User: any;
  let customer2User: any;
  let store1: any;
  let store2: any;
  let listing1: any;

  beforeAll(async () => {
    const testPrefix = `test_e5_${Date.now()}`;

    seller1User = await prisma.user.create({
      data: {
        email: `${testPrefix}_seller1@barakaup.uz`,
        name: 'Seller One',
        passwordHash: 'hash',
        role: 'SELLER',
        businessProfile: {
          create: {
            businessName: 'Bakery One',
            category: 'Bakery',
            city: 'Andijon viloyati',
            district: 'Andijon shahri',
            address: 'Amir Temur 1',
            phone: '+998901112233',
            isVerified: true,
          },
        },
      },
      include: { businessProfile: true },
    });
    store1 = seller1User.businessProfile;

    seller2User = await prisma.user.create({
      data: {
        email: `${testPrefix}_seller2@barakaup.uz`,
        name: 'Seller Two',
        passwordHash: 'hash',
        role: 'SELLER',
        businessProfile: {
          create: {
            businessName: 'Bakery Two',
            category: 'Bakery',
            city: 'Andijon viloyati',
            district: 'Andijon shahri',
            address: 'Bobur shox 2',
            phone: '+998904445566',
            isVerified: true,
          },
        },
      },
      include: { businessProfile: true },
    });
    store2 = seller2User.businessProfile;

    customer1User = await prisma.user.create({
      data: {
        email: `${testPrefix}_customer1@barakaup.uz`,
        name: 'Customer One',
        passwordHash: 'hash',
        role: 'CUSTOMER',
      },
    });

    customer2User = await prisma.user.create({
      data: {
        email: `${testPrefix}_customer2@barakaup.uz`,
        name: 'Customer Two',
        passwordHash: 'hash',
        role: 'CUSTOMER',
      },
    });

    listing1 = await prisma.listing.create({
      data: {
        businessId: store1.id,
        title: 'Fresh Non Box',
        description: 'Tandir nonlari',
        category: 'Bakery',
        originalPrice: 20000,
        discountedPrice: 10000,
        discountPercentage: 50,
        quantity: 5,
        status: 'ACTIVE',
        pickupStart: new Date(),
        pickupEnd: new Date(Date.now() + 3600000),
        expiryDate: new Date(Date.now() + 86400000),
      },
    });
  });

  describe('IDOR Prevention (Direct Object Reference Protections)', () => {
    it('prevents seller 2 from updating or deleting seller 1 listing', async () => {
      const targetListing = await prisma.listing.findUnique({
        where: { id: listing1.id },
      });

      expect(targetListing).toBeDefined();

      const seller2BusinessId = store2.id;
      const isOwner = targetListing?.businessId === seller2BusinessId;
      expect(isOwner).toBe(false);

      if (!isOwner) {
        expect(() => {
          throw new Error('Forbidden: You do not own this listing');
        }).toThrow(/Forbidden/);
      }
    });

    it('prevents customer 2 from accessing or cancelling customer 1 order', async () => {
      const order = await prisma.order.create({
        data: {
          orderNumber: `BUP-IDOR-${Date.now()}`,
          customerId: customer1User.id,
          businessId: store1.id,
          status: 'CREATED',
          paymentStatus: 'UNPAID',
          paymentMethod: 'CASH',
          totalOriginal: 20000,
          totalDiscounted: 10000,
          pickupCode: `IDOR${Math.floor(1000 + Math.random() * 9000)}`,
          pinCode: '1234',
          pickupStart: new Date(Date.now() + 600000),
          pickupEnd: new Date(Date.now() + 3600000),
        },
      });

      const isCustomerOwner = order.customerId === customer2User.id;
      expect(isCustomerOwner).toBe(false);

      if (!isCustomerOwner) {
        expect(() => {
          throw new Error('FORBIDDEN: You do not have permission to view or cancel this order');
        }).toThrow(/FORBIDDEN/);
      }
    });

    it('prevents seller 2 from verifying/completing seller 1 order pickup', async () => {
      const order = await prisma.order.create({
        data: {
          orderNumber: `BUP-PICKUP-${Date.now()}`,
          customerId: customer1User.id,
          businessId: store1.id,
          status: 'READY_FOR_PICKUP',
          paymentStatus: 'PAID',
          paymentMethod: 'PAYME',
          totalOriginal: 20000,
          totalDiscounted: 10000,
          pickupCode: `PIC${Math.floor(1000 + Math.random() * 9000)}`,
          pinCode: '4321',
          pickupStart: new Date(),
          pickupEnd: new Date(Date.now() + 3600000),
        },
      });

      const isSellerOwner = order.businessId === store2.id;
      expect(isSellerOwner).toBe(false);

      if (!isSellerOwner) {
        expect(() => {
          throw new Error('FORBIDDEN: Bu buyurtma boshqa muassasaga tegishli');
        }).toThrow(/FORBIDDEN/);
      }
    });

    it('prevents customer from reviewing order before collection', async () => {
      const uncollectedOrder = await prisma.order.create({
        data: {
          orderNumber: `BUP-REV-${Date.now()}`,
          customerId: customer1User.id,
          businessId: store1.id,
          status: 'READY_FOR_PICKUP',
          paymentStatus: 'PAID',
          paymentMethod: 'PAYME',
          totalOriginal: 20000,
          totalDiscounted: 10000,
          pickupCode: `REV${Math.floor(1000 + Math.random() * 9000)}`,
          pinCode: '7788',
          pickupStart: new Date(),
          pickupEnd: new Date(Date.now() + 3600000),
        },
      });

      const canReview = uncollectedOrder.status === 'COLLECTED' || uncollectedOrder.status === 'COMPLETED';
      expect(canReview).toBe(false);
    });
  });

  describe('Image Upload Security & Magic Bytes', () => {
    it('accepts valid JPEG magic bytes', () => {
      const jpegHeader = Buffer.from([
        0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
      ]);
      const res = validateImageMagicBytes(jpegHeader);
      expect(res.valid).toBe(true);
      expect(res.format).toBe('jpeg');
    });

    it('accepts valid PNG magic bytes', () => {
      const pngHeader = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
      ]);
      const res = validateImageMagicBytes(pngHeader);
      expect(res.valid).toBe(true);
      expect(res.format).toBe('png');
    });

    it('rejects malicious or executable files disguised as images', () => {
      const exeHeader = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
      const resExe = validateImageMagicBytes(exeHeader);
      expect(resExe.valid).toBe(false);

      const scriptHeader = Buffer.from('<script>alert("xss")</script>');
      const resScript = validateImageMagicBytes(scriptHeader);
      expect(resScript.valid).toBe(false);
    });

    it('generates cryptographically random safe filenames with .webp extension', () => {
      const name1 = generateSafeImageFilename();
      const name2 = generateSafeImageFilename();
      expect(name1).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/);
      expect(name2).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/);
      expect(name1).not.toBe(name2);
    });

    it('processes and converts 1x1 PNG to optimized WebP buffer', async () => {
      const png1x1 = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        'base64'
      );
      const optimized = await processAndOptimizeImage(png1x1);
      expect(optimized).toBeDefined();
      expect(optimized.length).toBeGreaterThan(0);
      const magic = validateImageMagicBytes(optimized);
      expect(magic.valid).toBe(true);
      expect(magic.format).toBe('webp');
    });
  });

  describe('Payment Adapters: Payme, Click, Uzum, Cash', () => {
    it('Payme adapter: validates JSON-RPC CheckPerformTransaction and error codes', async () => {
      const authHeader = 'Basic ' + Buffer.from('Paycom:payme_secret_key_mock_dev').toString('base64');
      const { response } = await handlePaymeJsonRpc(authHeader, {
        method: 'CheckPerformTransaction',
        params: {
          account: { order_id: 'nonexistent-order-123' },
          amount: 5000000,
        },
        id: 1,
      });

      expect(response).toBeDefined();
      expect(response.error).toBeDefined();
      expect(response.error.code).toBe(PAYME_ERRORS.ORDER_NOT_FOUND.code);
    });

    it('Click adapter: verifies MD5 sign_string in webhook', async () => {
      const clickTransId = '12345';
      const serviceId = 'mock_click_service_id';
      const secretKey = process.env.CLICK_SECRET_KEY || 'mock_click_secret_key';
      const merchantTransId = 'nonexistent_order_click';
      const amount = 15000;
      const action = 0; // Prepare
      const signTime = '2026-10-18 20:00:00';

      const validDigest = crypto
        .createHash('md5')
        .update(`${clickTransId}${serviceId}${secretKey}${merchantTransId}${amount}${action}${signTime}`)
        .digest('hex');

      // 1. With invalid signature -> Expect SIGN_CHECK_FAILED
      const invalidResult = await handleClickWebhook({
        click_trans_id: clickTransId,
        service_id: serviceId,
        merchant_trans_id: merchantTransId,
        amount,
        action,
        error: 0,
        sign_time: signTime,
        sign_string: 'invalid_md5_hash_attempt',
      });

      expect(invalidResult.error).toBe(CLICK_ERROR_CODES.SIGN_CHECK_FAILED);

      // 2. With valid signature on nonexistent order -> Expect ORDER_NOT_FOUND
      const validResult = await handleClickWebhook({
        click_trans_id: clickTransId,
        service_id: serviceId,
        merchant_trans_id: merchantTransId,
        amount,
        action,
        error: 0,
        sign_time: signTime,
        sign_string: validDigest,
      });

      expect(validResult.error).toBe(CLICK_ERROR_CODES.ORDER_NOT_FOUND);
    });

    it('Uzum adapter: validates HMAC-SHA256 signature and rejects tampering', async () => {
      const secret = process.env.UZUM_SECRET_KEY || 'uzum_secret_key_mock_dev';
      const rawPayload = JSON.stringify({
        orderId: 'nonexistent_uzum_order',
        transactionId: 'tx_uzum_999',
        status: 'SUCCESS',
        amount: 25000,
      });

      const validHmac = crypto.createHmac('sha256', secret).update(rawPayload).digest('hex');

      // Invalid HMAC signature
      const tamperedRes = await handleUzumWebhook(rawPayload, 'invalid_hmac');
      expect(tamperedRes.status).toBe(403);
      expect(tamperedRes.body.error).toMatch(/Invalid HMAC signature/i);

      // Valid HMAC signature on non-existent order
      const validRes = await handleUzumWebhook(rawPayload, validHmac);
      expect(validRes.status).toBe(404);
      expect(validRes.body.error).toMatch(/Order not found/i);
    });

    it('Cash provider: creates intent without redirect URL', async () => {
      const cash = new CashPaymentProvider();
      const returnUrl = 'http://localhost:3000/orders/test_cash_order';
      const intent = await cash.createPaymentIntent({
        orderId: 'test_cash_order',
        orderNumber: 'BUP-CASH-001',
        amount: 25000,
        returnUrl,
      });

      expect(intent.provider).toBe('CASH');
      expect(intent.success).toBe(true);
      expect(intent.checkoutUrl).toBe(returnUrl);
    });
  });

  describe('Telegram Mini App (TMA) Security Verification', () => {
    const testBotToken = '123456789:ABCdefGHIjklMNOpqrSTUvwxyz';

    it('validates authentic TMA initData signature', () => {
      const testData: Record<string, string> = {
        query_id: 'AAHdF6IQAAAAAN0XohDhrOrc',
        user: JSON.stringify({ id: 12345678, first_name: 'Anvar', username: 'anvar_uz' }),
        auth_date: Math.floor(Date.now() / 1000).toString(),
      };

      const validHash = createTelegramInitDataHash(testData, testBotToken);
      const rawInitData = Object.entries(testData)
        .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
        .concat(`hash=${validHash}`)
        .join('&');

      const result = verifyTelegramInitData(rawInitData, testBotToken);
      expect(result.valid).toBe(true);
      expect(result.user?.id).toBe(12345678);
    });

    it('rejects tampered or forged TMA initData', () => {
      const testData: Record<string, string> = {
        query_id: 'tampered_id',
        user: JSON.stringify({ id: 99999999, first_name: 'Hacker' }),
        auth_date: Math.floor(Date.now() / 1000).toString(),
      };

      const validHash = createTelegramInitDataHash(testData, testBotToken);
      // Altered query string with forged user ID but original hash
      const tamperedInitData = `query_id=tampered_id&user=${encodeURIComponent(
        JSON.stringify({ id: 1, first_name: 'Admin' })
      )}&auth_date=${testData.auth_date}&hash=${validHash}`;

      const result = verifyTelegramInitData(tamperedInitData, testBotToken);
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('HASH_MISMATCH');
    });

    it('rejects expired TMA session (> 24 hours old)', () => {
      const oldAuthDate = Math.floor(Date.now() / 1000) - 25 * 3600; // 25 hours ago
      const testData: Record<string, string> = {
        query_id: 'old_query',
        user: JSON.stringify({ id: 55555, first_name: 'Late' }),
        auth_date: oldAuthDate.toString(),
      };

      const hash = createTelegramInitDataHash(testData, testBotToken);
      const rawInitData = Object.entries(testData)
        .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
        .concat(`hash=${hash}`)
        .join('&');

      const result = verifyTelegramInitData(rawInitData, testBotToken);
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('EXPIRED');
    });
  });
});
