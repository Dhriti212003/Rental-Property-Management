const path = require("path");

require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const {
  isEmailConfigured,
  verifyEmailConnection,
  closeTransporter,
} = require("../src/config/email");
const { sendEmail } = require("../src/services/email.service");

const main = async () => {
  if (!isEmailConfigured()) {
    console.error(
      "Email is not configured. Set SMTP_USER, SMTP_PASS and EMAIL_FROM in server/.env",
    );
    process.exitCode = 1;
    return;
  }

  const result = await verifyEmailConnection();

  if (!result.success) {
    console.error("SMTP connection failed:", result.code);
    process.exitCode = 1;
    return;
  }

  console.log("SMTP connection verified successfully.");

  if (process.argv.includes("--send")) {
    const sent = await sendEmail({
      to: process.env.SMTP_USER,
      subject: "Rental Management System - SMTP test",
      text: "If you can read this, Nodemailer is configured correctly.",
      html: "<p>If you can read this, Nodemailer is configured correctly.</p>",
    });

    console.log("Test email sent:", sent.messageId);
  }
};

main()
  .catch((error) => {
    console.error("Verification failed:", error.code || error.message);
    process.exitCode = 1;
  })
  .finally(() => closeTransporter());
