import { NextResponse } from 'next/server';
import { billingErrorResponse } from '@/domains/billing/route';
import { handleRazorpayWebhook } from '@/domains/billing/service';
/** POST /webhooks/razorpay: subscription events from Razorpay (signed with RAZORPAY_WEBHOOK_SECRET). */
export async function POST(request: Request) {
  try {
    const raw = await request.text();
    if (raw.length > 256 * 1024) return NextResponse.json({ ok: false }, { status: 413 });
    const result = await handleRazorpayWebhook(raw, request.headers.get('x-razorpay-signature'), request.headers.get('x-razorpay-event-id'));
    return NextResponse.json({ ok: true, result });
  } catch (error) { return billingErrorResponse(error); }
}
