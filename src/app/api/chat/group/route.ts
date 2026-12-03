import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getCurrentUser } from '@/lib/auth';
import { readDb, writeDb, ChatMessage } from '@/lib/store';

export async function GET() {
  const user = getCurrentUser();
  if (!user || user.role !== 'startup') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = readDb();
  const messages = db.groupChatByUser[user.id] || [];
  return NextResponse.json({ messages });
}

export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user || user.role !== 'startup') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const text = String(body.text || '').trim();
    if (!text) {
      return NextResponse.json({ error: 'Message cannot be empty.' }, { status: 400 });
    }

    const db = readDb();
    const list = db.groupChatByUser[user.id] || [];
    const msg: ChatMessage = {
      id: crypto.randomUUID(),
      senderName: user.fullName || 'Founder',
      senderRole: 'Team Member',
      text,
      createdAt: new Date().toISOString(),
    };

    list.push(msg);
    db.groupChatByUser[user.id] = list;
    writeDb(db);

    return NextResponse.json({ success: true, messages: list }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to send message';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
