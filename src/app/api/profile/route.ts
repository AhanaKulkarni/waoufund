import { NextResponse } from 'next/server';
import { getCurrentUser, signSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import { readDb, writeDb, getDefaultStrategyState } from '@/lib/store';
import { isValidWebsiteUrl } from '@/lib/validation';

export async function PATCH(request: Request) {
  const user = getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const db = readDb();
    let idx = db.users.findIndex((u) => u.id === user.id);

    // If serverless cold container lost in-memory user, reconstruct from session
    if (idx === -1) {
      db.users.push({
        id: user.id,
        role: user.role,
        fullName: user.fullName,
        email: user.email,
        passwordHash: '',
        createdAt: user.createdAt || new Date().toISOString(),
      });
      idx = db.users.length - 1;
    }

    const record = db.users[idx];

    if (body.mode === 'personal') {
      if (!body.fullName || !String(body.fullName).trim()) {
        return NextResponse.json({ error: 'Name is required.' }, { status: 400 });
      }
      if (!body.linkedinProfile || !String(body.linkedinProfile).trim()) {
        return NextResponse.json({ error: 'LinkedIn Profile is required.' }, { status: 400 });
      }
      if (!body.mobileNumber || !String(body.mobileNumber).trim()) {
        return NextResponse.json({ error: 'Mobile Number is required.' }, { status: 400 });
      }
      const emailVal = String(body.email || '').trim().toLowerCase();
      if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        return NextResponse.json({ error: 'Valid Email Address is required.' }, { status: 400 });
      }
    }

    if (body.mode === 'company') {
      if (!body.companyName || !String(body.companyName).trim()) {
        return NextResponse.json({ error: 'Company Name is required.' }, { status: 400 });
      }
      if (!body.companyDetails || !String(body.companyDetails).trim()) {
        return NextResponse.json({ error: 'Business One-Liner is required.' }, { status: 400 });
      }
      if (typeof body.hasWebsite !== 'boolean') {
        return NextResponse.json(
          { error: 'Please specify whether your company has a website.' },
          { status: 400 }
        );
      }
      if (body.hasWebsite === true && !isValidWebsiteUrl(String(body.websiteUrl || ''))) {
        return NextResponse.json(
          { error: 'Please enter a valid Website URL (e.g. https://example.com or www.example.com).' },
          { status: 400 }
        );
      }
      if (typeof body.hasLogo !== 'boolean') {
        return NextResponse.json(
          { error: 'Please specify whether your company has a logo.' },
          { status: 400 }
        );
      }
      if (body.hasLogo === true && !String(body.companyLogoUrl || '').trim()) {
        return NextResponse.json(
          { error: 'Please upload a valid PNG, JPG, or JPEG company logo.' },
          { status: 400 }
        );
      }
    }

    if (body.hasWebsite === true && body.websiteUrl !== undefined) {
      if (!isValidWebsiteUrl(String(body.websiteUrl))) {
        return NextResponse.json(
          { error: 'Please enter a valid Website URL (e.g. https://example.com or www.example.com).' },
          { status: 400 }
        );
      }
    }

    // Personal Profile fields
    if (typeof body.fullName === 'string' && body.fullName.trim()) {
      record.fullName = body.fullName.trim();
    }
    if (typeof body.linkedinProfile === 'string') {
      record.linkedinProfile = body.linkedinProfile.trim();
    }
    if (typeof body.mobileNumber === 'string') {
      record.mobileNumber = body.mobileNumber.trim();
    }
    if (typeof body.email === 'string' && body.email.trim()) {
      record.email = body.email.trim().toLowerCase();
    }
    if (typeof body.personalAvatarUrl === 'string') {
      if (body.personalAvatarUrl.length > 7_200_000) {
        return NextResponse.json(
          { error: 'Personal profile picture must be 5 MB or smaller.' },
          { status: 400 }
        );
      }
      record.personalAvatarUrl = body.personalAvatarUrl;
    }

    // Company Profile fields
    if (typeof body.companyName === 'string') {
      record.companyName = body.companyName.trim();
    }
    if (typeof body.companyDetails === 'string') {
      record.companyDetails = body.companyDetails.trim();
    }
    if (typeof body.hasWebsite === 'boolean') {
      record.hasWebsite = body.hasWebsite;
      if (!body.hasWebsite) {
        record.websiteUrl = '';
      }
    }
    if (typeof body.websiteUrl === 'string') {
      record.websiteUrl = body.websiteUrl.trim();
    }
    if (typeof body.companyLogoUrl === 'string') {
      record.companyLogoUrl = body.companyLogoUrl;
    }

    if (typeof body.hasLogo === 'boolean' && record.role === 'startup') {
      const strategy = db.strategyByUser[record.id] || getDefaultStrategyState();
      strategy.hasLogo = body.hasLogo;
      if (typeof body.companyLogoUrl === 'string' && body.companyLogoUrl) {
        strategy.closingLogoUrl = body.companyLogoUrl;
      }
      strategy.updatedAt = new Date().toISOString();
      db.strategyByUser[record.id] = strategy;
    }

    db.users[idx] = record;
    writeDb(db);

    const { passwordHash: _ignored, ...safeUser } = record;
    const token = signSessionToken(record.id, record.role, record.fullName, record.email);

    const response = NextResponse.json({ success: true, user: safeUser });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === 'production',
    });

    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update profile';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
