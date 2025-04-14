import nodemailer from 'nodemailer';

// Create test account for Ethereal to ensure we can always send test emails
const createTestAccount = async () => {
  try {
    // Generate test SMTP service account
    const testAccount = await nodemailer.createTestAccount();
    console.log('Created test email account:', testAccount.user);
    return testAccount;
  } catch (error) {
    console.error('Failed to create test email account:', error);
    // Fallback to default values if creation fails
    return {
      user: 'ethereal.user@ethereal.email',
      pass: 'ethereal_password',
    };
  }
};

// Gmail transport configuration
const createGmailTransport = () => {
  console.log('Creating Gmail transporter with user:', process.env.EMAIL_USER);

  // Gmail configuration based on nodemailer recommended settings
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
  });
};

// Create transporter for sending emails
const createTransporter = async () => {
  // Check if we're in production environment or if we're forcing production email settings
  if (
    process.env.NODE_ENV === 'production' ||
    process.env.FORCE_PRODUCTION_EMAIL === 'true'
  ) {
    // Use Gmail transport
    return createGmailTransport();
  } else {
    // For development/testing, use Ethereal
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
 * Send an email
 * @param {Object} options - Email options
 * @param {string} options.to - Recipient email
 * @param {string} options.subject - Email subject
 * @param {string} options.text - Plain text version of the email
 * @param {string} options.html - HTML version of the email
 * @returns {Promise<Object>} - Result of the email sending operation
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
        : 'Survey Leveling App <test@example.com>';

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

    // Only log and return preview URL for non-production environments and non-forced production emails
    const isRealEmail =
      process.env.FORCE_PRODUCTION_EMAIL === 'true' ||
      process.env.NODE_ENV === 'production';

    if (!isRealEmail && info.messageUrl) {
      console.log(`Preview URL: ${nodemailer.getTestMessageUrl(info)}`);

      return {
        success: true,
        messageId: info.messageId,
        previewUrl: nodemailer.getTestMessageUrl(info),
      };
    }

    // For real emails, tell the user to check their inbox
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
 * Send a password reset email
 * @param {string} email - Recipient email
 * @param {string} resetUrl - Password reset URL
 * @returns {Promise<Object>} - Result of the email sending operation
 */
export const sendPasswordResetEmail = async (email, resetUrl) => {
  const subject = 'Password Reset Request';

  const text = `
Hello,

You requested a password reset for your Survey Leveling App account.

Please use the following link to reset your password:
${resetUrl}

This link will expire in 1 hour.

If you didn't request this, please ignore this email and your password will remain unchanged.

Thanks,
The Survey Leveling App Team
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
    <p>You've requested a password reset for your Survey Leveling App account.</p>
    <p>Please click the button below to set a new password. This link will expire in 1 hour.</p>
    
    <a href="${resetUrl}" class="button">Reset Password</a>
    
    <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
    <p>${resetUrl}</p>
    
    <p>If you didn't request this reset, you can safely ignore this email and your password will remain unchanged.</p>
    
    <p>Thanks,<br>The Survey Leveling App Team</p>
    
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
