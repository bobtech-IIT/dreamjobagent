/**
 * OMG Agent — 100% FREE Real Email Backend (Google Apps Script)
 * Sends REAL OTP emails & REAL Prompt Engineering Guide PDF emails directly via GmailApp.
 *
 * 60-SECOND SETUP:
 * 1. Open https://script.google.com -> New project
 * 2. Paste this entire file and save
 * 3. Click Deploy -> New deployment -> Type: Web app
 *    - Execute as: Me (your Gmail)
 *    - Who has access: Anyone
 * 4. Copy the generated Web App URL (https://script.google.com/macros/s/.../exec)
 * 5. Set it as VITE_EMAIL_BACKEND_URL in OMG Agent (or paste in Settings -> Live Email Backend).
 */

const GUIDE_PDF_URL = 'https://bobtech-iit.github.io/dreamjobagent/OMG-Prompt-Engineering-Guide.pdf';
const COUPON_CODE = 'OMG200';
const APP_NAME = 'OMG Agent';
const SENDER_EMAIL = 'buildwithbabu@hotmail.com';
const OTP_TTL_MINUTES = 10;

function getSenderOptions(baseOpts) {
  const opts = baseOpts || {};
  opts.name = APP_NAME;
  opts.replyTo = SENDER_EMAIL;
  // Works automatically if buildwithbabu@hotmail.com is verified in Gmail -> "Send mail as"
  try {
    const aliases = GmailApp.getAliases();
    if (aliases.indexOf(SENDER_EMAIL) !== -1) {
      opts.from = SENDER_EMAIL;
    }
  } catch (e) {
    // Fallback to default Gmail sender with replyTo = buildwithbabu@hotmail.com
  }
  return opts;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getCache() {
  return CacheService.getScriptCache();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim().toLowerCase());
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = String(body.action || '').trim();
    const email = String(body.email || '').trim().toLowerCase();

    if (!isValidEmail(email)) {
      return jsonResponse({ ok: false, error: 'Invalid email address.' });
    }

    // 1. REAL EMAIL OTP DELIVERY
    if (action === 'send_otp') {
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      getCache().put('otp:' + email, otp, OTP_TTL_MINUTES * 60);

      GmailApp.sendEmail(
        email,
        APP_NAME + ' — Your Login OTP: ' + otp,
        'Your 6-digit login OTP for OMG Agent is: ' + otp + '\n\nValid for ' + OTP_TTL_MINUTES + ' minutes. If you did not request this, ignore this email.',
        getSenderOptions({
          htmlBody:
            '<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">' +
            '<h2 style="color:#0f2a4a;margin:0 0 8px 0;">OMG <span style="color:#0d9488;">AGENT</span></h2>' +
            '<p style="color:#475569;font-size:13px;margin:0 0 16px 0;">Jobs. Referrals. Faster.</p>' +
            '<p style="color:#1e293b;font-size:14px;">Your 6-digit login OTP is:</p>' +
            '<div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:14px;text-align:center;font-size:28px;font-weight:800;letter-spacing:8px;color:#0f2a4a;margin:12px 0;">' + otp + '</div>' +
            '<p style="color:#64748b;font-size:12px;">Valid for ' + OTP_TTL_MINUTES + ' minutes. Never share this code with anyone.</p>' +
            '</div>'
        })
      );

      return jsonResponse({ ok: true, message: 'OTP sent to ' + email });
    }

    // 2. VERIFY OTP
    if (action === 'verify_otp') {
      const otp = String(body.otp || '').trim();
      const stored = getCache().get('otp:' + email);
      if (!stored || stored !== otp) {
        return jsonResponse({ ok: false, error: 'Invalid or expired OTP code.' });
      }
      getCache().remove('otp:' + email);
      return jsonResponse({ ok: true, email: email });
    }

    // 3. REAL PROMPT ENGINEERING GUIDE PDF + COUPON EMAIL
    if (action === 'send_prompt_guide') {
      let opts = {
        htmlBody:
          '<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">' +
          '<h2 style="color:#0f2a4a;margin:0 0 8px 0;">OMG <span style="color:#0d9488;">AGENT</span></h2>' +
          '<p style="color:#1e293b;font-size:14px;">Here is your free <strong>LinkedIn Referral Prompt Engineering Guide (PDF)</strong> + coupon code:</p>' +
          '<div style="background:#f0fdfa;border:1px dashed #0d9488;border-radius:10px;padding:14px;text-align:center;margin:14px 0;">' +
          '<div style="font-size:11px;font-weight:700;color:#0f766e;text-transform:uppercase;">Your Lifetime Discount Coupon</div>' +
          '<div style="font-size:24px;font-weight:800;color:#0f2a4a;letter-spacing:3px;margin-top:4px;">' + COUPON_CODE + '</div>' +
          '</div>' +
          '<p style="text-align:center;margin:18px 0;">' +
          '<a href="' + GUIDE_PDF_URL + '" style="display:inline-block;background:#0d9488;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:8px;font-size:14px;">Download Prompt Engineering Guide (PDF)</a>' +
          '</p>' +
          '<p style="color:#64748b;font-size:12px;">Built by a 20-year senior leader & IIT alumnus. Use this guide to land warm referrals at Microsoft, Apple, Google & top MNCs.</p>' +
          '</div>'
      };

      // Attach PDF directly if reachable
      try {
        const pdfRes = UrlFetchApp.fetch(GUIDE_PDF_URL, { muteHttpExceptions: true });
        if (pdfRes.getResponseCode() === 200) {
          opts.attachments = [pdfRes.getBlob().setName('OMG-Prompt-Engineering-Guide.pdf')];
        }
      } catch (attachErr) {
        // Direct download link is already included in email body
      }

      GmailApp.sendEmail(
        email,
        'Your Free OMG Agent Prompt Engineering Guide (PDF) + Coupon ' + COUPON_CODE,
        'Download your free PDF guide here: ' + GUIDE_PDF_URL + '\n\nYour Coupon Code: ' + COUPON_CODE,
        getSenderOptions(opts)
      );

      return jsonResponse({ ok: true, message: 'Prompt Engineering Guide PDF emailed to ' + email });
    }

    return jsonResponse({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}
