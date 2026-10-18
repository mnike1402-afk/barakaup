import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { prisma } from './prisma';

const JWT_SECRET = process.env.JWT_SECRET || 'barakaup-super-secret-jwt-key-2026-uzbekistan';
export const AUTH_COOKIE_NAME = 'barakaup_session';

export interface TokenPayload {
  userId: string;
  email: string;
  role: 'CUSTOMER' | 'SELLER' | 'ADMIN';
  name: string;
}

export interface UserSession extends TokenPayload {
  businessProfileId?: string;
  businessName?: string;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<UserSession | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = verifyToken(token);
    if (!payload) return null;

    // Check user exists in database
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { businessProfile: true },
    });

    if (!user) return null;

    return {
      userId: user.id,
      email: user.email,
      role: user.role as 'CUSTOMER' | 'SELLER' | 'ADMIN',
      name: user.name,
      businessProfileId: user.businessProfile?.id,
      businessName: user.businessProfile?.businessName,
    };
  } catch {
    return null;
  }
}

export async function requireAuth(): Promise<UserSession> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error('UNAUTHORIZED: Authentication required');
  }
  return user;
}

export async function requireRole(role: 'CUSTOMER' | 'SELLER' | 'ADMIN'): Promise<UserSession> {
  const user = await requireAuth();
  if (user.role !== role && user.role !== 'ADMIN') {
    throw new Error(`FORBIDDEN: Requires role ${role}`);
  }
  return user;
}

export async function requireSellerWithProfile(): Promise<{ user: UserSession; businessId: string }> {
  const user = await requireRole('SELLER');
  if (!user.businessProfileId) {
    // Look up again or throw
    const profile = await prisma.businessProfile.findUnique({
      where: { userId: user.userId },
    });
    if (!profile) {
      throw new Error('BUSINESS_PROFILE_REQUIRED: Please complete your seller business profile');
    }
    return { user, businessId: profile.id };
  }
  return { user, businessId: user.businessProfileId };
}
