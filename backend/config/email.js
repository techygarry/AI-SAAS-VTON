import nodemailer from 'nodemailer';

let transporter = null;

/**
 * Initialize email transporter
 * @returns {Object} Nodemailer transporter
 */
export const initializeEmailTransporter = () => {
  if (!transporter) {
    const emailConfig = {
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.EMAIL_PORT) || 587,
      secure: process.env.EMAIL_SECURE === 'true' || false, // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    };

    if (!emailConfig.auth.user || !emailConfig.auth.pass) {
      // Provide a development fallback using Ethereal for testing
      if ((process.env.NODE_ENV || 'development') !== 'production') {
        console.warn('⚠️  EMAIL_USER/EMAIL_PASSWORD not set. Using Ethereal test account (dev only).');
        return nodemailer.createTestAccount().then((testAccount) => {
          transporter = nodemailer.createTransport({
            host: 'smtp.ethereal.email',
            port: 587,
            secure: false,
            auth: {
              user: testAccount.user,
              pass: testAccount.pass,
            },
          });
          console.log('✅ Ethereal test transporter initialized');
          return transporter;
        });
      }
      console.warn('⚠️  Email credentials not configured. Email functionality will be disabled.');
      return null;
    }

    transporter = nodemailer.createTransport(emailConfig);

    console.log('✅ Email transporter initialized successfully');
  }

  return transporter;
};

/**
 * Get email transporter (lazy initialization)
 * @returns {Object} Nodemailer transporter
 */
export const getTransporter = () => {
  if (!transporter) {
    return initializeEmailTransporter();
  }
  return transporter;
};

/**
 * Send email
 * @param {Object} options - Email options
 * @returns {Promise<Object>} Send result
 */
export const sendEmail = async (options) => {
  const emailTransporter = await getTransporter();

  if (!emailTransporter) {
    console.warn('⚠️  Email not sent - transporter not configured');
    return { success: false, message: 'Email service not configured' };
  }

  const mailOptions = {
    from: process.env.EMAIL_FROM || `"AI Suit Platform" <${process.env.EMAIL_USER}>`,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  };

  try {
    const info = await emailTransporter.sendMail(mailOptions);
    console.log('✅ Email sent successfully:', info.messageId);
    // In dev with Ethereal, log preview URL
    const previewUrl = nodemailer.getTestMessageUrl?.(info);
    if (previewUrl) {
      console.log('🔗 Preview email at:', previewUrl);
    }
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Email send error:', error);
    throw error;
  }
};

/**
 * Send welcome email
 * @param {Object} user - User object
 * @returns {Promise<Object>} Send result
 */
export const sendWelcomeEmail = async (user) => {
  const subject = 'Welcome to AI Suit Visualization Platform!';
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Welcome to AI Suit Platform!</h1>
        </div>
        <div class="content">
          <p>Hi ${user.name},</p>
          <p>Thank you for joining AI Suit Visualization Platform! We're excited to have ${user.business_name} on board.</p>
          <p><strong>Your Plan:</strong> ${user.plan_type}</p>
          <p><strong>Monthly Credits:</strong> ${user.credits_remaining}</p>
          <p>Start generating stunning suit visualizations for your customers today!</p>
          <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/login" class="button">Get Started</a>
          <p>If you have any questions, feel free to reach out to our support team.</p>
          <p>Best regards,<br>The AI Suit Platform Team</p>
        </div>
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} AI Suit Platform. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await sendEmail({
    to: user.email,
    subject,
    html,
  });
};

/**
 * Send password reset email
 * @param {Object} user - User object
 * @param {string} resetToken - Password reset token
 * @returns {Promise<Object>} Send result
 */
export const sendPasswordResetEmail = async (user, resetToken) => {
  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password/${resetToken}`;
  const subject = 'Password Reset Request';
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #667eea; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Password Reset Request</h1>
        </div>
        <div class="content">
          <p>Hi ${user.name},</p>
          <p>We received a request to reset your password for your AI Suit Platform account.</p>
          <p>Click the button below to reset your password:</p>
          <a href="${resetUrl}" class="button">Reset Password</a>
          <p>Or copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #667eea;">${resetUrl}</p>
          <div class="warning">
            <strong>⚠️ Security Notice:</strong>
            <p>This link will expire in 1 hour for security reasons.</p>
            <p>If you didn't request a password reset, please ignore this email or contact support if you have concerns.</p>
          </div>
          <p>Best regards,<br>The AI Suit Platform Team</p>
        </div>
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} AI Suit Platform. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await sendEmail({
    to: user.email,
    subject,
    html,
  });
};

/**
 * Send subscription confirmation email
 * @param {Object} user - User object
 * @param {string} planType - Plan type
 * @returns {Promise<Object>} Send result
 */
export const sendSubscriptionConfirmationEmail = async (user, planType) => {
  const subject = `Subscription Confirmed - ${planType} Plan`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #28a745; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .plan-details { background: white; padding: 20px; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>✓ Subscription Confirmed</h1>
        </div>
        <div class="content">
          <p>Hi ${user.name},</p>
          <p>Your subscription to the <strong>${planType}</strong> plan has been confirmed!</p>
          <div class="plan-details">
            <h3>Plan Details:</h3>
            <p><strong>Plan:</strong> ${planType}</p>
            <p><strong>Monthly Credits:</strong> ${user.credits_remaining}</p>
            <p><strong>Next Billing Date:</strong> ${user.subscription_end_date ? new Date(user.subscription_end_date).toLocaleDateString() : 'N/A'}</p>
          </div>
          <p>Thank you for your payment! You can now enjoy all the features of your plan.</p>
          <p>Best regards,<br>The AI Suit Platform Team</p>
        </div>
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} AI Suit Platform. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await sendEmail({
    to: user.email,
    subject,
    html,
  });
};

/**
 * Send payment receipt email
 * @param {Object} user - User object
 * @param {Object} payment - Payment details
 * @returns {Promise<Object>} Send result
 */
export const sendPaymentReceiptEmail = async (user, payment) => {
  const subject = 'Payment Receipt - AI Suit Platform';
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #667eea; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .receipt { background: white; padding: 20px; border-radius: 5px; margin: 20px 0; }
        .receipt-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
        .total { font-size: 18px; font-weight: bold; color: #667eea; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Payment Receipt</h1>
        </div>
        <div class="content">
          <p>Hi ${user.name},</p>
          <p>Thank you for your payment! Here's your receipt:</p>
          <div class="receipt">
            <div class="receipt-row">
              <span>Payment ID:</span>
              <span>${payment.payment_id}</span>
            </div>
            <div class="receipt-row">
              <span>Date:</span>
              <span>${new Date(payment.paid_at || payment.created_at).toLocaleDateString()}</span>
            </div>
            <div class="receipt-row">
              <span>Description:</span>
              <span>${payment.payment_type === 'top_up' ? `${payment.credits_purchased} Credits Top-up` : `${payment.plan_type} Plan Subscription`}</span>
            </div>
            <div class="receipt-row total">
              <span>Total Amount:</span>
              <span>₹${(payment.amount / 100).toFixed(2)}</span>
            </div>
          </div>
          <p>Credits have been added to your account. Current balance: <strong>${user.credits_remaining} credits</strong></p>
          <p>Best regards,<br>The AI Suit Platform Team</p>
        </div>
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} AI Suit Platform. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await sendEmail({
    to: user.email,
    subject,
    html,
  });
};

export default {
  initializeEmailTransporter,
  getTransporter,
  sendEmail,
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendSubscriptionConfirmationEmail,
  sendPaymentReceiptEmail,
};
