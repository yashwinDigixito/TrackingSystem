import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import EmailTracking from '@/models/EmailTracking';

export async function GET(req: Request, context: { params: { id: string } }) {
  try {
    const { id } = context.params;
    await connectToDatabase();
    
    await EmailTracking.findByIdAndUpdate(id, {
      $set: {
        status: 'CLICKED',
        clickedAt: new Date(),
      }
    });

    // Redirect to a placeholder landing page or our home
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    return NextResponse.redirect(`${baseUrl}/?success=true&from_email=true`);
  } catch (error) {
    console.error('Link Tracking Error:', error);
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    return NextResponse.redirect(baseUrl);
  }
}
