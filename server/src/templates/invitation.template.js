const PRODUCT_NAME = "Rental Management System";

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const sanitizeHeader = (value) =>
  String(value ?? "").replace(/[\r\n]+/g, " ").trim();

const formatExpiry = (expiresAt) => {
  const date = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);

  if (Number.isNaN(date.getTime())) {
    return "in 7 days";
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(date) + " (UTC)";
};

const buildAcceptUrl = (appBaseUrl, rawToken) => {
  const base = String(appBaseUrl || process.env.APP_BASE_URL || "").replace(
    /\/+$/,
    "",
  );

  return `${base}/accept-invitation?token=${encodeURIComponent(rawToken)}`;
};

const buildInvitationEmail = ({
  workspaceName,
  inviterName,
  recipientEmail,
  role,
  rawToken,
  expiresAt,
  appBaseUrl,
}) => {
  const acceptUrl = buildAcceptUrl(appBaseUrl, rawToken);

  const safeWorkspace = escapeHtml(workspaceName || "a workspace");
  const safeInviter = escapeHtml(inviterName || "A workspace administrator");
  const safeRecipient = escapeHtml(recipientEmail);
  const safeRole = role ? escapeHtml(role) : "";
  const safeUrl = escapeHtml(acceptUrl);
  const expiryText = formatExpiry(expiresAt);

  const subject = sanitizeHeader(
    `You're invited to join ${workspaceName} on ${PRODUCT_NAME}`,
  );

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f5f7;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f5f7;padding:24px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background-color:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
            <tr>
              <td style="background-color:#1d4ed8;padding:24px 32px;">
                <p style="margin:0;font-size:18px;font-weight:bold;color:#ffffff;">${PRODUCT_NAME}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#111827;">You've been invited to join ${safeWorkspace}</h1>
                <p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#374151;">
                  <strong>${safeInviter}</strong> has invited you to collaborate in their property management workspace on ${PRODUCT_NAME}.
                </p>
                <p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#374151;">
                  This invitation was sent to <strong>${safeRecipient}</strong>${safeRole ? ` with the role <strong>${safeRole}</strong>` : ""}.
                </p>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#374151;">
                  Click the button below to review and accept the invitation.
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
                  <tr>
                    <td align="center" style="background-color:#1d4ed8;border-radius:6px;">
                      <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;">Accept Invitation</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#6b7280;">
                  If the button doesn't work, copy and paste this link into your browser:
                </p>
                <p style="margin:0 0 24px;font-size:13px;line-height:1.6;word-break:break-all;">
                  <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:#1d4ed8;">${safeUrl}</a>
                </p>
                <p style="margin:0 0 24px;font-size:13px;line-height:1.6;color:#6b7280;">
                  This invitation expires on <strong>${expiryText}</strong>.
                </p>
                <div style="border-top:1px solid #e5e7eb;padding-top:16px;">
                  <p style="margin:0;font-size:12px;line-height:1.6;color:#6b7280;">
                    Security notice: this invitation was intended only for ${safeRecipient}. If you were not expecting it, you can safely ignore this email. Please do not forward it, because the link allows the holder to accept the invitation.
                  </p>
                </div>
              </td>
            </tr>
            <tr>
              <td style="background-color:#f9fafb;padding:16px 32px;text-align:center;">
                <p style="margin:0;font-size:12px;color:#9ca3af;">${PRODUCT_NAME}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `You've been invited to join ${workspaceName} on ${PRODUCT_NAME}.`,
    "",
    `${inviterName || "A workspace administrator"} has invited you to collaborate in their property management workspace.`,
    `This invitation was sent to ${recipientEmail}${role ? ` with the role ${role}` : ""}.`,
    "",
    "Click the link below to review and accept the invitation:",
    acceptUrl,
    "",
    `This invitation expires on ${expiryText}.`,
    "",
    `Security notice: this invitation was intended only for ${recipientEmail}. If you were not expecting it, you can safely ignore this email. Please do not forward it, because the link allows the holder to accept the invitation.`,
    "",
    PRODUCT_NAME,
  ].join("\n");

  return { subject, html, text, acceptUrl };
};

module.exports = {
  buildInvitationEmail,
  escapeHtml,
};
