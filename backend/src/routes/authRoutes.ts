
import { Router } from "express";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomInt } from "crypto";
import db from "../config/db";
import authMiddleware from "../middleware/authMiddleware";

const router = Router();

const OTP_EXPIRY_MINUTES = 10;
const OTP_RESEND_SECONDS = 60;
const MAX_OTP_ATTEMPTS = 5;

// ============================================
// INTERFACES
// ============================================

interface PendingSignup extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  otp_hash: string;
  expires_at: Date | string;
  attempts: number;
  last_sent_at: Date | string;
  seconds_since_sent?: number;
}

// ============================================
// JWT TOKEN
// ============================================

function createToken(userId: number) {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is missing");
  }

  return jwt.sign({ userId }, secret, {
    expiresIn: "7d",
  });
}

// ============================================
// SAFE HTML TEXT
// ============================================

function safeText(value: string) {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
}

// ============================================
// GOOGLE APPS SCRIPT EMAIL SERVICE
// ============================================

async function sendGoogleAppsScriptEmail(
  email: string,
  subject: string,
  text: string,
  html: string
) {
  const scriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL;
  const secret = process.env.GOOGLE_APPS_SCRIPT_SECRET;

  if (!scriptUrl || !secret) {
    throw new Error(
      "Google Apps Script email configuration is missing"
    );
  }

  if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(scriptUrl)) {
    throw new Error("Invalid Google Apps Script Web App URL");
  }

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 30000);

  try {
    const response = await fetch(scriptUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        secret,
        to: email,
        subject,
        text,
        html,
      }),
      signal: controller.signal,
      redirect: "follow",
    });

    const responseText = await response.text();

    let result: {
      success?: boolean;
      message?: string;
    };

    try {
      result = JSON.parse(responseText);
    } catch {
      console.error(
        "Google Apps Script invalid response:",
        responseText.slice(0, 500)
      );

      throw new Error(
        "Google Apps Script returned an invalid response"
      );
    }

    if (!response.ok || result.success !== true) {
      console.error("Google Apps Script email error:", result);

      throw new Error(
        result.message ||
          `Email request failed with status ${response.status}`
      );
    }

    return result;
  } catch (error) {
    if (
      error instanceof Error &&
      error.name === "AbortError"
    ) {
      throw new Error(
        "Google Apps Script email request timed out"
      );
    }

    console.error("Google email service error:", error);

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

// ============================================
// COMMON EMAIL DESIGN
// ============================================

function emailLayout(content: string) {
  return `
    <div style="margin:0;padding:30px 12px;background:#090909;font-family:Arial,sans-serif;color:#ffffff;">
      <div style="max-width:560px;margin:auto;background:#141414;border:1px solid #292929;border-radius:18px;overflow:hidden;">

        <div style="padding:28px;text-align:center;background:#101010;">

          <div style="display:inline-block;padding:10px 18px;border-radius:12px;background:#A3FF12;color:#090909;font-size:23px;font-weight:800;">
            FitLife AI
          </div>

          <p style="color:#A3FF12;font-size:11px;letter-spacing:3px;font-weight:bold;">
            POWERED BY FITBYTES.AI
          </p>

        </div>

        <div style="padding:30px 26px;">
          ${content}
        </div>

        <div style="padding:18px;text-align:center;border-top:1px solid #292929;color:#888;font-size:12px;">
          FitLife AI · Powered by FitBytes.ai
        </div>

      </div>
    </div>
  `;
}

// ============================================
// SEND SIGNUP OTP EMAIL
// ============================================

async function sendOtpEmail(
  email: string,
  name: string,
  otp: string
) {
  const safeName = safeText(name);

  await sendGoogleAppsScriptEmail(
    email,
    "Your FitLife AI verification code",

    `Hello ${name},

Your verification OTP is ${otp}.

This code expires in ${OTP_EXPIRY_MINUTES} minutes.

FitLife AI | Powered by FitBytes.ai`,

    emailLayout(`
      <h2 style="color:#A3FF12;text-align:center;">
        Email Verification
      </h2>

      <p>Hello ${safeName},</p>

      <p>Use this code to verify your email address:</p>

      <div style="background:#202020;padding:20px;text-align:center;border-radius:12px;">

        <h1 style="color:#A3FF12;letter-spacing:9px;font-size:34px;">
          ${otp}
        </h1>

      </div>

      <p style="color:#bbbbbb;">
        This code expires in ${OTP_EXPIRY_MINUTES} minutes.
      </p>

      <p style="color:#888;">
        If you did not request this code, ignore this email.
      </p>
    `)
  );
}

// ============================================
// SEND WELCOME EMAIL
// ============================================

async function sendWelcomeEmail(
  email: string,
  name: string
) {
  const safeName = safeText(name);

  const frontendUrl = (
    process.env.FRONTEND_URL || "http://localhost:3000"
  ).replace(/\/$/, "");

  await sendGoogleAppsScriptEmail(
    email,
    "Congratulations! Welcome to FitLife AI",

    `Hi ${name},

Congratulations! Your FitLife AI account has been created successfully and your email is verified.

Your wellness journey starts now.

Complete your profile to get your personalised fitness, nutrition and wellness plan.

Thank you for joining FitLife AI.

${frontendUrl}

FitLife AI | Powered by FitBytes.ai`,

    emailLayout(`
      <div style="text-align:center;">

        <div style="width:64px;height:64px;line-height:64px;margin:auto;border-radius:50%;background:#1b260e;border:1px solid #A3FF1260;color:#A3FF12;font-size:32px;">
          ✓
        </div>

        <h1 style="color:#A3FF12;font-size:28px;">
          Congratulations!
        </h1>

      </div>

      <p>Hi ${safeName},</p>

      <p style="color:#dddddd;line-height:1.7;">
        Your email has been verified and your
        <strong style="color:#A3FF12;">
          FitLife AI account is ready!
        </strong>
      </p>

      <p style="color:#bbbbbb;line-height:1.7;">
        Your wellness journey starts here. Complete your profile to get your personalised fitness, nutrition and wellness plan.
      </p>

      <div style="padding:18px;border-radius:12px;background:#202020;border:1px solid #303030;">

        <p style="color:#A3FF12;font-weight:bold;">
          Your next step
        </p>

        <p style="color:#dddddd;line-height:1.6;">
          Add your age, height, weight, activity level and fitness goals.
        </p>

      </div>

      <p style="text-align:center;margin-top:28px;">

        <a href="${frontendUrl}"
          style="display:inline-block;padding:14px 25px;border-radius:10px;background:#A3FF12;color:#090909;text-decoration:none;font-weight:bold;">
          Open FitLife AI
        </a>

      </p>
    `)
  );
}

// ============================================
// SEND PASSWORD RESET OTP EMAIL
// ============================================

async function sendPasswordResetEmail(
  email: string,
  name: string,
  otp: string
) {
  const safeName = safeText(name);

  await sendGoogleAppsScriptEmail(
    email,
    "FitLife AI Password Reset OTP",

    `Hello ${name},

Your password reset OTP is ${otp}.

This code expires in ${OTP_EXPIRY_MINUTES} minutes.

If you did not request this, ignore this email.

FitLife AI | Powered by FitBytes.ai`,

    emailLayout(`
      <h2 style="color:#A3FF12;text-align:center;">
        Password Reset
      </h2>

      <p>Hello ${safeName},</p>

      <p>Use this OTP to reset your password:</p>

      <div style="background:#202020;padding:20px;text-align:center;border-radius:12px;">

        <h1 style="color:#A3FF12;letter-spacing:9px;font-size:34px;">
          ${otp}
        </h1>

      </div>

      <p style="color:#bbbbbb;">
        This code expires in ${OTP_EXPIRY_MINUTES} minutes.
      </p>

      <p style="color:#888;">
        If you did not request this, ignore this email.
      </p>
    `)
  );
}

// ============================================
// SIGNUP
// ============================================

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

    if (existing.length) {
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
      await sendOtpEmail(
        normalizedEmail,
        name.trim(),
        otp
      );
    } catch (error) {
      await db.execute(
        "DELETE FROM pending_signups WHERE email = ?",
        [normalizedEmail]
      );

      console.error("Signup OTP email error:", error);

      return res.status(500).json({
        success: false,
        message:
          "Unable to send verification email. Please try again.",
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

// ============================================
// VERIFY SIGNUP OTP
// ============================================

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
      `SELECT * FROM pending_signups
       WHERE email = ?
       LIMIT 1`,
      [normalizedEmail]
    );

    if (!pendingRows.length) {
      return res.status(404).json({
        success: false,
        message:
          "Signup request not found. Please sign up again.",
      });
    }

    const pending = pendingRows[0];

    if (Number(pending.attempts) >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        message:
          "Too many incorrect attempts. Please request a new OTP.",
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
        message:
          "OTP has expired. Please request a new OTP.",
      });
    }

    const matched = await bcrypt.compare(
      otp,
      pending.otp_hash
    );

    if (!matched) {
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

    // PRESERVE LEGACY PROFILE MIGRATION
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

    let welcomeEmailSent = false;

    try {
      await sendWelcomeEmail(
        normalizedEmail,
        pending.name
      );

      welcomeEmailSent = true;
    } catch (error) {
      console.error("Welcome email failed:", error);
    }

    const token = createToken(userId);

    return res.status(201).json({
      success: true,
      message: welcomeEmailSent
        ? "Congratulations! Your account is created and welcome email has been sent."
        : "Account created successfully, but welcome email could not be sent.",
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

// ============================================
// RESEND SIGNUP OTP
// ============================================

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

    const [rows] = await db.query<PendingSignup[]>(
      `SELECT *,
        TIMESTAMPDIFF(SECOND, last_sent_at, NOW()) AS seconds_since_sent
       FROM pending_signups
       WHERE email = ?
       LIMIT 1`,
      [normalizedEmail]
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message:
          "Signup request not found. Please sign up again.",
      });
    }

    const pending = rows[0];

    const secondsSinceSent = Number(
      pending.seconds_since_sent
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
      await sendOtpEmail(
        normalizedEmail,
        pending.name,
        otp
      );
    } catch (error) {
      console.error("Resend OTP email error:", error);

      return res.status(500).json({
        success: false,
        message:
          "Unable to resend OTP. Please try again.",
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

// ============================================
// FORGOT PASSWORD
// ============================================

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

    if (!users.length) {
      return res.json({
        success: true,
        message:
          "If this email is registered, a reset OTP has been sent.",
      });
    }

    const [existing] = await db.query<RowDataPacket[]>(
      `SELECT TIMESTAMPDIFF(SECOND, last_sent_at, NOW()) AS seconds_since_sent
       FROM password_reset_otps
       WHERE email = ?
       LIMIT 1`,
      [normalizedEmail]
    );

    if (
      existing.length &&
      Number(existing[0].seconds_since_sent) <
        OTP_RESEND_SECONDS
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
      await sendPasswordResetEmail(
        normalizedEmail,
        String(users[0].name),
        otp
      );
    } catch (error) {
      await db.execute(
        "DELETE FROM password_reset_otps WHERE email = ?",
        [normalizedEmail]
      );

      console.error(
        "Forgot password email error:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Unable to send password reset OTP",
      });
    }

    return res.json({
      success: true,
      message:
        "If this email is registered, a reset OTP has been sent.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to send password reset OTP",
    });
  }
});

// ============================================
// VERIFY PASSWORD RESET OTP
// ============================================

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
        message:
          "OTP expired or not found. Request a new OTP.",
      });
    }

    const resetRecord = rows[0];

    if (
      Number(resetRecord.attempts) >=
      MAX_OTP_ATTEMPTS
    ) {
      return res.status(429).json({
        success: false,
        message:
          "Too many incorrect attempts. Request a new OTP.",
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
      { expiresIn: "10m" }
    );

    return res.json({
      success: true,
      message: "OTP verified successfully",
      resetToken,
    });
  } catch (error) {
    console.error(
      "Reset OTP verification error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to verify reset OTP",
    });
  }
});

// ============================================
// RESET PASSWORD
// ============================================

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
      decoded = jwt.verify(
        resetToken,
        secret
      ) as jwt.JwtPayload;
    } catch {
      return res.status(400).json({
        success: false,
        message:
          "Reset session expired. Please start again.",
      });
    }

    if (
      decoded.purpose !== "password_reset" ||
      typeof decoded.email !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid password reset session",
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
        message:
          "Reset request expired. Please start again.",
      });
    }

    const passwordHash = await bcrypt.hash(
      newPassword,
      12
    );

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
      message:
        "Password reset successfully. You can now login.",
    });
  } catch (error) {
    console.error("Password reset error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reset password",
    });
  }
});

// ============================================
// LOGIN
// ============================================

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

// ============================================
// CURRENT LOGGED-IN USER
// ============================================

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
