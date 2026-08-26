import axios from 'axios';

/**
 * Send an email using the Brevo HTTP API.
 * This bypasses Render's SMTP port blocks.
 *
 * @param {Object} options
 * @param {string} options.to - recipient email address
 * @param {string} options.subject - email subject line
 * @param {string} options.text - plain text body (optional if html is provided)
 * @param {string} options.html - HTML body
 * @returns {Promise<{ success: boolean, messageId: string }>}
 */
export const sendEmail = async ({ to, subject, text, html }) => {
  try {
    const apiKey = process.env.BREVO_API_KEY;
    if (!apiKey) {
      throw new Error('BREVO_API_KEY is not set in .env');
    }

    const fromEmail = process.env.EMAIL_FROM || process.env.EMAIL_USER;
    const appName = 'Surveyor';

    console.log(`Preparing to send email to: ${to} via Brevo API`);
    console.log(`Subject: ${subject}`);

    const payload = {
      sender: {
        name: appName,
        email: fromEmail,
      },
      to: [
        { email: to }
      ],
      subject: subject,
      htmlContent: html || text,
    };

    const response = await axios.post(
      'https://api.brevo.com/v3/smtp/email',
      payload,
      {
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      }
    );

    console.log('Email sent successfully via Brevo API!');
    
    return {
      success: true,
      messageId: response.data?.messageId || 'brevo-api-success',
      realEmail: true,
    };
  } catch (error) {
    console.error('Error sending email via Brevo API:', error?.response?.data || error.message);
    throw error;
  }
};

/**
 * Send a password reset email with a clickable reset link.
 * Token expires in 1 hour.
 *
 * @param {string} email - recipient email address
 * @param {string} resetUrl - full password reset URL (includes token)
 * @returns {Promise<Object>} result from sendEmail()
 */
export const sendPasswordResetEmail = async (email, resetUrl) => {
  const subject = 'Password Reset Request';

  const text = `
Hello,

You requested a password reset for your Surveyor account.

Please use the following link to reset your password:
${resetUrl}

This link will expire in 1 hour.

If you didn't request this, please ignore this email and your password will remain unchanged.

Thanks,
The Surveyor Team
  `;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body {
      font-family: Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
    }
    .container {
      padding: 20px;
      border: 1px solid #eee;
      border-radius: 5px;
    }
    .header {
      background-color: #f5d742;
      padding: 15px;
      border-radius: 5px 5px 0 0;
      margin-bottom: 20px;
    }
    .button {
      display: inline-block;
      background-color: #f5d742;
      color: #000;
      padding: 12px 25px;
      text-decoration: none;
      border-radius: 5px;
      margin: 20px 0;
      font-weight: bold;
    }
    .footer {
      margin-top: 30px;
      font-size: 12px;
      color: #777;
      border-top: 1px solid #eee;
      padding-top: 15px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>Reset Your Password</h2>
    </div>
    <p>Hello,</p>
    <p>You've requested a password reset for your Surveyor account.</p>
    <p>Please click the button below to set a new password. This link will expire in 1 hour.</p>
    
    <a href="${resetUrl}" class="button">Reset Password</a>
    
    <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
    <p>${resetUrl}</p>
    
    <p>If you didn't request this reset, you can safely ignore this email and your password will remain unchanged.</p>
    
    <p>Thanks,<br>The Surveyor Team</p>
    
    <div class="footer">
      <p>This is an automated email, please do not reply.</p>
    </div>
  </div>
</body>
</html>
  `;

  return sendEmail({
    to: email,
    subject,
    text,
    html,
  });
};

/**
 * Send a project invite email with a clickable link to accept.
 * Token expires in 48 hours.
 *
 * @param {string} email - recipient email address
 * @param {string} inviteLink - full invite URL (includes token)
 * @param {string} [company] - inviting company name, shown if present
 * @returns {Promise<Object>} result from sendEmail()
 */
export const sendInviteEmail = async (email, inviteLink, company) => {
  const subject = 'You have been invited to a Surveyor project';
  const companyLine = company ? ` at ${company}` : '';

  const text = `
Hello,

You've been invited to join a survey project${companyLine} on Surveyor.

Create your account using the link below to accept the invitation:
${inviteLink}

This link will expire in 48 hours.

If you weren't expecting this, you can safely ignore this email.

Thanks,
The Surveyor Team
  `;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body {
      font-family: Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
    }
    .container {
      padding: 20px;
      border: 1px solid #eee;
      border-radius: 5px;
    }
    .header {
      background-color: #f5d742;
      padding: 15px;
      border-radius: 5px 5px 0 0;
      margin-bottom: 20px;
    }
    .button {
      display: inline-block;
      background-color: #f5d742;
      color: #000;
      padding: 12px 25px;
      text-decoration: none;
      border-radius: 5px;
      margin: 20px 0;
      font-weight: bold;
    }
    .footer {
      margin-top: 30px;
      font-size: 12px;
      color: #777;
      border-top: 1px solid #eee;
      padding-top: 15px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>You're Invited</h2>
    </div>
    <p>Hello,</p>
    <p>You've been invited to join a survey project${companyLine} on Surveyor.</p>
    <p>Click the button below to create your account and accept the invitation. This link will expire in 48 hours.</p>

    <a href="${inviteLink}" class="button">Accept Invitation</a>

    <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
    <p>${inviteLink}</p>

    <p>If you weren't expecting this, you can safely ignore this email.</p>

    <p>Thanks,<br>The Surveyor Team</p>

    <div class="footer">
      <p>This is an automated email, please do not reply.</p>
    </div>
  </div>
</body>
</html>
  `;

  return sendEmail({
    to: email,
    subject,
    text,
    html,
  });
};
