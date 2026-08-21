import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import nodemailer from "nodemailer";

dotenv.config();

const app = express();
app.use(express.json());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  })
);

// ---- In-memory OTP store ----
// Structure: { "email@example.com": { otp: "123456", expiresAt: 169999999, verified: false } }
// NOTE: This is fine for learning/small projects. For production, use Redis or a DB table
// with an expiry (TTL) instead of an in-memory object, since this resets on server restart
// and won't work across multiple server instances.
const otpStore = new Map();

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const OTP_LENGTH = 6;

function generateOTP() {
  const min = 10 ** (OTP_LENGTH - 1);
  const max = 10 ** OTP_LENGTH - 1;
  return Math.floor(min + Math.random() * (max - min)).toString();
}

// ---- Mail transporter ----
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Verify transporter config on startup (helps catch bad credentials early)
transporter.verify((error) => {
  if (error) {
    console.error("❌ Mail transporter error:", error.message);
    console.error(
      "   Check EMAIL_USER / EMAIL_PASS in your .env file (Gmail requires an App Password)."
    );
  } else {
    console.log("✅ Mail server is ready to send emails");
  }
});

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ---- Route: send OTP ----
app.post("/api/send-otp", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ success: false, message: "Please provide a valid email address." });
    }

    const otp = generateOTP();
    const expiresAt = Date.now() + OTP_EXPIRY_MS;

    otpStore.set(email, { otp, expiresAt, verified: false });

    await transporter.sendMail({
      from: `"Email Verification" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Your verification code",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto;">
          <h2 style="color:#2563eb;">Verify your email</h2>
          <p>Use the code below to verify your email address. This code expires in 5 minutes.</p>
          <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; background:#f3f4f6; padding: 16px 24px; border-radius: 8px; text-align:center;">
            ${otp}
          </div>
          <p style="color:#6b7280; margin-top:16px;">If you didn't request this, you can safely ignore this email.</p>
        </div>
      `,
    });

    console.log(`OTP sent to ${email}`); // don't log the OTP itself in real apps

    return res.json({ success: true, message: "OTP sent to your email." });
  } catch (err) {
    console.error("send-otp error:", err.message);
    return res.status(500).json({ success: false, message: "Failed to send OTP. Try again." });
  }
});

// ---- Route: verify OTP ----
app.post("/api/verify-otp", (req, res) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return res.status(400).json({ success: false, message: "Email and OTP are required." });
  }

  const record = otpStore.get(email);

  if (!record) {
    return res.status(400).json({ success: false, message: "No OTP found for this email. Please request a new one." });
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(email);
    return res.status(400).json({ success: false, message: "OTP has expired. Please request a new one." });
  }

  if (record.otp !== otp.toString().trim()) {
    return res.status(400).json({ success: false, message: "Incorrect OTP. Please try again." });
  }

  record.verified = true;
  otpStore.set(email, record);

  return res.json({ success: true, message: "Email verified successfully!" });
});

// ---- Route: resend OTP (alias of send-otp, kept for clarity on the frontend) ----
app.post("/api/resend-otp", async (req, res) => {
  req.url = "/api/send-otp";
  app._router.handle(req, res);
});

app.get("/", (_req, res) => {
  res.send("Email OTP backend is running.");
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
