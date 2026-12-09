const { getTransporter } = require("../config/email");

class EmailDeliveryError extends Error {
  constructor(message = "Email could not be sent", options = {}) {
    super(message);
    this.name = "EmailDeliveryError";
    this.code = "EMAIL_SEND_FAILED";
    this.reason = options.reason;
  }
}

const logEmailFailure = (error, context = {}) => {
  console.error("Email delivery failed:", {
    to: context.to,
    code: error.code,
    responseCode: error.responseCode,
    command: error.command,
  });
};

const sendEmail = async ({ to, subject, html, text, replyTo }) => {
  if (!to || !subject || (!html && !text)) {
    const error = new EmailDeliveryError("Email recipient, subject and content are required");
    error.code = "EMAIL_INVALID_INPUT";
    throw error;
  }

  let transport;

  try {
    transport = getTransporter();
  } catch (error) {
    console.error("Email configuration error:", {
      code: error.code,
      missing: error.missing,
    });
    throw new EmailDeliveryError("Email service is not configured", {
      reason: error.code,
    });
  }

  try {
    const info = await transport.sendMail({
      from: process.env.EMAIL_FROM,
      to,
      subject,
      html,
      text,
      ...(replyTo ? { replyTo } : {}),
    });

    return {
      success: true,
      messageId: info.messageId,
      accepted: info.accepted || [],
      rejected: info.rejected || [],
    };
  } catch (error) {
    logEmailFailure(error, { to });
    throw new EmailDeliveryError("Email could not be sent", {
      reason: error.code || "SMTP_ERROR",
    });
  }
};

module.exports = {
  sendEmail,
  EmailDeliveryError,
};
