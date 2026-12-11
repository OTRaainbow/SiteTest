import { NextResponse } from 'next/server';
import { createSupportTicket } from '@/lib/enterpriseService';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      customerName?: string;
      customerContact?: string;
      subject?: string;
      category?: string;
      priority?: 'low' | 'normal' | 'high' | 'urgent';
      message?: string;
    } | null;

    if (
      !body ||
      !body.customerName?.trim() ||
      !body.customerContact?.trim() ||
      !body.message?.trim()
    ) {
      return NextResponse.json(
        { error: 'نام، شماره تماس یا ایمیل و شرح پیام الزامی است.' },
        { status: 400 }
      );
    }

    const ticket = await createSupportTicket({
      customerName: body.customerName,
      customerContact: body.customerContact,
      subject: body.subject || 'درخواست مشاوره و پشتیبانی',
      category: body.category || 'پشتیبانی فروشگاه',
      priority: body.priority || 'normal',
      message: body.message,
    });

    return NextResponse.json(
      { ok: true, ticketNumber: ticket.ticketNumber, ticket },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: 'ثبت تیکت پشتیبانی با خطا مواجه شد.' },
      { status: 500 }
    );
  }
}
