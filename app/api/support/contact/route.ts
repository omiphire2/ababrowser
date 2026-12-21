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
    const { error } = await supabase.from('support_messages').insert({
      user_id: userId || null,
      sender_name: String(senderName || '').trim() || null,
      sender_email: String(senderEmail || '').trim() || null,
      subject: String(subject || 'Admin Inquiry').trim() || 'Admin Inquiry',
      message: cleanMsg,
      page_url: String(pageUrl || '').trim() || null,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to send message.' }, { status: 500 });
  }
}
