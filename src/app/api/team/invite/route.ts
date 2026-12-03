import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getCurrentUser } from '@/lib/auth';
import {
  readDb,
  writeDb,
  getDefaultStrategyState,
  TeamAdvisorMember,
  TeamInviteRecord,
} from '@/lib/store';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function sendInviteEmail(params: {
  toEmail: string;
  memberName: string;
  inviterName: string;
  companyName: string;
  acceptUrl: string;
}): Promise<{ status: 'Sent' | 'Failed'; statusDetail: string }> {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    return {
      status: 'Failed',
      statusDetail: 'Email delivery failed: RESEND_API_KEY is not configured.',
    };
  }

  try {
    const mailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${resendKey}`,
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'WaoU Fund <noreply@waoufund.com>',
        to: [params.toEmail],
        subject: `${params.inviterName} invited you to join ${params.companyName} on WaoU Fund`,
        html: `
          <div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.6;">
            <p>Hello ${params.memberName},</p>
            <p><strong>${params.inviterName}</strong> has added you as a team member for <strong>${params.companyName}</strong> on WaoU Fund.</p>
            <p>Please click the link below to accept your team invitation:</p>
            <p><a href="${params.acceptUrl}" style="display:inline-block;padding:10px 18px;background:#0b57d0;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;">Accept Team Invitation</a></p>
            <p style="font-size:12px;color:#475569;">If the button does not work, copy this link: ${params.acceptUrl}</p>
          </div>
        `,
      }),
    });

    if (mailRes.ok) {
      return {
        status: 'Sent',
        statusDetail: `Invitation email sent to ${params.toEmail}`,
      };
    }

    return {
      status: 'Failed',
      statusDetail: `Email provider returned HTTP ${mailRes.status}`,
    };
  } catch (err: unknown) {
    return {
      status: 'Failed',
      statusDetail: err instanceof Error ? err.message : 'Network error sending email',
    };
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token');

  if (token) {
    const db = readDb();
    for (const [ownerId, list] of Object.entries(db.teamInvitesByUser)) {
      const match = list.find((item) => item.token === token);
      if (match) {
        const owner = db.users.find((u) => u.id === ownerId);
        return NextResponse.json({
          invite: {
            id: match.id,
            name: match.name,
            email: match.email,
            linkedinProfile: match.linkedinProfile,
            accepted: match.accepted,
            status: match.status,
            invitedAt: match.invitedAt,
            companyName: owner?.companyName || 'WaoU Fund Venture',
            inviterName: owner?.fullName || 'Founder',
          },
        });
      }
    }
    return NextResponse.json({ error: 'Invitation token not found.' }, { status: 404 });
  }

  const user = getCurrentUser();
  if (!user || user.role !== 'startup') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = readDb();
  const invites = db.teamInvitesByUser[user.id] || [];
  return NextResponse.json({ invites });
}

export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user || user.role !== 'startup') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();

    // Multi-member Iteration 4 "Add Team Details" flow
    if (Array.isArray(body?.members)) {
      const incoming = body.members as Array<{
        name?: string;
        email?: string;
        linkedinProfile?: string;
      }>;

      if (incoming.length === 0) {
        return NextResponse.json({ error: 'Add at least one team member.' }, { status: 400 });
      }

      const db = readDb();
      const existing = db.teamInvitesByUser[user.id] || [];
      const seenEmails = new Set(existing.map((item) => item.email.toLowerCase()));
      const reqUrl = new URL(request.url);
      const origin = process.env.NEXT_PUBLIC_APP_URL || `${reqUrl.protocol}//${reqUrl.host}`;
      const companyName = user.companyName || 'a WaoU Fund Venture';

      const results: TeamInviteRecord[] = [];

      for (const raw of incoming) {
        const cleanName = String(raw.name || '').trim();
        const cleanEmail = String(raw.email || '').trim().toLowerCase();
        const cleanLinkedin = String(raw.linkedinProfile || '').trim();

        if (!cleanName || cleanName.length < 2) {
          results.push({
            id: crypto.randomUUID(),
            name: cleanName || 'Unnamed',
            email: cleanEmail,
            linkedinProfile: cleanLinkedin,
            token: '',
            accepted: false,
            status: 'Failed',
            statusDetail: 'Team Member Name is required.',
            invitedAt: new Date().toISOString(),
          });
          continue;
        }

        if (!EMAIL_REGEX.test(cleanEmail)) {
          results.push({
            id: crypto.randomUUID(),
            name: cleanName,
            email: cleanEmail,
            linkedinProfile: cleanLinkedin,
            token: '',
            accepted: false,
            status: 'Failed',
            statusDetail: 'Valid Email ID is required.',
            invitedAt: new Date().toISOString(),
          });
          continue;
        }

        if (seenEmails.has(cleanEmail)) {
          results.push({
            id: crypto.randomUUID(),
            name: cleanName,
            email: cleanEmail,
            linkedinProfile: cleanLinkedin,
            token: '',
            accepted: false,
            status: 'Failed',
            statusDetail: 'Duplicate invite prevented: this email has already been invited.',
            invitedAt: new Date().toISOString(),
          });
          continue;
        }

        seenEmails.add(cleanEmail);
        const token = crypto.randomUUID();
        const acceptUrl = `${origin}/invite/accept?token=${encodeURIComponent(token)}`;
        const dispatch = await sendInviteEmail({
          toEmail: cleanEmail,
          memberName: cleanName,
          inviterName: user.fullName,
          companyName,
          acceptUrl,
        });

        const record: TeamInviteRecord = {
          id: crypto.randomUUID(),
          name: cleanName,
          email: cleanEmail,
          linkedinProfile: cleanLinkedin,
          token,
          accepted: false,
          status: dispatch.status,
          statusDetail: dispatch.statusDetail,
          invitedAt: new Date().toISOString(),
        };

        existing.push(record);
        results.push(record);
      }

      db.teamInvitesByUser[user.id] = existing;
      writeDb(db);

      return NextResponse.json({
        success: true,
        results,
        invites: existing,
      });
    }

    // Legacy single-member Strategy Step 5 flow
    const { name, linkedinProfile, role, email, sendInvite } = body;

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return NextResponse.json({ error: 'Team/Advisor name is required.' }, { status: 400 });
    }
    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return NextResponse.json({ error: 'Valid Email ID is required.' }, { status: 400 });
    }
    if (!role || typeof role !== 'string' || !role.trim()) {
      return NextResponse.json({ error: 'Role is required.' }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();
    const companyName = user.companyName || 'a WaoU Fund Venture';
    let inviteStatus = 'Saved without sending invite';

    if (sendInvite) {
      const reqUrl = new URL(request.url);
      const origin = process.env.NEXT_PUBLIC_APP_URL || `${reqUrl.protocol}//${reqUrl.host}`;
      const token = crypto.randomUUID();
      const dispatch = await sendInviteEmail({
        toEmail: cleanEmail,
        memberName: name.trim(),
        inviterName: user.fullName,
        companyName,
        acceptUrl: `${origin}/invite/accept?token=${encodeURIComponent(token)}`,
      });
      inviteStatus = dispatch.statusDetail;
    }

    const member: TeamAdvisorMember = {
      id: crypto.randomUUID(),
      name: name.trim(),
      linkedinProfile: String(linkedinProfile || '').trim(),
      role: role.trim(),
      email: cleanEmail,
      invited: Boolean(sendInvite),
      inviteStatus,
      invitedAt: sendInvite ? new Date().toISOString() : undefined,
    };

    const db = readDb();
    const strategy = db.strategyByUser[user.id] || getDefaultStrategyState();
    strategy.teamAdvisors.push(member);
    strategy.updatedAt = new Date().toISOString();
    db.strategyByUser[user.id] = strategy;
    writeDb(db);

    return NextResponse.json({ success: true, member, strategy }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to invite member';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const token = String(body?.token || '').trim();
    if (!token) {
      return NextResponse.json({ error: 'Invitation token is required.' }, { status: 400 });
    }

    const db = readDb();
    for (const list of Object.values(db.teamInvitesByUser)) {
      const match = list.find((item) => item.token === token);
      if (match) {
        match.accepted = true;
        writeDb(db);
        return NextResponse.json({ success: true, accepted: true });
      }
    }

    return NextResponse.json({ error: 'Invitation token not found.' }, { status: 404 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to accept invitation';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
