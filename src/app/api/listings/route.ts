import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireSellerWithProfile } from '@/lib/auth';
import { calculateDiscountedPrice } from '@/lib/pricing';

const createListingSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  listingType: z.enum(['STANDARD', 'SURPRISE_BOX']).default('STANDARD'),
  category: z.string().min(2, 'Category is required'),
  originalPrice: z.number().int().min(1000, 'Original price must be at least 1,000 UZS'),
  discountPercentage: z.number().int().min(30, 'Discount must be at least 30%').max(50, 'Discount cannot exceed 50%'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
  pickupStart: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid pickup start time'),
  pickupEnd: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid pickup end time'),
  expiryDate: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid expiry time'),
  allergens: z.string().optional(),
  dietaryTags: z.string().optional(),
  imageUrl: z.string().url().optional().or(z.literal('')),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';
    const city = searchParams.get('city') || '';
    const district = searchParams.get('district') || '';
    const category = searchParams.get('category') || '';
    const listingType = searchParams.get('listingType') || '';
    const minDiscount = searchParams.get('minDiscount') ? parseInt(searchParams.get('minDiscount')!) : undefined;
    const sort = searchParams.get('sort') || 'newest';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20')));
    const skip = (page - 1) * limit;

    const where: any = {
      status: 'ACTIVE',
    };

    if (q) {
      where.OR = [
        { title: { contains: q } },
        { description: { contains: q } },
        { business: { businessName: { contains: q } } },
      ];
    }

    // Fix: Handle Surprise Box category alias
    if (category && category !== 'All' && category !== 'Barchasi' && category !== 'Все') {
      if (category.toLowerCase().includes('surprise') || category === 'SURPRISE_BOX') {
        where.listingType = 'SURPRISE_BOX';
      } else {
        where.category = { contains: category };
      }
    }

    if (listingType && listingType !== 'All') {
      where.listingType = listingType;
    }

    if (minDiscount && !isNaN(minDiscount)) {
      where.discountPercentage = { gte: minDiscount };
    }

    // Fix: Filter city avoiding "All Cities" string
    if (city && city !== 'All' && city !== 'All Cities' && city !== 'Barcha shaharlar' && city !== 'Все') {
      where.business = {
        ...(where.business || {}),
        city: { contains: city },
      };
    }

    // Fix: Filter district avoiding "All Districts" string
    if (district && district !== 'All' && district !== 'All Districts' && district !== 'Barcha tumanlar') {
      where.business = {
        ...(where.business || {}),
        district: { contains: district },
      };
    }

    let orderBy: any = { createdAt: 'desc' };
    if (sort === 'discount') {
      orderBy = { discountPercentage: 'desc' };
    } else if (sort === 'price_asc') {
      orderBy = { discountedPrice: 'asc' };
    } else if (sort === 'price_desc') {
      orderBy = { discountedPrice: 'desc' };
    }

    const [listings, totalCount] = await Promise.all([
      prisma.listing.findMany({
        where,
        include: {
          business: {
            select: {
              id: true,
              businessName: true,
              category: true,
              city: true,
              district: true,
              address: true,
              phone: true,
              bannerImage: true,
            },
          },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.listing.count({ where }),
    ]);

    return NextResponse.json({
      listings,
      pagination: {
        total: totalCount,
        page,
        limit,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (err: unknown) {
    // If DB is unreachable during development, provide realistic Andijan mock listings
    const { FALLBACK_LISTINGS } = await import('@/lib/mock-listings');
    let results = [...FALLBACK_LISTINGS];
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const district = searchParams.get('district');
    const q = (searchParams.get('q') || '').toLowerCase();

    if (category && category !== 'All' && category !== 'Barchasi' && category !== 'Все') {
      results = results.filter((l) => l.category.toLowerCase().includes(category.toLowerCase()) || l.listingType.toLowerCase().includes(category.toLowerCase()));
    }
    if (district && district !== 'All Districts' && district !== 'Barcha tumanlar' && district !== 'Все районы') {
      results = results.filter((l) => l.business.district.toLowerCase().includes(district.toLowerCase()));
    }
    if (q) {
      results = results.filter((l) => l.title.toLowerCase().includes(q) || l.business.businessName.toLowerCase().includes(q));
    }

    return NextResponse.json({
      listings: results,
      pagination: {
        total: results.length,
        page: 1,
        limit: 20,
        totalPages: 1,
      },
    });
  }
}

export async function POST(request: Request) {
  try {
    const { businessId } = await requireSellerWithProfile();
    const body = await request.json();
    const data = createListingSchema.parse(body);

    const pickupStart = new Date(data.pickupStart);
    const pickupEnd = new Date(data.pickupEnd);
    const expiryDate = new Date(data.expiryDate);

    if (pickupEnd <= pickupStart) {
      return NextResponse.json(
        { error: 'Pickup end time must be after pickup start time' },
        { status: 400 }
      );
    }

    // Food Safety Invariant: Check if surprise box has allergen disclosures
    if (data.listingType === 'SURPRISE_BOX' && (!data.allergens || data.allergens.trim().length === 0)) {
      return NextResponse.json(
        { error: 'Surprise boxes require explicit allergen disclosures for customer food safety' },
        { status: 400 }
      );
    }

    // Invariant: Server-calculated price
    const discountedPrice = calculateDiscountedPrice(data.originalPrice, data.discountPercentage);

    const listing = await prisma.listing.create({
      data: {
        businessId,
        title: data.title,
        description: data.description,
        listingType: data.listingType,
        category: data.category,
        originalPrice: data.originalPrice,
        discountPercentage: data.discountPercentage,
        discountedPrice,
        quantity: data.quantity,
        pickupStart,
        pickupEnd,
        expiryDate,
        allergens: data.allergens || null,
        dietaryTags: data.dietaryTags || null,
        imageUrl: data.imageUrl || null,
        status: 'ACTIVE',
      },
      include: {
        business: true,
      },
    });

    return NextResponse.json({ success: true, listing }, { status: 201 });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || 'Validation error' }, { status: 400 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create listing' },
      { status: 400 }
    );
  }
}
