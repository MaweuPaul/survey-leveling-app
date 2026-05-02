import nodemailer from 'nodemailer';

/**
 * Create an Ethereal test email account for development.
 * Falls back to placeholder credentials if account creation fails.
 *
 * @returns {Promise<{ user: string, pass: string }>}
 */
const createTestAccount = async () => {
  try {
    const testAccount = await nodemailer.createTestAccount();
    console.log('Created test email account:', testAccount.user);
    return testAccount;
  } catch (error) {
    console.error('Failed to create test email account:', error);
    return {
      user: 'ethereal.user@ethereal.email',
      pass: 'ethereal_password',
    };
  }
};

/**
 * Create a Gmail SMTP transport using app password credentials.
 *
 * @returns {Object} nodemailer transport
 */
const createGmailTransport = () => {
  console.log('Creating Gmail transporter with user:', process.env.EMAIL_USER);

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
  });
};

/**
 * Create the appropriate email transporter based on environment.
 * Production and FORCE_PRODUCTION_EMAIL=true use Gmail.
 * Everything else uses Ethereal (test inbox with preview URLs).
 *
 * @returns {Promise<Object>} nodemailer transport
 */
const createTransporter = async () => {
  if (
    process.env.NODE_ENV === 'production' ||
    process.env.FORCE_PRODUCTION_EMAIL === 'true'
  ) {
    return createGmailTransport();
  } else {
    const testAccount = await createTestAccount();

    console.log('Creating test email transporter with:', testAccount.user);

    return nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  }
};

/**
 * Send an email. Automatically selects the right transport (Gmail vs Ethereal).
 * Returns a preview URL in development for Ethereal test emails.
 *
 * @param {Object} options
 * @param {string} options.to - recipient email address
 * @param {string} options.subject - email subject line
 * @param {string} options.text - plain text body
 * @param {string} options.html - HTML body
 * @returns {Promise<{ success: boolean, messageId: string, previewUrl?: string, realEmail?: boolean }>}
 */
export const sendEmail = async ({ to, subject, text, html }) => {
  try {
    console.log(`Preparing to send email to: ${to}`);
    console.log(`Subject: ${subject}`);

    const transporter = await createTransporter();

    const from =
      process.env.NODE_ENV === 'production' ||
      process.env.FORCE_PRODUCTION_EMAIL === 'true'
        ? process.env.EMAIL_FROM
        : 'Surveyor <test@example.com>';

    console.log(`Sending from: ${from}`);

    const info = await transporter.sendMail({
      from,
      to,
      subject,
      text,
      html,
    });

    console.log('Email sent successfully!');
    console.log(`Message ID: ${info.messageId}`);

    const isRealEmail =
      process.env.FORCE_PRODUCTION_EMAIL === 'true' ||
      process.env.NODE_ENV === 'production';

    // In dev, return the Ethereal preview URL so the email can be inspected
    if (!isRealEmail && info.messageUrl) {
      console.log(`Preview URL: ${nodemailer.getTestMessageUrl(info)}`);

      return {
        success: true,
        messageId: info.messageId,
        previewUrl: nodemailer.getTestMessageUrl(info),
      };
    }

    console.log(`Real email sent to: ${to}`);

    return {
      success: true,
      messageId: info.messageId,
      realEmail: true,
    };
  } catch (error) {
    console.error('Error sending email:', error);
    if (error.code) {
      console.error(`Error code: ${error.code}`);
    }
    if (error.command) {
      console.error(`Command: ${error.command}`);
    }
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
