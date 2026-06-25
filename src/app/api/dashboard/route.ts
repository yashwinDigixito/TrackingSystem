import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Lead from '@/models/Lead';
import EmailTracking from '@/models/EmailTracking';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await connectToDatabase();

    const totalLeads = await Lead.countDocuments();
    const emailsSent = await EmailTracking.countDocuments();
    const emailsOpened = await EmailTracking.countDocuments({ status: { $in: ['OPENED', 'CLICKED'] } });
    const linksClicked = await EmailTracking.countDocuments({ status: 'CLICKED' });

    const openRate = emailsSent > 0 ? ((emailsOpened / emailsSent) * 100).toFixed(1) : 0;
    const clickRate = emailsSent > 0 ? ((linksClicked / emailsSent) * 100).toFixed(1) : 0;

    // Optional: Get latest leads
    const recentLeads = await Lead.find().sort({ createdAt: -1 }).limit(10);

    return NextResponse.json({
      totalLeads,
      emailsSent,
      emailsOpened,
      openRate,
      linksClicked,
      clickRate,
      recentLeads
    });
  } catch (error: any) {
    console.error('Dashboard Data Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
