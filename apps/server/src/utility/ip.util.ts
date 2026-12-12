export class IpUtil {
  /** The address the request body names, trimmed, lowercased and in Unicode NFC, or `''`. */
  static accountEmailTracker(req: { body?: { email?: unknown } }): string {
    const email = req.body?.email;
    return typeof email === 'string' ? email.trim().normalize('NFC').toLowerCase() : '';
  }
}
