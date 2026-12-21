import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: Request) {
  try {
    const { userId, senderName, senderEmail, subject, message, pageUrl } = await req.json();
    const cleanMsg = String(message || '').trim();
    if (!cleanMsg) {
      return NextResponse.json({ error: 'Message is required.' }, { status: 400 });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) {
      return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 500 });
    }

    const supabase = createClient(url, key);
    const basePayload = {
      user_id: userId || null,
      sender_name: String(senderName || '').trim() || null,
      sender_email: String(senderEmail || '').trim() || null,
      sender_role: 'user',
      subject: String(subject || 'Admin Inquiry').trim() || 'Admin Inquiry',
      page_url: String(pageUrl || '').trim() || null,
      chat_type: 'admin_support',
    };

    let { error } = await supabase.from('support_messages').insert({
      ...basePayload,
      message: cleanMsg,
    });

    if (error && /message/i.test(error.message)) {
      const fallback = await supabase.from('support_messages').insert({
        ...basePayload,
        body: cleanMsg,
      });
      error = fallback.error;
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to send message.' }, { status: 500 });
  }
}
