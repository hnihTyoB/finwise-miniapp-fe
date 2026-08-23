/**
 * url.ts — Browser-safe URL validation utility
 *
 * Phản ánh chính sách chặn SSRF của backend (url.helper.ts).
 * Không dùng AppError, không phụ thuộc Node.js built-ins.
 * Mọi hàm trả về kết quả dạng discriminated union thay vì throw,
 * để component tự quyết định cách hiển thị lỗi.
 */

/** Kết quả trả về từ validatePublicUrl() */
export type UrlValidationResult =
  | { valid: true; parsed: URL }
  | { valid: false; reason: string; code: 'INVALID_URL' | 'PRIVATE_IP_BLOCKED' };

/**
 * Patterns hostname bị chặn (mirrors url.helper.ts trên backend):
 *  - localhost                 — loopback name
 *  - 127.x.x.x                — IPv4 loopback
 *  - 10.x.x.x                 — RFC-1918 class A
 *  - 172.16–31.x.x            — RFC-1918 class B
 *  - 192.168.x.x              — RFC-1918 class C
 *  - 169.254.x.x              — IPv4 link-local (APIPA / AWS metadata endpoint)
 *  - 0.0.0.0                  — unspecified
 *  - [::1]                    — IPv6 loopback (browser wraps IPv6 in brackets)
 *  - [fd…]                    — IPv6 ULA
 *  - [::ffff:…]               — IPv4-mapped IPv6
 */
const PRIVATE_HOSTNAME_PATTERNS: RegExp[] = [
  // IPv4 patterns
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^169\.254\./,
  /^0\.0\.0\.0$/,
  // IPv6 patterns — browsers preserve brackets in URL.hostname for IPv6 literals
  // e.g. new URL('http://[::1]/').hostname === '[::1]'
  /^\[::1\]$/,          // IPv6 loopback
  /^\[fd[0-9a-f]{2}:/i, // IPv6 ULA fd::/8
  /^\[::ffff:/i,        // IPv4-mapped IPv6 (normalized to hex by URL parser)
];

const ALLOWED_SCHEMES: string[] = ['http:', 'https:'];

/**
 * Kiểm tra xem một địa chỉ IP (IPv4 hoặc IPv6 dạng chuỗi) có thuộc dải private/reserved không.
 */
export function isPrivateIp(ip: string): boolean {
  if (!ip) return false;
  const cleanIp = ip.replace(/^\[|\]$/g, '').trim().toLowerCase();

  // IPv4 Checks
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(cleanIp) || (cleanIp.startsWith('::ffff:') && cleanIp.includes('.'))) {
    const ipv4 = cleanIp.startsWith('::ffff:') ? cleanIp.substring(7) : cleanIp;
    const parts = ipv4.split('.').map((p) => parseInt(p, 10));
    if (parts.length !== 4 || parts.some((p) => isNaN(p) || p < 0 || p > 255)) return true;

    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 198 && (b === 18 || b === 19)) return true;
    if (a >= 224) return true;
    return false;
  }

  // IPv6 Checks
  if (cleanIp.includes(':')) {
    if (cleanIp === '::1' || cleanIp === '::') return true;
    if (cleanIp.startsWith('fc') || cleanIp.startsWith('fd')) return true;
    if (cleanIp.startsWith('fe80:') || cleanIp.startsWith('ff')) return true;
  }

  return false;
}

/**
 * Kiểm tra hostname có thuộc private / local network không.
 */
export function isPrivateHostname(hostname: string): boolean {
  if (PRIVATE_HOSTNAME_PATTERNS.some((pattern) => pattern.test(hostname))) {
    return true;
  }
  return isPrivateIp(hostname);
}

/**
 * Validate URL đầy đủ: parse → kiểm tra scheme → kiểm tra hostname.
 *
 * @returns `{ valid: true, parsed }` nếu URL an toàn để dùng
 * @returns `{ valid: false, reason, code }` nếu không hợp lệ
 *
 * @example
 * const result = validatePublicUrl('https://example.com');
 * if (!result.valid) {
 *   toast.error(result.reason);
 *   return;
 * }
 * // result.parsed là URL đã parse an toàn
 */
export function validatePublicUrl(url: string): UrlValidationResult {
  if (!url || typeof url !== 'string') {
    return { valid: false, reason: 'URL không được để trống', code: 'INVALID_URL' };
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { valid: false, reason: 'URL không đúng định dạng', code: 'INVALID_URL' };
  }

  if (!ALLOWED_SCHEMES.includes(parsed.protocol)) {
    return {
      valid: false,
      reason: `Chỉ cho phép URL dạng http/https (nhận được "${parsed.protocol}")`,
      code: 'INVALID_URL',
    };
  }

  if (isPrivateHostname(parsed.hostname)) {
    return {
      valid: false,
      reason: 'Không được phép trỏ đến địa chỉ nội bộ hoặc private',
      code: 'PRIVATE_IP_BLOCKED',
    };
  }

  return { valid: true, parsed };
}

/**
 * Trích xuất hostname từ URL string.
 * Trả về chuỗi rỗng nếu URL không parse được.
 */
export function extractDomain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}
