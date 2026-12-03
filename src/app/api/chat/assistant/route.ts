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
  const messages = db.assistantChatByUser[user.id] || [];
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
      return NextResponse.json({ error: 'Question cannot be empty.' }, { status: 400 });
    }

    const db = readDb();
    const list = db.assistantChatByUser[user.id] || [];
    const frs = db.frsByUser[user.id];

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      senderName: user.fullName || 'Founder',
      senderRole: 'user',
      text,
      createdAt: new Date().toISOString(),
    };
    list.push(userMsg);

    let replyText = '';
    const openaiKey = process.env.OPENAI_API_KEY;
    if (openaiKey) {
      try {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              {
                role: 'system',
                content: `You are the WaoU Fund AI Assistant helping ${user.companyName || 'this startup'}. Current FRS: ${frs ? `${frs.overallScore}/100` : 'Not evaluated yet'}. Answer concisely.`,
              },
              { role: 'user', content: text },
            ],
          }),
        });
        if (res.ok) {
          const data = await res.json();
          replyText = data?.choices?.[0]?.message?.content || '';
        }
      } catch {
        // Fallback below
      }
    }

    if (!replyText) {
      if (frs) {
        const issues = frs.areas.filter((a) => a.status === 'issue').map((a) => a.name);
        replyText =
          issues.length > 0
            ? `Your current FRS is ${frs.overallScore} / 100. Focus on resolving: ${issues.join(', ')}. Click any highlighted issue in the central workspace to review and apply the recommended fix.`
            : `Your pitch deck FRS is ${frs.overallScore} / 100 with all 7 evaluated areas addressed.`;
      } else {
        replyText =
          'Upload your pitch deck (PDF or PPT) in the central workspace to compute your FRS and receive targeted guidance.';
      }
    }

    const botMsg: ChatMessage = {
      id: crypto.randomUUID(),
      senderName: 'AI Assistant',
      senderRole: 'assistant',
      text: replyText,
      createdAt: new Date().toISOString(),
    };
    list.push(botMsg);

    db.assistantChatByUser[user.id] = list;
    writeDb(db);

    return NextResponse.json({ success: true, messages: list }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Assistant request failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
