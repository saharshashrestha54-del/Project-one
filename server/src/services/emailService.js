const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

class EmailService {

_createTransporter() {
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!user || !pass) {
      return null;
    }

    return nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT, 10) || 465,
      secure: process.env.SMTP_SECURE !== 'false',
      auth: { user, pass },
    });
  }

  async sendEmail({ to, subject, html, attachments = [] }) {
    const transporter = this._createTransporter();

    if (!transporter) {
      logger.info(`[Email Console Mock]\nTO: ${to}\nSUBJECT: ${subject}\nHTML LENGTH: ${html.length} chars\nATTACHMENTS: ${attachments.length} files`);
      if (process.env.NODE_ENV === 'production') {
        throw new Error('SMTP credentials are not configured in production environment variables.');
      }
      return true;
    }

    const fromAddress = process.env.SMTP_FROM || `Mercury Payroll <${process.env.SMTP_USER}>`;

    try {
      const info = await transporter.sendMail({
        from: fromAddress,
        to,
        subject,
        html,
        attachments,
      });
      logger.info(`Email sent successfully: messageId=${info.messageId}`);
      return true;
    } catch (error) {
      logger.error(`Failed to send email to ${to}: ${error.message}`);
      throw new Error(`Email dispatch failed: ${error.message}`);
    }
  }

  async sendOtpEmail(to, otp) {
    const subject = 'Verification OTP - Mercury Payroll 🔐';
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body {
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
            background-color: #f4f5f7;
            margin: 0;
            padding: 0;
          }
          .email-container {
            max-width: 600px;
            margin: 40px auto;
            background: #ffffff;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 4px 15px rgba(0,0,0,0.05);
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            padding: 40px 20px;
            text-align: center;
            color: #ffffff;
          }
          .header h1 {
            margin: 0;
            font-size: 28px;
            font-weight: 700;
            letter-spacing: -0.5px;
          }
          .content {
            padding: 40px 30px;
            color: #4a5568;
            line-height: 1.6;
            text-align: center;
          }
          .content h2 {
            color: #1a202c;
            margin-top: 0;
            text-align: left;
          }
          .otp-code {
            display: inline-block;
            font-size: 32px;
            font-weight: bold;
            color: #764ba2;
            letter-spacing: 6px;
            padding: 15px 30px;
            background-color: #f7fafc;
            border: 1px dashed #764ba2;
            border-radius: 8px;
            margin: 20px 0;
          }
          .footer {
            background-color: #f7fafc;
            padding: 20px;
            text-align: center;
            font-size: 12px;
            color: #a0aec0;
            border-top: 1px solid #edf2f7;
          }
        </style>
      </head>
      <body>
        <div class="email-container">
          <div class="header">
            <h1>Mercury Payroll</h1>
          </div>
          <div class="content">
            <h2>Verify Your Registration</h2>
            <p>Thank you for choosing Mercury Payroll. Please use the following One-Time Password (OTP) to complete your tenant registration process. This OTP is valid for 15 minutes.</p>
            <div class="otp-code">${otp}</div>
            <p>If you did not request this, please ignore this email.</p>
            <p style="text-align: left;">Best regards,<br><strong>The Mercury Payroll Team</strong></p>
          </div>
          <div class="footer">
            &copy; 2026 Mercury Payroll. All rights reserved.
          </div>
        </div>
      </body>
      </html>
    `;
    return await this.sendEmail({ to, subject, html });
  }

  async sendEmployeeWelcomeOtpEmail(to, name, otp) {
    const subject = 'Activate Your Mercury Payroll Account 🔐';
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body {
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
            background-color: #f4f5f7;
            margin: 0;
            padding: 0;
          }
          .email-container {
            max-width: 600px;
            margin: 40px auto;
            background: #ffffff;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 4px 15px rgba(0,0,0,0.05);
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            padding: 40px 20px;
            text-align: center;
            color: #ffffff;
          }
          .header h1 {
            margin: 0;
            font-size: 28px;
            font-weight: 700;
            letter-spacing: -0.5px;
          }
          .content {
            padding: 40px 30px;
            color: #4a5568;
            line-height: 1.6;
            text-align: center;
          }
          .content h2 {
            color: #1a202c;
            margin-top: 0;
            text-align: left;
          }
          .otp-code {
            display: inline-block;
            font-size: 32px;
            font-weight: bold;
            color: #764ba2;
            letter-spacing: 6px;
            padding: 15px 30px;
            background-color: #f7fafc;
            border: 1px dashed #764ba2;
            border-radius: 8px;
            margin: 20px 0;
          }
          .footer {
            background-color: #f7fafc;
            padding: 20px;
            text-align: center;
            font-size: 12px;
            color: #a0aec0;
            border-top: 1px solid #edf2f7;
          }
        </style>
      </head>
      <body>
        <div class="email-container">
          <div class="header">
            <h1>Mercury Payroll</h1>
          </div>
          <div class="content">
            <h2>Welcome, ${name}!</h2>
            <p>Your administrator has created an account for you on Mercury Payroll. Please use the verification code below on your first login to activate your account. This code is valid for 15 minutes.</p>
            <div class="otp-code">${otp}</div>
            <p>If you did not expect this invitation, please ignore this email.</p>
            <p style="text-align: left;">Best regards,<br><strong>The Mercury Payroll Team</strong></p>
          </div>
          <div class="footer">
            &copy; 2026 Mercury Payroll. All rights reserved.
          </div>
        </div>
      </body>
      </html>
    `;
    return await this.sendEmail({ to, subject, html });
  }

  async sendWelcomeEmail(to, name) {
    const subject = 'Welcome to Mercury Payroll! 🚀';
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body {
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
            background-color: #f4f5f7;
            margin: 0;
            padding: 0;
          }
          .email-container {
            max-width: 600px;
            margin: 40px auto;
            background: #ffffff;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 4px 15px rgba(0,0,0,0.05);
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            padding: 40px 20px;
            text-align: center;
            color: #ffffff;
          }
          .header h1 {
            margin: 0;
            font-size: 28px;
            font-weight: 700;
            letter-spacing: -0.5px;
          }
          .content {
            padding: 40px 30px;
            color: #4a5568;
            line-height: 1.6;
          }
          .content h2 {
            color: #1a202c;
            margin-top: 0;
          }
          .btn {
            display: inline-block;
            padding: 14px 30px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: #ffffff !important;
            text-decoration: none;
            border-radius: 8px;
            font-weight: bold;
            margin: 20px 0;
            box-shadow: 0 4px 6px rgba(118, 75, 162, 0.2);
          }
          .footer {
            background-color: #f7fafc;
            padding: 20px;
            text-align: center;
            font-size: 12px;
            color: #a0aec0;
            border-top: 1px solid #edf2f7;
          }
        </style>
      </head>
      <body>
        <div class="email-container">
          <div class="header">
            <h1>Mercury Payroll</h1>
          </div>
          <div class="content">
            <h2>Welcome to the team, ${name}!</h2>
            <p>Your account has been successfully created. We are excited to help you streamline your payroll, tax reporting, and attendance management with maximum ease.</p>
            <p>Click the button below to sign in and set up your dashboard:</p>
            <div style="text-align: center;">
              <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/login" class="btn">Get Started</a>
            </div>
            <p>If you have any questions, feel free to reach out to our support team at any time.</p>
            <p>Best regards,<br><strong>The Mercury Payroll Team</strong></p>
          </div>
          <div class="footer">
            &copy; 2026 Mercury Payroll. All rights reserved.
          </div>
        </div>
      </body>
      </html>
    `;
    return await this.sendEmail({ to, subject, html });
  }

  async sendMfaSetupEmail(to, name, qrCodeDataUri) {
    const subject = 'Setup Multi-Factor Authentication (MFA) 🔐';

    const matches = qrCodeDataUri.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
    let attachments = [];
    let cidSrc = 'cid:mfa-qr-code';

    if (matches && matches.length === 3) {
      const contentType = matches[1];
      const base64Data = matches[2];
      attachments.push({
        filename: 'mfa-qr.png',
        content: Buffer.from(base64Data, 'base64'),
        contentType,
        cid: 'mfa-qr-code',
      });
    } else {
      cidSrc = qrCodeDataUri;
    }

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body {
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
            background-color: #f4f5f7;
            margin: 0;
            padding: 0;
          }
          .email-container {
            max-width: 600px;
            margin: 40px auto;
            background: #ffffff;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 4px 15px rgba(0,0,0,0.05);
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            padding: 40px 20px;
            text-align: center;
            color: #ffffff;
          }
          .header h1 {
            margin: 0;
            font-size: 28px;
            font-weight: 700;
            letter-spacing: -0.5px;
          }
          .content {
            padding: 40px 30px;
            color: #4a5568;
            line-height: 1.6;
            text-align: center;
          }
          .content h2 {
            color: #1a202c;
            margin-top: 0;
            text-align: left;
          }
          .content p {
            text-align: left;
          }
          .qr-box {
            display: inline-block;
            margin: 30px auto;
            padding: 20px;
            border: 2px dashed #e2e8f0;
            border-radius: 12px;
            background: #f7fafc;
          }
          .qr-image {
            width: 200px;
            height: 200px;
            display: block;
          }
          .info-note {
            background-color: #ebf8ff;
            border-left: 4px solid #3182ce;
            color: #2b6cb0;
            padding: 15px;
            border-radius: 4px;
            text-align: left;
            font-size: 14px;
            margin: 20px 0;
          }
          .footer {
            background-color: #f7fafc;
            padding: 20px;
            text-align: center;
            font-size: 12px;
            color: #a0aec0;
            border-top: 1px solid #edf2f7;
          }
        </style>
      </head>
      <body>
        <div class="email-container">
          <div class="header">
            <h1>Mercury Payroll</h1>
          </div>
          <div class="content">
            <h2>Enable Multi-Factor Authentication, ${name}</h2>
            <p>To add an extra layer of security to your payroll account, scan the QR code below using your favorite authenticator app (such as Google Authenticator, Authy, or Microsoft Authenticator).</p>
            
            <div class="qr-box">
              <img src="${cidSrc}" alt="MFA QR Code" class="qr-image" />
            </div>

            <div class="info-note">
              <strong>How to scan:</strong><br>
              1. Open your authenticator app on your mobile device.<br>
              2. Tap the "+" button or scan option.<br>
              3. Scan the QR code image above and enter the 6-digit dynamic code to confirm.
            </div>

            <p>If you did not initiate this setup request, please contact your administrator immediately.</p>
            <p style="text-align: left;">Best regards,<br><strong>The Mercury Payroll Team</strong></p>
          </div>
          <div class="footer">
            &copy; 2026 Mercury Payroll. All rights reserved.
          </div>
        </div>
      </body>
      </html>
    `;

    return await this.sendEmail({ to, subject, html, attachments });
  }
}

module.exports = new EmailService();
