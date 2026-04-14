const nodemailer = require('nodemailer');

const sendEmail = async ({ to, subject, html, attachments }) => {
  try {
    // Basic verification of env vars (without logging secrets)
    if (!process.env.EMAIL || !process.env.EMAIL_PASSWORD) {
      throw new Error('Email configuration missing in environment variables');
    }

    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true, // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL,
        pass: process.env.EMAIL_PASSWORD,
      },
      connectionTimeout: 10000, 
      greetingTimeout: 10000, 
      socketTimeout: 20000,
    });

    const mailOptions = {
      from: `"Eventify" <${process.env.EMAIL}>`,
      to,
      subject,
      html,
      attachments,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('Email error:', error.message);
    // Throw error so critical flows (like OTP) can fail and inform the user
    throw new Error(`Failed to send email: ${error.message}`);
  }
};

const buildTicketEmail = ({ eventTitle, eventDate, eventTime, eventLocation, eventDescription, mapLink, ticketCount, qrCodeCid, posterUrl, userName, bookingId }) => {
  const posterTag = posterUrl
    ? `<img src="${posterUrl}" alt="Event Poster" style="width: 100%; height: 240px; object-fit: cover; display: block;" />`
    : `<div style="width: 100%; height: 200px; background: linear-gradient(135deg, #2563eb, #7c3aed); display: flex; align-items: center; justify-content: center;"><h2 style="color: white; font-family: sans-serif;">EVENTIFY VIP</h2></div>`;

  const dateObject = new Date(eventDate);
  const formattedDate = dateObject.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });

  return `
    <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #030712; padding: 50px 20px; min-height: 100vh;">
      
      <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 32px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(255,255,255,0.05);">
        
        <!-- Premium Hero Image -->
        <tr>
          <td style="position: relative; background: #000;">
            ${posterTag}
          </td>
        </tr>

        <!-- Branding Ribbon -->
        <tr>
          <td style="background: linear-gradient(90deg, #3b82f6, #8b5cf6, #ec4899); height: 6px; width: 100%;"></td>
        </tr>

        <!-- Main Content -->
        <tr>
          <td style="background-color: #111827; padding: 40px;">
            
            <p style="margin: 0 0 10px 0; color: #9ca3af; font-size: 14px; text-transform: uppercase; letter-spacing: 2px;">Digital VIP Pass</p>
            <h1 style="margin: 0 0 30px 0; font-size: 36px; font-weight: 900; line-height: 1.1; color: #f9fafb;">${eventTitle}</h1>
            
            <p style="margin: 0 0 30px 0; color: #d1d5db; font-size: 16px; line-height: 1.5;">Welcome <strong>${userName}</strong>, your premium access is secured. Present this digital ticket at the entrance.</p>

            <!-- Data Grid -->
            <div style="background-color: #1f2937; border-radius: 16px; padding: 25px; margin-bottom: 30px; border: 1px solid #374151;">
              <table border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td width="50%" style="padding-bottom: 20px;">
                    <p style="margin: 0 0 5px 0; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #8b5cf6; font-weight: 800;">Date & Time</p>
                    <p style="margin: 0; font-size: 15px; color: #f3f4f6; font-weight: 700;">${formattedDate} • ${eventTime || 'TBA'}</p>
                  </td>
                  <td width="50%" style="padding-bottom: 20px; padding-left: 20px; border-left: 1px solid #374151;">
                    <p style="margin: 0 0 5px 0; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #ec4899; font-weight: 800;">Admit</p>
                    <p style="margin: 0; font-size: 15px; color: #f3f4f6; font-weight: 700;">${ticketCount} Guest(s)</p>
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding-top: 20px; border-top: 1px solid #374151;">
                    <p style="margin: 0 0 5px 0; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #3b82f6; font-weight: 800;">Location</p>
                    <p style="margin: 0; font-size: 14px; color: #f3f4f6; font-weight: 500; line-height: 1.4;">${eventLocation}</p>
                    ${mapLink ? `<a href="${mapLink}" style="display: inline-block; margin-top: 10px; font-size: 12px; color: #60a5fa; text-decoration: none; font-weight: bold; background: rgba(59, 130, 246, 0.1); padding: 5px 10px; border-radius: 6px;">📍 View on Map</a>` : ''}
                  </td>
                </tr>
              </table>
            </div>

            <!-- QR Code Stub Design -->
            <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background: #ffffff; border-radius: 20px;">
              <tr>
                <td style="padding: 30px; text-align: center;">
                  <p style="margin: 0 0 20px 0; font-size: 14px; font-weight: 900; letter-spacing: 4px; color: #111827; text-transform: uppercase;">Scan For Entry</p>
                  <img src="${qrCodeCid}" alt="Secure QR Ticket" style="width: 200px; height: 200px; display: block; margin: 0 auto; border-radius: 12px; box-shadow: 0 10px 25px rgba(0,0,0,0.15);" />
                  <p style="margin: 20px 0 0 0; font-size: 12px; font-family: monospace; color: #6b7280; letter-spacing: 2px;">TICKET ID: ${bookingId ? bookingId.toString().slice(-8).toUpperCase() : 'ENVT-0000'}</p>
                </td>
              </tr>
            </table>

          </td>
        </tr>

        <!-- Branding Footer -->
        <tr>
          <td style="background-color: #030712; padding: 30px; text-align: center;">
            <h2 style="margin: 0 0 10px 0; color: #ffffff; font-size: 20px; font-weight: 900; letter-spacing: 2px;">EVENTIFY</h2>
            <p style="margin: 0; color: #4b5563; font-size: 12px; line-height: 1.5;">This is a secure digital asset.<br>Do not share your QR code online.</p>
          </td>
        </tr>

      </table>
      
    </div>
  `;
};

const buildEventValidationEmail = (eventTitle, status, comment) => {
  const isApproved = status === 'approved';
  return `
    <div style="font-family: 'Inter', Helvetica, sans-serif; background-color: #f1f5f9; padding: 40px 20px; min-height: 100vh;">
      <table border="0" cellpadding="0" cellspacing="0" width="100%" max-width="600" style="margin: 0 auto; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.05);">
        
        <tr>
          <td style="background: ${isApproved ? 'linear-gradient(135deg, #10b981, #059669)' : 'linear-gradient(135deg, #ef4444, #b91c1c)'}; padding: 40px 30px; text-align: center;">
            <p style="margin: 0; font-size: 14px; font-weight: 700; color: rgba(255,255,255,0.9); letter-spacing: 2px; text-transform: uppercase;">Eventify Platform</p>
            <h1 style="margin: 15px 0 0 0; color: #ffffff; font-size: 28px; font-weight: 800;">Event ${isApproved ? 'Approved!' : 'Rejected'}</h1>
          </td>
        </tr>

        <tr>
          <td style="padding: 40px 30px;">
            <p style="margin: 0 0 20px 0; color: #334155; font-size: 16px; font-weight: 500; line-height: 1.6;">Hello Organizer,</p>
            <p style="margin: 0 0 25px 0; color: #475569; font-size: 15px; line-height: 1.6;">
              Your requested event <strong>"${eventTitle}"</strong> has been reviewed by the administrative team and is currently marked as: 
              <span style="display:inline-block; margin-left: 5px; padding: 4px 10px; background-color: ${isApproved ? '#d1fae5' : '#fee2e2'}; color: ${isApproved ? '#065f46' : '#991b1b'}; border-radius: 6px; font-weight: bold; font-size: 14px;">${status.toUpperCase()}</span>
            </p>

            ${!isApproved && comment ? `
              <div style="background-color: #f8fafc; border-left: 4px solid #ef4444; padding: 20px; margin-bottom: 25px; border-radius: 0 8px 8px 0;">
                <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 700; text-transform: uppercase; color: #64748b;">Admin Feedback</p>
                <p style="margin: 0; color: #334155; font-style: italic;">"${comment}"</p>
              </div>
            ` : ''}

            <p style="margin: 0; font-size: 14px; color: #64748b; line-height: 1.6;">
              ${isApproved ? 'Your event is now live on the public Explore page and open for bookings! Good luck!' : 'Please log in to your Organizer dashboard to edit the event and fix the issues mentioned above before it can be re-validated.'}
            </p>
          </td>
        </tr>

        <tr>
          <td style="background-color: #0f172a; padding: 25px; text-align: center; border-radius: 0 0 20px 20px;">
            <p style="margin: 0; color: #94a3b8; font-size: 12px; letter-spacing: 1px; text-transform: uppercase; font-weight: 600;">Powered by Eventify</p>
          </td>
        </tr>
      </table>
    </div>
  `;
};

module.exports = { sendEmail, buildTicketEmail, buildEventValidationEmail };
