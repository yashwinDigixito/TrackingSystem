import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Lead from '@/models/Lead';
import EmailTracking from '@/models/EmailTracking';
import nodemailer from 'nodemailer';
import { GoogleGenerativeAI } from '@google/generative-ai';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'dummy');

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, email, phone, company, requirement } = body;

    if (!name || !email || !phone || !requirement) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    await connectToDatabase();

    // 1. Analyze with Gemini AI (Bonus)
    let category = 'Uncategorized';
    let priority = 'Medium';

    try {
      if (process.env.GEMINI_API_KEY) {
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const prompt = `Analyze this user requirement and classify the lead.
        Requirement: "${requirement}"
        Output ONLY a JSON object with two keys: "category" (e.g., "AI Automation", "Web Dev", "Consulting", etc.) and "priority" ("High", "Medium", "Low").`;
        
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text().replace(/```json/g, '').replace(/```/g, '');
        const aiData = JSON.parse(text);
        category = aiData.category || category;
        priority = aiData.priority || priority;
      } else {
        // Fallback simple heuristic
        if (requirement.toLowerCase().includes('urgent')) priority = 'High';
        if (requirement.toLowerCase().includes('ai')) category = 'AI Automation';
      }
    } catch (e) {
      console.log('AI Analysis failed, using defaults', e);
    }

    // 2. Save Lead
    const newLead = await Lead.create({
      name,
      email,
      phone,
      company,
      requirement,
      category,
      priority,
    });

    // 3. Create Email Tracking record first so we have an ID for the pixel/link
    const trackingRecord = await EmailTracking.create({
      leadId: newLead._id,
      status: 'SENT',
    });

    // 4. Send Email via Resend
    // Use the trackingRecord._id for tracking links
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    const trackingPixelUrl = `${baseUrl}/api/track/open/${trackingRecord._id}`;
    const trackingLinkUrl = `${baseUrl}/api/track/click/${trackingRecord._id}`;

    let emailId = 'dummy_email_id';
    
    if (process.env.SMTP_USER) {
      try {
        const info = await transporter.sendMail({
          from: process.env.SMTP_FROM_EMAIL || '"Team" <no-reply@example.com>',
          to: email,
          subject: 'Thank you for reaching out!',
          html: `
            <p>Hi ${name},</p>
            <p>Thank you for reaching out.</p>
            <p>We received your requirement: "${requirement}"</p>
            <p><a href="${trackingLinkUrl}">Learn more about our services</a></p>
            <p>Regards, Team</p>
            <img src="${trackingPixelUrl}" width="1" height="1" alt="" />
          `,
        });
        if (info.messageId) {
          emailId = info.messageId;
        }

        // Send notification to admin
        await transporter.sendMail({
          from: process.env.SMTP_FROM_EMAIL || '"Team" <no-reply@example.com>',
          to: process.env.SMTP_USER,
          subject: 'New Lead Submitted',
          html: `
            <h3>New Lead Details</h3>
            <p><strong>Name:</strong> ${name}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Phone:</strong> ${phone}</p>
            <p><strong>Company:</strong> ${company || 'N/A'}</p>
            <p><strong>Requirement:</strong> ${requirement}</p>
            <p><strong>Category:</strong> ${category}</p>
            <p><strong>Priority:</strong> ${priority}</p>
          `,
        });

      } catch (err) {
        console.error('SMTP Email Error:', err);
      }
    } else {
      console.log('No Resend API Key, simulating email send.');
      console.log(`Email content:\nHi ${name},\nLink: ${trackingLinkUrl}\nPixel: ${trackingPixelUrl}`);
    }

    // Update tracking record with emailId
    trackingRecord.emailId = emailId;
    await trackingRecord.save();

    return NextResponse.json({ success: true, lead: newLead }, { status: 201 });
  } catch (error: any) {
    console.error('Lead POST Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
