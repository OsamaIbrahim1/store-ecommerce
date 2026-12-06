import { logger } from "./logger.js";

let transporter;

const smtpConfigured = () => Boolean(process.env.SMTP_HOST);

async function getTransporter() {
  if (transporter) return transporter;
  const { default: nodemailer } = await import("nodemailer"); // optional dependency: only needed with SMTP_HOST
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  return transporter;
}

// Sends an e-mail. Never throws: a broken mail server must not turn "forgot password" into a 500
// (which would also reveal that the address exists). Failures are logged.
// Without SMTP_HOST, development prints the message (with the link) to the console instead.
export async function sendMail({ to, subject, text }) {
  if (!smtpConfigured()) {
    if (process.env.NODE_ENV === "production") {
      logger.warn("mail not sent: SMTP_HOST is not configured", { subject });
    } else {
      logger.info("mail (SMTP not configured, printing instead)", { to, subject, text });
    }
    return false;
  }
  try {
    const mailer = await getTransporter();
    await mailer.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text });
    return true;
  } catch (err) {
    logger.error("mail failed", { subject, error: err });
    return false;
  }
}
