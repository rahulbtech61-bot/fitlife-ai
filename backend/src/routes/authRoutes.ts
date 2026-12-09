import { Router } from "express";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import { randomInt } from "crypto";
import db from "../config/db";
import authMiddleware from "../middleware/authMiddleware";

const router = Router();

const OTP_EXPIRY_MINUTES = 10;
const OTP_RESEND_SECONDS = 60;
const MAX_OTP_ATTEMPTS = 5;

interface PendingSignup extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  otp_hash: string;
  expires_at: Date | string;
  attempts: number;
  last_sent_at: Date | string;
}

function createToken(userId: number) {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is missing from .env");
  }

  return jwt.sign({ userId }, secret, {
    expiresIn: "7d",
  });
}

// SEND OTP EMAIL
async function sendOtpEmail(email: string, name: string, otp: string) {
  const emailUser = process.env.EMAIL_USER;
  const emailPassword = process.env.EMAIL_APP_PASSWORD?.replace(/\s/g, "");

  if (!emailUser || !emailPassword) {
    throw new Error("Email configuration is missing from .env");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: emailUser,
      pass: emailPassword,
    },
  });

  const safeName = name.replace(/[&<>"']/g, "");

  await transporter.sendMail({
    from: `"FitLife AI" <${emailUser}>`,
    to: email,
    subject: "Your FitLife AI verification code",
    text: `Hello ${safeName},

Your FitLife AI email verification code is ${otp}.

This code expires in ${OTP_EXPIRY_MINUTES} minutes.

If you did not request this code, please ignore this email.

FitLife AI | Powered by FitBytes.ai`,
    html: `
      <div style="font-family:Arial,sans-serif;background:#090909;color:#ffffff;padding:30px;border-radius:12px;max-width:500px;margin:auto;">
        <h1 style="color:#A3FF12;">FitLife AI</h1>
        <h2>Email Verification</h2>
        <p>Hello ${safeName},</p>
        <p>Use this code to verify your email address:</p>
        <div style="background:#1b1b1b;padding:20px;text-align:center;border-radius:10px;">
          <h1 style="color:#A3FF12;letter-spacing:8px;">${otp}</h1>
        </div>
        <p>This code expires in ${OTP_EXPIRY_MINUTES} minutes.</p>
        <p style="color:#aaaaaa;">If you did not request this code, ignore this email.</p>
        <p style="color:#A3FF12;">Powered by FitBytes.ai</p>
      </div>
    `,
  });
}

// SEND WELCOME EMAIL AFTER SUCCESSFUL SIGNUP
async function sendWelcomeEmail(email: string, name: string) {
  const emailUser = process.env.EMAIL_USER;
  const emailPassword = process.env.EMAIL_APP_PASSWORD?.replace(/\s/g, "");

  if (!emailUser || !emailPassword) {
    throw new Error("Email configuration is missing from .env");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: emailUser,
      pass: emailPassword,
    },
  });

  const safeName = name.replace(/[&<>"']/g, "");
  const frontendUrl = (
    process.env.FRONTEND_URL || "http://localhost:3000"
  ).replace(/\/$/, "");

  await transporter.sendMail({
    from: `"FitLife AI" <${emailUser}>`,
    to: email,
    subject: "Congratulations! Welcome to FitLife AI 🎉",
    text: `Hi ${safeName},

Congratulations! Your FitLife AI account has been created successfully and your email address is verified.

Your wellness journey starts now. Complete your profile to get your personalised fitness, nutrition and wellness plan.

Thank you for joining FitLife AI.

FitLife AI | Powered by FitBytes.ai
${frontendUrl}`,
    html: `
      <div style="margin:0;padding:32px 12px;background:#090909;font-family:Arial,Helvetica,sans-serif;color:#ffffff;">
        <div style="max-width:560px;margin:0 auto;background:#141414;border:1px solid #292929;border-radius:18px;overflow:hidden;">

          <div style="padding:30px 28px;text-align:center;background:#101010;">
            <div style="display:inline-block;padding:10px 18px;border-radius:12px;background:#A3FF12;color:#090909;font-size:22px;font-weight:800;letter-spacing:.3px;">
              FitLife AI
            </div>
            <p style="margin:12px 0 0;color:#A3FF12;font-size:11px;font-weight:bold;letter-spacing:3px;">
              POWERED BY FITBYTES.AI
            </p>
          </div>

          <div style="padding:30px 28px;">

            <div style="width:64px;height:64px;line-height:64px;margin:0 auto 18px;border-radius:50%;background:#A3FF1218;border:1px solid #A3FF1260;text-align:center;color:#A3FF12;font-size:32px;">
              ✓
            </div>

            <h1 style="margin:0 0 14px;text-align:center;color:#A3FF12;font-size:27px;">
              Congratulations!
            </h1>

            <p style="margin:0 0 14px;color:#ffffff;font-size:16px;">
              Hi ${safeName},
            </p>

            <p style="margin:0 0 14px;color:#dddddd;font-size:15px;line-height:1.7;">
              Your email has been verified and your
              <strong style="color:#A3FF12;">FitLife AI account is ready!</strong>
            </p>

            <p style="margin:0 0 24px;color:#bbbbbb;font-size:15px;line-height:1.7;">
              Your wellness journey starts here. Complete your profile to get your personalised fitness, nutrition and wellness plan.
            </p>

            <div style="padding:18px;border-radius:12px;background:#202020;border:1px solid #303030;">
              <p style="margin:0 0 8px;color:#A3FF12;font-size:14px;font-weight:bold;">
                Your next step
              </p>
              <p style="margin:0;color:#dddddd;font-size:14px;line-height:1.6;">
                Add your age, height, weight, activity level and goals to get started.
              </p>
            </div>

            <p style="margin:26px 0 0;text-align:center;">
              <a href="${frontendUrl}" style="display:inline-block;padding:13px 24px;border-radius:10px;background:#A3FF12;color:#090909;text-decoration:none;font-weight:bold;">
                Open FitLife AI
              </a>
            </p>

            <p style="margin:28px 0 0;color:#777777;font-size:12px;line-height:1.6;text-align:center;">
              If you did not create this account, please contact us and secure your email account.
            </p>

          </div>

          <div style="padding:18px;text-align:center;border-top:1px solid #292929;color:#888888;font-size:12px;">
            FitLife AI · Powered by FitBytes.ai
          </div>

        </div>
      </div>
    `,
  });
}

// SIGNUP: CREATE PENDING ACCOUNT AND SEND OTP
router.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 120 ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" ||
      password.length < 8
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Enter a valid name, email and password of at least 8 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [existing] = await db.query<RowDataPacket[]>(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [normalizedEmail]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    const otp = randomInt(100000, 1000000).toString();
    const passwordHash = await bcrypt.hash(password, 12);
    const otpHash = await bcrypt.hash(otp, 10);

    const expiresAt = new Date(
      Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
    );

    await db.execute<ResultSetHeader>(
      `INSERT INTO pending_signups
        (name, email, password_hash, otp_hash, expires_at, attempts, last_sent_at)
       VALUES (?, ?, ?, ?, ?, 0, NOW())
       ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        password_hash = VALUES(password_hash),
        otp_hash = VALUES(otp_hash),
        expires_at = VALUES(expires_at),
        attempts = 0,
        last_sent_at = NOW()`,
      [
        name.trim(),
        normalizedEmail,
        passwordHash,
        otpHash,
        expiresAt,
      ]
    );

    try {
      await sendOtpEmail(normalizedEmail, name.trim(), otp);
    } catch (emailError) {
      await db.execute(
        "DELETE FROM pending_signups WHERE email = ?",
        [normalizedEmail]
      );

      console.error("OTP email sending failed:", emailError);

      return res.status(500).json({
        success: false,
        message:
          "Unable to send verification email. Please check email configuration and try again.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Verification OTP sent to your email",
    });
  } catch (error) {
    console.error("Signup error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to start signup",
    });
  }
});

// VERIFY OTP: CREATE ACCOUNT AFTER SUCCESSFUL VERIFICATION
router.post("/verify-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (
      typeof email !== "string" ||
      typeof otp !== "string" ||
      !/^\d{6}$/.test(otp)
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid 6-digit OTP",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [pendingRows] = await db.query<PendingSignup[]>(
      `SELECT *
       FROM pending_signups
       WHERE email = ?
       LIMIT 1`,
      [normalizedEmail]
    );

    if (!pendingRows.length) {
      return res.status(404).json({
        success: false,
        message: "Signup request not found. Please sign up again.",
      });
    }

    const pending = pendingRows[0];

    if (pending.attempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        message: "Too many incorrect attempts. Please request a new OTP.",
      });
    }

    const [expiryRows] = await db.query<RowDataPacket[]>(
      `SELECT id FROM pending_signups
       WHERE email = ? AND expires_at > NOW()
       LIMIT 1`,
      [normalizedEmail]
    );

    if (!expiryRows.length) {
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new OTP.",
      });
    }

    const otpMatch = await bcrypt.compare(otp, pending.otp_hash);

    if (!otpMatch) {
      await db.execute(
        `UPDATE pending_signups
         SET attempts = attempts + 1
         WHERE email = ?`,
        [normalizedEmail]
      );

      return res.status(400).json({
        success: false,
        message: "Incorrect OTP. Please try again.",
      });
    }

    const [result] = await db.execute<ResultSetHeader>(
      `INSERT INTO users (name, email, password_hash)
       VALUES (?, ?, ?)`,
      [
        pending.name,
        normalizedEmail,
        pending.password_hash,
      ]
    );

    const userId = result.insertId;

    // PRESERVE LEGACY UNASSIGNED PROFILE MIGRATION
    if (userId === 1) {
      await db.query(
        `UPDATE profiles
         SET user_id = ?
         WHERE user_id IS NULL
         ORDER BY id DESC
         LIMIT 1`,
        [userId]
      );
    }

    await db.execute(
      "DELETE FROM pending_signups WHERE email = ?",
      [normalizedEmail]
    );

    // SEND WELCOME EMAIL AFTER ACCOUNT CREATION
    let welcomeEmailSent = false;

    try {
      await sendWelcomeEmail(normalizedEmail, pending.name);
      welcomeEmailSent = true;
    } catch (emailError) {
      console.error("Welcome email sending failed:", emailError);
    }

    const token = createToken(userId);

    return res.status(201).json({
      success: true,
      message: welcomeEmailSent
        ? "Congratulations! Your account is created and a welcome email has been sent."
        : "Congratulations! Your account is created, but the welcome email could not be sent. Please check the backend email configuration.",
      welcomeEmailSent,
      token,
      user: {
        id: userId,
        name: pending.name,
        email: normalizedEmail,
      },
    });
  } catch (error) {
    console.error("OTP verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify OTP",
    });
  }
});

// RESEND OTP
router.post("/resend-otp", async (req, res) => {
  try {
    const { email } = req.body;

    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [pendingRows] = await db.query<PendingSignup[]>(
      `SELECT *,
        TIMESTAMPDIFF(SECOND, last_sent_at, NOW()) AS seconds_since_sent
       FROM pending_signups
       WHERE email = ?
       LIMIT 1`,
      [normalizedEmail]
    );

    if (!pendingRows.length) {
      return res.status(404).json({
        success: false,
        message: "Signup request not found. Please sign up again.",
      });
    }

    const pending = pendingRows[0];

    const secondsSinceSent = Number(
      (
        pending as PendingSignup & {
          seconds_since_sent: number;
        }
      ).seconds_since_sent
    );

    if (secondsSinceSent < OTP_RESEND_SECONDS) {
      return res.status(429).json({
        success: false,
        message: `Please wait ${
          OTP_RESEND_SECONDS - secondsSinceSent
        } seconds before requesting another OTP.`,
      });
    }

    const otp = randomInt(100000, 1000000).toString();
    const otpHash = await bcrypt.hash(otp, 10);

    const expiresAt = new Date(
      Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
    );

    await db.execute(
      `UPDATE pending_signups
       SET otp_hash = ?,
           expires_at = ?,
           attempts = 0,
           last_sent_at = NOW()
       WHERE email = ?`,
      [otpHash, expiresAt, normalizedEmail]
    );

    try {
      await sendOtpEmail(normalizedEmail, pending.name, otp);
    } catch (emailError) {
      console.error("Resend OTP email failed:", emailError);

      return res.status(500).json({
        success: false,
        message: "Unable to resend OTP. Please try again.",
      });
    }

    return res.json({
      success: true,
      message: "A new verification OTP has been sent",
    });
  } catch (error) {
    console.error("Resend OTP error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to resend OTP",
    });
  }
});

// FORGOT PASSWORD: SEND OTP TO REGISTERED EMAIL
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;

    if (
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [users] = await db.query<RowDataPacket[]>(
      "SELECT id, name FROM users WHERE email = ? LIMIT 1",
      [normalizedEmail]
    );

    // SAME RESPONSE FOR REGISTERED AND UNREGISTERED EMAILS
    if (!users.length) {
      return res.json({
        success: true,
        message: "If this email is registered, a reset OTP has been sent.",
      });
    }

    const [existing] = await db.query<RowDataPacket[]>(
      `SELECT TIMESTAMPDIFF(SECOND, last_sent_at, NOW()) AS seconds_since_sent
       FROM password_reset_otps WHERE email = ? LIMIT 1`,
      [normalizedEmail]
    );

    if (
      existing.length &&
      Number(existing[0].seconds_since_sent) < OTP_RESEND_SECONDS
    ) {
      return res.status(429).json({
        success: false,
        message: `Please wait ${
          OTP_RESEND_SECONDS -
          Number(existing[0].seconds_since_sent)
        } seconds before trying again.`,
      });
    }

    const otp = randomInt(100000, 1000000).toString();
    const otpHash = await bcrypt.hash(otp, 10);

    const expiresAt = new Date(
      Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
    );

    await db.execute(
      `INSERT INTO password_reset_otps
       (email, otp_hash, expires_at, attempts, last_sent_at)
       VALUES (?, ?, ?, 0, NOW())
       ON DUPLICATE KEY UPDATE
       otp_hash = VALUES(otp_hash),
       expires_at = VALUES(expires_at),
       attempts = 0,
       last_sent_at = NOW()`,
      [normalizedEmail, otpHash, expiresAt]
    );

    try {
      const emailUser = process.env.EMAIL_USER;
      const emailPassword =
        process.env.EMAIL_APP_PASSWORD?.replace(/\s/g, "");

      if (!emailUser || !emailPassword) {
        throw new Error("Email configuration missing");
      }

      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: emailUser,
          pass: emailPassword,
        },
      });

      const safeName = String(users[0].name).replace(/[&<>"']/g, "");

      await transporter.sendMail({
        from: `"FitLife AI" <${emailUser}>`,
        to: normalizedEmail,
        subject: "FitLife AI Password Reset OTP",
        text: `Hello ${safeName},

Your password reset OTP is ${otp}.

This code expires in ${OTP_EXPIRY_MINUTES} minutes.

If you did not request this, please ignore this email.

FitLife AI | Powered by FitBytes.ai`,
        html: `
          <div style="font-family:Arial;background:#090909;color:white;padding:30px;border-radius:12px;">
            <h1 style="color:#A3FF12;">FitLife AI</h1>
            <h2>Password Reset</h2>
            <p>Hello ${safeName},</p>
            <p>Use this OTP to reset your password:</p>
            <h1 style="color:#A3FF12;letter-spacing:8px;">${otp}</h1>
            <p>This code expires in ${OTP_EXPIRY_MINUTES} minutes.</p>
            <p>Powered by FitBytes.ai</p>
          </div>
        `,
      });
    } catch (emailError) {
      await db.execute(
        "DELETE FROM password_reset_otps WHERE email = ?",
        [normalizedEmail]
      );

      throw emailError;
    }

    return res.json({
      success: true,
      message: "If this email is registered, a reset OTP has been sent.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to send password reset OTP",
    });
  }
});

// VERIFY PASSWORD RESET OTP
router.post("/verify-reset-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (
      typeof email !== "string" ||
      typeof otp !== "string" ||
      !/^\d{6}$/.test(otp)
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email and 6-digit OTP",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT * FROM password_reset_otps
       WHERE email = ? AND expires_at > NOW()
       LIMIT 1`,
      [normalizedEmail]
    );

    if (!rows.length) {
      return res.status(400).json({
        success: false,
        message: "OTP expired or not found. Request a new OTP.",
      });
    }

    const resetRecord = rows[0];

    if (Number(resetRecord.attempts) >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        message: "Too many incorrect attempts. Request a new OTP.",
      });
    }

    const matched = await bcrypt.compare(
      otp,
      resetRecord.otp_hash
    );

    if (!matched) {
      await db.execute(
        `UPDATE password_reset_otps
         SET attempts = attempts + 1
         WHERE email = ?`,
        [normalizedEmail]
      );

      return res.status(400).json({
        success: false,
        message: "Incorrect OTP. Please try again.",
      });
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is missing");
    }

    const resetToken = jwt.sign(
      {
        email: normalizedEmail,
        purpose: "password_reset",
      },
      secret,
      {
        expiresIn: "10m",
      }
    );

    return res.json({
      success: true,
      message: "OTP verified successfully",
      resetToken,
    });
  } catch (error) {
    console.error("Reset OTP verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify reset OTP",
    });
  }
});

// RESET PASSWORD
router.post("/reset-password", async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;

    if (
      typeof resetToken !== "string" ||
      typeof newPassword !== "string" ||
      newPassword.length < 8
    ) {
      return res.status(400).json({
        success: false,
        message:
          "A valid reset token and password of at least 8 characters are required",
      });
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is missing");
    }

    let decoded: jwt.JwtPayload;

    try {
      decoded = jwt.verify(resetToken, secret) as jwt.JwtPayload;
    } catch {
      return res.status(400).json({
        success: false,
        message: "Reset session expired. Please start again.",
      });
    }

    if (
      decoded.purpose !== "password_reset" ||
      typeof decoded.email !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid password reset session",
      });
    }

    const email = decoded.email;

    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT email FROM password_reset_otps
       WHERE email = ? AND expires_at > NOW()
       LIMIT 1`,
      [email]
    );

    if (!rows.length) {
      return res.status(400).json({
        success: false,
        message: "Reset request expired. Please start again.",
      });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    await db.execute(
      "UPDATE users SET password_hash = ? WHERE email = ?",
      [passwordHash, email]
    );

    await db.execute(
      "DELETE FROM password_reset_otps WHERE email = ?",
      [email]
    );

    return res.json({
      success: true,
      message: "Password reset successfully. You can now login.",
    });
  } catch (error) {
    console.error("Password reset error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reset password",
    });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [users] = await db.query<RowDataPacket[]>(
      `SELECT id, name, email, password_hash
       FROM users
       WHERE email = ?
       LIMIT 1`,
      [normalizedEmail]
    );

    if (!users.length) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const user = users[0];

    const passwordMatch = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = createToken(Number(user.id));

    return res.json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to login",
    });
  }
});

// CURRENT LOGGED-IN USER
router.get("/me", authMiddleware, async (_req, res) => {
  try {
    const userId = Number(res.locals.userId);

    const [users] = await db.query<RowDataPacket[]>(
      `SELECT id, name, email, created_at
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [userId]
    );

    if (!users.length) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.json({
      success: true,
      user: users[0],
    });
  } catch (error) {
    console.error("User fetch error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch user",
    });
  }
});

export default router;