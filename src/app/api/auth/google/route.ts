import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { readDb, writeDb, UserRole, getDefaultStrategyState } from '@/lib/store';
import { signSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const role: UserRole = body.role === 'investor' ? 'investor' : 'startup';
    const emailInput = typeof body.email === 'string' && body.email.trim() ? body.email.trim().toLowerCase() : '';
    const nameInput = typeof body.fullName === 'string' && body.fullName.trim() ? body.fullName.trim() : '';

    if (!emailInput || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput)) {
      return NextResponse.json(
        { error: 'Please enter your Google email address to continue.' },
        { status: 400 }
      );
    }

    const db = readDb();
    let user = db.users.find((u) => u.email === emailInput);

    if (!user) {
      const userId = crypto.randomUUID();
      user = {
        id: userId,
        role,
        fullName: nameInput || emailInput.split('@')[0],
        email: emailInput,
        passwordHash: '',
        firmName: role === 'investor' ? 'Google Partner Fund' : undefined,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      if (role === 'startup') {
        db.strategyByUser[userId] = getDefaultStrategyState();
      }
      writeDb(db);
    } else if (user.role !== role) {
      return NextResponse.json(
        {
          error: `This Google account is registered as ${
            user.role === 'startup' ? 'Startups & MSMEs' : 'Investors & Lenders'
          }. Please use the matching login page.`,
        },
        { status: 403 }
      );
    }

    const token = signSessionToken(user.id, user.role, user.fullName, user.email);
    const { passwordHash: _ignored, ...safeUser } = user;

    const response = NextResponse.json({
      success: true,
      user: safeUser,
      redirectTo: user.role === 'investor' ? '/dashboard/investor' : '/dashboard/startup',
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === 'production',
    });

    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Google login failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
