const nodemailer = require("nodemailer");

const REQUIRED_ENV = ["SMTP_HOST", "SMTP_USER", "SMTP_PASS", "EMAIL_FROM"];
const DEFAULT_PORT = 587;

let transporter = null;

const getMissingConfig = () =>
  REQUIRED_ENV.filter((key) => !process.env[key] || !process.env[key].trim());

const isEmailConfigured = () => getMissingConfig().length === 0;

const parsePort = () => {
  const raw = process.env.SMTP_PORT;

  if (!raw) {
    return DEFAULT_PORT;
  }

  const port = Number(raw);

  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    const error = new Error("SMTP_PORT must be a valid port number");
    error.code = "EMAIL_CONFIG_INVALID";
    throw error;
  }

  return port;
};

const parseSecure = () =>
  String(process.env.SMTP_SECURE).toLowerCase() === "true";

const createTransporter = () => {
  const missing = getMissingConfig();

  if (missing.length > 0) {
    const error = new Error("Email service is not configured");
    error.code = "EMAIL_CONFIG_MISSING";
    error.missing = missing;
    throw error;
  }

  const port = parsePort();
  const secure = parseSecure();

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    pool: true,
    maxConnections: 3,
    maxMessages: 100,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    requireTLS: !secure,
    tls: {
      minVersion: "TLSv1.2",
      servername: process.env.SMTP_HOST,
    },
  });
};

const getTransporter = () => {
  if (!transporter) {
    transporter = createTransporter();
  }

  return transporter;
};

const verifyEmailConnection = async () => {
  try {
    await getTransporter().verify();
    return { success: true };
  } catch (error) {
    return {
      success: false,
      code: error.code || "EMAIL_VERIFY_FAILED",
      missing: error.missing,
    };
  }
};

const closeTransporter = () => {
  if (transporter) {
    transporter.close();
    transporter = null;
  }
};

module.exports = {
  getTransporter,
  verifyEmailConnection,
  isEmailConfigured,
  closeTransporter,
};
