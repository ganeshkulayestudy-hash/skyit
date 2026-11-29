import "server-only";
import QRCode from "qrcode";
import { get, run } from "./db";
import { decryptSecret, encryptSecret, newTotpSecret } from "./crypto";

/** Returns (creating once) the authenticator secret + QR code for the user who is mid-login. Never exposed as an action. */
export async function ensureTotpSetup(userId: number, username: string) {
  const u = get<{ totp_secret: string | null }>("SELECT totp_secret FROM users WHERE id = ?", userId)!;
  let secret: string;
  if (u.totp_secret) secret = decryptSecret(u.totp_secret);
  else {
    secret = newTotpSecret();
    run("UPDATE users SET totp_secret = ? WHERE id = ?", encryptSecret(secret), userId);
  }
  const uri = `otpauth://totp/One%20Core%20Design:${encodeURIComponent(username)}?secret=${secret}&issuer=One%20Core%20Design`;
  const qr = await QRCode.toDataURL(uri, { errorCorrectionLevel: "M", margin: 1, width: 220 });
  return { secret, qr };
}
