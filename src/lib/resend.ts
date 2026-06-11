const RESEND_API_KEY = import.meta.env.VITE_RESEND_API_KEY || '';
const LETICIA_EMAIL = 'leticiaeast04@gmail.com';
const FROM_EMAIL = 'The Brow Manor <onboarding@resend.dev>';
async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  try {
    if (!RESEND_API_KEY) {
      console.warn('VITE_RESEND_API_KEY is not defined. Email mock-sent to console.');
      console.log('To:', to);
      console.log('Subject:', subject);
      return true; // Return true so that client flows still succeed in preview sandbox without API keys configured
    }
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to,
        subject,
        html,
      }),
    });
    return response.ok;
  } catch (error) {
    console.error('Resend email error:', error);
    return false;
  }
}

// EMAIL 1 — Booking confirmation to customer
export async function sendBookingConfirmationEmail(params: {
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  service: string;
  addons: string;
  date: string;
  time: string;
  total: number;
}): Promise<boolean> {
  const html = `
  <!DOCTYPE html>
  <html>
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
  <body style="margin:0;padding:0;background-color:#FDFAF5;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#FDFAF5;padding:40px 20px;">
    <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" style="background-color:#FFFFFF;border:1px solid #E8DDD0;border-radius:2px;overflow:hidden;">
      <tr><td style="background:linear-gradient(to right,#C9A84C,#D4B96A,#C9A84C);height:6px;"></td></tr>
      <tr><td align="center" style="padding:40px 40px 20px;">
        <p style="margin:0;font-size:11px;letter-spacing:4px;color:#C9A84C;text-transform:uppercase;font-family:Arial,sans-serif;">The Brow Manor</p>
        <h1 style="margin:8px 0 0;font-size:32px;font-weight:300;color:#1B2A4A;font-family:Georgia,serif;">Reservation Confirmed</h1>
        <p style="margin:6px 0 0;font-size:13px;color:#9B8E85;font-style:italic;">Your place at The Manor has been reserved</p>
      </td></tr>
      <tr><td style="padding:20px 40px;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#FDFAF5;border:1px solid #E8DDD0;border-radius:2px;">
          <tr><td style="padding:24px;">
            <p style="margin:0 0 16px;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#C9A84C;font-family:Arial,sans-serif;">Booking Details</p>
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:11px;color:#9B8E85;font-family:Arial,sans-serif;text-transform:uppercase;letter-spacing:1px;">Client</td>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:14px;color:#1B2A4A;font-family:Georgia,serif;text-align:right;">${params.clientName}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:11px;color:#9B8E85;font-family:Arial,sans-serif;text-transform:uppercase;letter-spacing:1px;">Treatment</td>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:14px;color:#1B2A4A;font-family:Georgia,serif;text-align:right;">${params.service}</td>
              </tr>
              ${params.addons && params.addons !== 'None' ? `
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:11px;color:#9B8E85;font-family:Arial,sans-serif;text-transform:uppercase;letter-spacing:1px;">Add-ons</td>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:14px;color:#1B2A4A;font-family:Georgia,serif;text-align:right;">${params.addons}</td>
              </tr>` : ''}
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:11px;color:#9B8E85;font-family:Arial,sans-serif;text-transform:uppercase;letter-spacing:1px;">Date</td>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:14px;color:#1B2A4A;font-family:Georgia,serif;text-align:right;">${params.date}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:11px;color:#9B8E85;font-family:Arial,sans-serif;text-transform:uppercase;letter-spacing:1px;">Time</td>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:14px;color:#1B2A4A;font-family:Georgia,serif;text-align:right;">${params.time}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:11px;color:#9B8E85;font-family:Arial,sans-serif;text-transform:uppercase;letter-spacing:1px;">Total Value</td>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:16px;color:#C9A84C;font-family:Georgia,serif;text-align:right;font-weight:bold;">A$${params.total}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:11px;color:#9B8E85;font-family:Arial,sans-serif;text-transform:uppercase;letter-spacing:1px;">Deposit Due</td>
                <td style="padding:8px 0;font-size:14px;color:#1B2A4A;font-family:Georgia,serif;text-align:right;">A$20 (on confirmation)</td>
              </tr>
            </table>
          </td></tr>
        </table>
      </td></tr>
      <tr><td style="padding:20px 40px 30px;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#F5F0EB;border-radius:2px;">
          <tr><td style="padding:20px;">
            <p style="margin:0 0 8px;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#C9A84C;font-family:Arial,sans-serif;">Your Appointment Location</p>
            <p style="margin:0;font-size:13px;color:#5C5147;line-height:1.7;font-family:Georgia,serif;">The Brow Manor · Level One, Suite 5/5 Discovery Dr, North Lakes QLD 4509. Leticia will confirm your booking personally and share parking details shortly.</p>
          </td></tr>
        </table>
      </td></tr>
      <tr><td style="padding:0 40px 30px;">
        <p style="margin:0;font-size:12px;color:#9B8E85;line-height:1.7;font-family:Georgia,serif;">Need to reschedule? Please let Leticia know at least 24 hours in advance at <strong style="color:#1B2A4A;">+61 416 423 758</strong> or email <strong style="color:#1B2A4A;">leticiaeast04@gmail.com</strong> to rollover your deposit.</p>
      </td></tr>
      <tr><td align="center" style="padding:30px 40px;background:#1B2A4A;">
        <p style="margin:0 0 4px;font-size:11px;letter-spacing:4px;color:#C9A84C;text-transform:uppercase;font-family:Arial,sans-serif;">The Brow Manor</p>
        <p style="margin:0 0 12px;font-size:12px;color:#8A9DB8;font-family:Georgia,serif;font-style:italic;">Brow Artistry · North Lakes & Bongaree</p>
        <p style="margin:0;font-size:11px;color:#8A9DB8;font-family:Arial,sans-serif;">
          <a href="https://instagram.com/thebrowmanorr" style="color:#C9A84C;text-decoration:none;">@thebrowmanorr</a>
          &nbsp;·&nbsp;
          <a href="mailto:leticiaeast04@gmail.com" style="color:#8A9DB8;text-decoration:none;">leticiaeast04@gmail.com</a>
        </p>
        <p style="margin:12px 0 0;font-size:10px;color:#4A5568;font-family:Arial,sans-serif;font-style:italic;">Where every brow tells a story of quiet elegance.</p>
      </td></tr>
      <tr><td style="background:linear-gradient(to right,#C9A84C,#D4B96A,#C9A84C);height:4px;"></td></tr>
    </table>
    </td></tr>
  </table>
  </body>
  </html>`;

  const success = await sendEmail(params.clientEmail, 'Your Reservation at The Brow Manor', html);
  await sendEmail(LETICIA_EMAIL, `New Booking: ${params.clientName} — ${params.service} on ${params.date}`, html);
  return success;
}

// EMAIL 2 — Gift certificate request received (auto-reply to customer)
export async function sendGiftRequestReceivedEmail(params: {
  buyerName: string;
  buyerEmail: string;
  recipientName: string;
  value: number;
}): Promise<boolean> {
  const html = `
  <!DOCTYPE html>
  <html>
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
  <body style="margin:0;padding:0;background-color:#FDFAF5;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#FDFAF5;padding:40px 20px;">
    <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" style="background-color:#FFFFFF;border:1px solid #E8DDD0;border-radius:2px;overflow:hidden;">
      <tr><td style="background:linear-gradient(to right,#C9A84C,#D4B96A,#C9A84C);height:6px;"></td></tr>
      <tr><td align="center" style="padding:40px 40px 20px;">
        <p style="margin:0;font-size:11px;letter-spacing:4px;color:#C9A84C;text-transform:uppercase;font-family:Arial,sans-serif;">The Brow Manor</p>
        <h1 style="margin:8px 0 0;font-size:32px;font-weight:300;color:#1B2A4A;font-family:Georgia,serif;">Gift Request Received</h1>
        <p style="margin:6px 0 0;font-size:13px;color:#9B8E85;font-style:italic;">A beautiful gift is on its way</p>
      </td></tr>
      <tr><td style="padding:20px 40px 30px;">
        <p style="margin:0 0 16px;font-size:14px;color:#5C5147;line-height:1.8;font-family:Georgia,serif;">Dear ${params.buyerName},</p>
        <p style="margin:0 0 16px;font-size:14px;color:#5C5147;line-height:1.8;font-family:Georgia,serif;">Thank you for your gift certificate request for <strong style="color:#1B2A4A;">${params.recipientName}</strong> valued at <strong style="color:#C9A84C;">A$${params.value}</strong>.</p>
        <p style="margin:0 0 16px;font-size:14px;color:#5C5147;line-height:1.8;font-family:Georgia,serif;">Leticia will be in touch within 24 hours with payment details. Once payment is confirmed, your beautifully presented gift certificate will be emailed to you promptly.</p>
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#F5F0EB;border-radius:2px;margin-top:20px;">
          <tr><td style="padding:20px;">
            <p style="margin:0 0 8px;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#C9A84C;font-family:Arial,sans-serif;">What Happens Next</p>
            <p style="margin:0;font-size:13px;color:#5C5147;line-height:1.9;font-family:Georgia,serif;">1. Leticia contacts you with payment instructions<br>2. Payment processed via bank transfer or PayID<br>3. Your gift certificate is emailed within 24 hours<br>4. Present the certificate code at any appointment</p>
          </td></tr>
        </table>
      </td></tr>
      <tr><td align="center" style="padding:30px 40px;background:#1B2A4A;">
        <p style="margin:0 0 4px;font-size:11px;letter-spacing:4px;color:#C9A84C;text-transform:uppercase;font-family:Arial,sans-serif;">The Brow Manor</p>
        <p style="margin:0 0 12px;font-size:12px;color:#8A9DB8;font-family:Georgia,serif;font-style:italic;">Brow Artistry · North Lakes & Bongaree</p>
        <p style="margin:0;font-size:11px;color:#8A9DB8;font-family:Arial,sans-serif;">
          <a href="https://instagram.com/thebrowmanorr" style="color:#C9A84C;text-decoration:none;">@thebrowmanorr</a>
          &nbsp;·&nbsp;
          <a href="mailto:leticiaeast04@gmail.com" style="color:#8A9DB8;text-decoration:none;">leticiaeast04@gmail.com</a>
        </p>
      </td></tr>
      <tr><td style="background:linear-gradient(to right,#C9A84C,#D4B96A,#C9A84C);height:4px;"></td></tr>
    </table>
    </td></tr>
  </table>
  </body>
  </html>`;

  await sendEmail(LETICIA_EMAIL, `New Gift Certificate Request: ${params.buyerName} — A$${params.value} for ${params.recipientName}`, html);
  return sendEmail(params.buyerEmail, 'Your Gift Certificate Request — The Brow Manor', html);
}

// EMAIL 3 — Gift certificate issued (sent to buyer with certificate details)
export async function sendGiftCertificateEmail(params: {
  buyerName: string;
  buyerEmail: string;
  recipientName: string;
  certificateCode: string;
  value: number;
  message?: string;
  expiryDate: string;
}): Promise<boolean> {
  const html = `
  <!DOCTYPE html>
  <html>
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
  <body style="margin:0;padding:0;background-color:#FDFAF5;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#FDFAF5;padding:40px 20px;">
    <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" style="background-color:#FFFFFF;border:1px solid #E8DDD0;border-radius:2px;overflow:hidden;">
      <tr><td style="background:linear-gradient(to right,#C9A84C,#D4B96A,#C9A84C);height:6px;"></td></tr>
      <tr><td align="center" style="padding:40px 40px 20px;">
        <p style="margin:0;font-size:11px;letter-spacing:4px;color:#C9A84C;text-transform:uppercase;font-family:Arial,sans-serif;">The Brow Manor</p>
        <h1 style="margin:8px 0 0;font-size:36px;font-weight:300;color:#1B2A4A;font-family:Georgia,serif;">Gift Certificate</h1>
        <p style="margin:6px 0 0;font-size:13px;color:#9B8E85;font-style:italic;font-family:Georgia,serif;">A gift of timeless beauty</p>
      </td></tr>
      <tr><td align="center" style="padding:0 40px;">
        <table width="100%" cellpadding="0" cellspacing="0"><tr>
          <td style="border-top:1px solid #E8DDD0;"></td>
          <td width="20" align="center" style="color:#C9A84C;font-size:16px;">✦</td>
          <td style="border-top:1px solid #E8DDD0;"></td>
        </tr></table>
      </td></tr>
      <tr><td style="padding:30px 40px;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#FDFAF5;border:1px solid #E8DDD0;border-radius:2px;">
          <tr><td style="padding:30px;">
            <p style="margin:0 0 20px;text-align:center;">
              <span style="font-size:11px;letter-spacing:3px;color:#9B8E85;text-transform:uppercase;font-family:Arial,sans-serif;">Certificate Code</span><br>
              <span style="font-size:28px;font-weight:300;color:#1B2A4A;letter-spacing:6px;font-family:Georgia,serif;">${params.certificateCode}</span>
            </p>
            <div style="border-top:1px solid #E8DDD0;margin:20px 0;"></div>
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#9B8E85;font-family:Arial,sans-serif;">For</td>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:14px;color:#1B2A4A;font-family:Georgia,serif;text-align:right;">${params.recipientName}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#9B8E85;font-family:Arial,sans-serif;">Value</td>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:20px;color:#C9A84C;font-family:Georgia,serif;text-align:right;font-weight:300;">A$${params.value}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#9B8E85;font-family:Arial,sans-serif;">From</td>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:14px;color:#1B2A4A;font-family:Georgia,serif;text-align:right;">${params.buyerName}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#9B8E85;font-family:Arial,sans-serif;">Valid Until</td>
                <td style="padding:8px 0;font-size:14px;color:#1B2A4A;font-family:Georgia,serif;text-align:right;">${params.expiryDate}</td>
              </tr>
            </table>
            ${params.message ? `
            <div style="margin-top:20px;padding:16px;background:#FFFFFF;border-left:3px solid #C9A84C;border-radius:0 2px 2px 0;">
              <p style="margin:0;font-size:13px;color:#5C5147;font-style:italic;font-family:Georgia,serif;line-height:1.6;">"${params.message}"</p>
            </div>` : ''}
          </td></tr>
        </table>
      </td></tr>
      <tr><td style="padding:0 40px 30px;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#F5F0EB;border-radius:2px;">
          <tr><td style="padding:20px;">
            <p style="margin:0 0 8px;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#C9A84C;font-family:Arial,sans-serif;">How to Redeem</p>
            <p style="margin:0;font-size:13px;color:#5C5147;line-height:1.7;font-family:Georgia,serif;">Simply present your certificate code <strong style="color:#1B2A4A;">${params.certificateCode}</strong> to Leticia at the time of your appointment. Your certificate value will be deducted from your treatment total on the day.</p>
          </td></tr>
        </table>
      </td></tr>
      <tr><td style="padding:0 40px 30px;">
        <p style="margin:0 0 8px;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#9B8E85;font-family:Arial,sans-serif;">Important Notes</p>
        <ul style="margin:0;padding:0 0 0 16px;font-size:12px;color:#9B8E85;line-height:2;font-family:Georgia,serif;">
          <li>Valid for 1 year from date of purchase</li>
          <li>Cannot be used to book appointments online — present at appointment</li>
          <li>May be transferred to another person</li>
          <li>Non-refundable</li>
          <li>Partial redemptions permitted — remaining balance is retained</li>
        </ul>
      </td></tr>
      <tr><td align="center" style="padding:30px 40px;background:#1B2A4A;">
        <p style="margin:0 0 4px;font-size:11px;letter-spacing:4px;color:#C9A84C;text-transform:uppercase;font-family:Arial,sans-serif;">The Brow Manor</p>
        <p style="margin:0 0 12px;font-size:12px;color:#8A9DB8;font-family:Georgia,serif;font-style:italic;">Brow Artistry · North Lakes & Bongaree</p>
        <p style="margin:0;font-size:11px;color:#8A9DB8;font-family:Arial,sans-serif;">
          <a href="https://instagram.com/thebrowmanorr" style="color:#C9A84C;text-decoration:none;">@thebrowmanorr</a>
          &nbsp;·&nbsp;
          <a href="mailto:leticiaeast04@gmail.com" style="color:#8A9DB8;text-decoration:none;">leticiaeast04@gmail.com</a>
        </p>
        <p style="margin:12px 0 0;font-size:10px;color:#4A5568;font-family:Arial,sans-serif;font-style:italic;">Where every brow tells a story of quiet elegance.</p>
      </td></tr>
      <tr><td style="background:linear-gradient(to right,#C9A84C,#D4B96A,#C9A84C);height:4px;"></td></tr>
    </table>
    </td></tr>
  </table>
  </body>
  </html>`;

  return sendEmail(params.buyerEmail, `Your Gift Certificate — The Brow Manor (${params.certificateCode})`, html);
}

// EMAIL 4 — Manor Member interest received
export async function sendMembershipInterestEmail(params: {
  name: string;
  email: string;
  phone?: string;
  message?: string;
}): Promise<boolean> {
  const html = `
  <!DOCTYPE html>
  <html>
  <head><meta charset="utf-8"></head>
  <body style="margin:0;padding:0;background-color:#FDFAF5;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#FDFAF5;padding:40px 20px;">
    <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border:1px solid #E8DDD0;border-radius:2px;overflow:hidden;">
      <tr><td style="background:linear-gradient(to right,#C9A84C,#D4B96A,#C9A84C);height:6px;"></td></tr>
      <tr><td align="center" style="padding:40px;">
        <p style="margin:0;font-size:11px;letter-spacing:4px;color:#C9A84C;text-transform:uppercase;font-family:Arial,sans-serif;">The Brow Manor</p>
        <h1 style="margin:8px 0 0;font-size:28px;font-weight:300;color:#1B2A4A;">New Manor Member Interest</h1>
      </td></tr>
      <tr><td style="padding:0 40px 40px;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#FDFAF5;border:1px solid #E8DDD0;border-radius:2px;">
          <tr><td style="padding:24px;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:11px;color:#9B8E85;font-family:Arial,sans-serif;">Name</td>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:14px;color:#1B2A4A;font-family:Georgia,serif;text-align:right;">${params.name}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:11px;color:#9B8E85;font-family:Arial,sans-serif;">Email</td>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:14px;color:#1B2A4A;font-family:Georgia,serif;text-align:right;">${params.email}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:11px;color:#9B8E85;font-family:Arial,sans-serif;">Phone</td>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:14px;color:#1B2A4A;font-family:Georgia,serif;text-align:right;">${params.phone || 'Not provided'}</td>
              </tr>
              ${params.message ? `
              <tr>
                <td colspan="2" style="padding:12px 0 0;">
                  <p style="margin:0 0 6px;font-size:11px;color:#9B8E85;font-family:Arial,sans-serif;">Message</p>
                  <p style="margin:0;font-size:13px;color:#5C5147;font-family:Georgia,serif;font-style:italic;line-height:1.6;">"${params.message}"</p>
                </td>
              </tr>` : ''}
            </table>
          </td></tr>
        </table>
      </td></tr>
      <tr><td style="background:linear-gradient(to right,#C9A84C,#D4B96A,#C9A84C);height:4px;"></td></tr>
    </table>
    </td></tr>
  </table>
  </body>
  </html>`;

  await sendEmail(LETICIA_EMAIL, `New Manor Member Interest: ${params.name}`, html);
  return sendEmail(params.email, 'Your Manor Membership Interest — The Brow Manor', `
  <!DOCTYPE html><html><head><meta charset="utf-8"></head>
  <body style="margin:0;padding:0;background:#FDFAF5;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;background:#FDFAF5;">
    <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border:1px solid #E8DDD0;border-radius:2px;overflow:hidden;">
      <tr><td style="background:linear-gradient(to right,#C9A84C,#D4B96A,#C9A84C);height:6px;"></td></tr>
      <tr><td align="center" style="padding:40px;">
        <p style="margin:0;font-size:11px;letter-spacing:4px;color:#C9A84C;text-transform:uppercase;font-family:Arial,sans-serif;">The Brow Manor</p>
        <h1 style="margin:8px 0 0;font-size:28px;font-weight:300;color:#1B2A4A;">Your Interest Has Been Noted</h1>
        <p style="margin:12px 0 0;font-size:14px;color:#5C5147;line-height:1.8;font-family:Georgia,serif;">Dear ${params.name}, thank you for your interest in becoming a Manor Member. Leticia will be in touch personally with all the details. We look forward to welcoming you into The Manor.</p>
      </td></tr>
      <tr><td style="background:linear-gradient(to right,#C9A84C,#D4B96A,#C9A84C);height:4px;"></td></tr>
    </table>
    </td></tr>
  </table>
  </body></html>`);
}

// EMAIL 5 — Contact form message to Leticia
export async function sendContactEmail(params: {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}): Promise<boolean> {
  const html = `
  <!DOCTYPE html>
  <html>
  <head><meta charset="utf-8"></head>
  <body style="margin:0;padding:0;background-color:#FDFAF5;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#FDFAF5;padding:40px 20px;">
    <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border:1px solid #E8DDD0;border-radius:2px;overflow:hidden;">
      <tr><td style="background:linear-gradient(to right,#C9A84C,#D4B96A,#C9A84C);height:6px;"></td></tr>
      <tr><td align="center" style="padding:40px 40px 20px;">
        <p style="margin:0;font-size:11px;letter-spacing:4px;color:#C9A84C;text-transform:uppercase;font-family:Arial,sans-serif;">The Brow Manor</p>
        <h1 style="margin:8px 0 0;font-size:28px;font-weight:300;color:#1B2A4A;font-family:Georgia,serif;">New Contact Message</h1>
      </td></tr>
      <tr><td style="padding:20px 40px 40px;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#FDFAF5;border:1px solid #E8DDD0;border-radius:2px;">
          <tr><td style="padding:24px;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:11px;color:#9B8E85;font-family:Arial,sans-serif;text-transform:uppercase;letter-spacing:1px;">Name</td>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:14px;color:#1B2A4A;font-family:Georgia,serif;text-align:right;">${params.name}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:11px;color:#9B8E85;font-family:Arial,sans-serif;text-transform:uppercase;letter-spacing:1px;">Email</td>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:14px;color:#1B2A4A;font-family:Georgia,serif;text-align:right;">${params.email}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:11px;color:#9B8E85;font-family:Arial,sans-serif;text-transform:uppercase;letter-spacing:1px;">Phone</td>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:14px;color:#1B2A4A;font-family:Georgia,serif;text-align:right;">${params.phone}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:11px;color:#9B8E85;font-family:Arial,sans-serif;text-transform:uppercase;letter-spacing:1px;">Subject</td>
                <td style="padding:8px 0;border-bottom:1px solid #F0EAE4;font-size:14px;color:#1B2A4A;font-family:Georgia,serif;text-align:right;">${params.subject}</td>
              </tr>
            </table>
            <div style="margin-top:16px;padding:16px;background:#FFFFFF;border-left:3px solid #C9A84C;border-radius:0 2px 2px 0;">
              <p style="margin:0 0 6px;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#9B8E85;font-family:Arial,sans-serif;">Message</p>
              <p style="margin:0;font-size:13px;color:#5C5147;font-family:Georgia,serif;line-height:1.7;">${params.message}</p>
            </div>
          </td></tr>
        </table>
      </td></tr>
      <tr><td style="background:linear-gradient(to right,#C9A84C,#D4B96A,#C9A84C);height:4px;"></td></tr>
    </table>
    </td></tr>
  </table>
  </body>
  </html>`;

  return sendEmail(LETICIA_EMAIL, `New Contact Message: ${params.subject} — from ${params.name}`, html);
}
