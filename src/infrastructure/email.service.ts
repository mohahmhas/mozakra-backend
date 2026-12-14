
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

class EmailService {
  private readonly transporter = nodemailer.createTransport({
    host: env.MAIL_HOST,
    port: env.MAIL_PORT,
    secure: env.MAIL_PORT === 465,
    auth: {
      user: env.MAIL_USER,
      pass: env.MAIL_PASSWORD,
    },
  });

  async sendVerificationCode(
    email: string,
    otp: string,
  ): Promise<void> {
    await this.transporter.sendMail({
      from: {
        name: 'Mozakra',
        address: env.MAIL_USER,
      },
      to: email,
      subject: 'Verify your Mozakra account',

      text: `Your verification code is ${otp}. It expires in ${env.OTP_EXPIRES_IN_MINUTES} minutes.`,

      html: `
        <div style="
          font-family: Arial, sans-serif;
          max-width: 500px;
          margin: auto;
          padding: 30px;
          background: #f8f9fa;
          border-radius: 12px;
        ">
          <h2 style="color: #222;">Welcome to Mozakra!</h2>

          <p style="color: #555;">
            Use the verification code below to activate your account.
          </p>

          <div style="
            background: #ffffff;
            padding: 20px;
            text-align: center;
            border-radius: 8px;
            margin: 25px 0;
          ">
            <h1 style="
              letter-spacing: 10px;
              color: #2563eb;
              margin: 0;
            ">
              ${otp}
            </h1>
          </div>

          <p style="color: #777;">
            This code expires in
            ${env.OTP_EXPIRES_IN_MINUTES} minutes.
          </p>

          <p style="color: #999; font-size: 12px;">
            If you did not create a Mozakra account,
            you can safely ignore this email.
          </p>
        </div>
      `,
    });
  }

  async verifyConnection(): Promise<void> {
    await this.transporter.verify();
  }
}

export const emailService = new EmailService();
