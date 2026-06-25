import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import EmailTracking from '@/models/EmailTracking';

// 1x1 transparent GIF
const TRANSPARENT_PIXEL = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  'base64'
);

export async function GET(req: Request, context: { params: { id: string } }) {
  try {
    // Await context params if using Next.js 15+ dynamic APIs, but here we can just use it or wait it.
    const { id } = context.params;
    await connectToDatabase();
    
    // We update the tracking status if not already clicked or opened
    await EmailTracking.findByIdAndUpdate(id, {
      $set: {
        status: 'OPENED',
        openedAt: new Date(),
      }
    }, { new: true, runValidators: true }).where({ status: 'SENT' }); // Only update if it was 'SENT'
    
    return new NextResponse(TRANSPARENT_PIXEL, {
      status: 200,
      headers: {
        'Content-Type': 'image/gif',
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });
  } catch (error) {
    console.error('Tracking Pixel Error:', error);
    return new NextResponse(TRANSPARENT_PIXEL, {
      status: 200,
      headers: { 'Content-Type': 'image/gif' },
    });
  }
}
