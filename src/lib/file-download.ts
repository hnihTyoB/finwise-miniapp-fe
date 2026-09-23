import { downloadFile, openDocument, openOutApp } from "zmp-sdk/apis";

export interface SaveStatementOptions {
  blob: Blob;
  filename: string;
  format: string;
  directUrl?: string | null;
  /** Proxy URL with filename+extension in path and inline=true — used for Zalo openDocument (PDF) */
  viewerUrl?: string | null;
  /** Proxy URL with filename+extension in path and Content-Disposition: attachment — used for Zalo downloadFile (CSV, XLSX, PDF) */
  downloadUrl?: string | null;
  preferShare?: boolean;
}

export interface SaveStatementResult {
  success: boolean;
  method?: "zalo_download" | "direct_url" | "blob_download" | "open_document";
  message?: string;
  aborted?: boolean;
  error?: unknown;
}

export function getStatementMimeType(format: string): string {
  switch (format.toUpperCase()) {
    case "XLSX":
      return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    case "PDF":
      return "application/pdf";
    case "CSV":
      return "text/csv";
    default:
      return "application/octet-stream";
  }
}

export function getStatementFileName(jobId: string, format: string): string {
  const shortId = jobId ? jobId.slice(0, 8) : Date.now().toString(36);
  return `finwise-statement-${shortId}.${format.toLowerCase()}`;
}

export function isMobileDevice(): boolean {
  if (typeof window === "undefined" || !window.navigator) return false;
  const ua = window.navigator.userAgent || "";
  return /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
}

export function isZaloMiniApp(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as any;
  const ua = window.navigator?.userAgent || "";
  const host = window.location?.hostname || "";
  const path = window.location?.pathname || "";
  return (
    Boolean(w.ZaloJavaScriptInterface) ||
    Boolean(w.ZaloMiniAppSDK) ||
    Boolean(w.appEnv?.isMp) ||
    Boolean(w.zmp) ||
    /zalo/i.test(ua) ||
    host.includes("zdn.vn") ||
    host.includes("zalo.me") ||
    path.startsWith("/zapps")
  );
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        const commaIndex = reader.result.indexOf(",");
        const base64 = commaIndex >= 0 ? reader.result.slice(commaIndex + 1) : reader.result;
        resolve(base64);
      } else {
        reject(new Error("Failed to convert blob to base64"));
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Robust cross-platform file download:
 * 1. In Zalo Mini App:
 *    - For PDF: opens native Zalo document viewer (openDocument) with preview and Save to Device.
 *    - For XLSX/CSV/PDF fallback: uses downloadFile({ url: targetUrl }) which saves directly to Downloads folder.
 * 2. Desktop & Mobile Web:
 *    - Uses Blob URL with <a download> to save directly into device Downloads folder.
 *    - Fallback: navigates directly to authenticated directUrl.
 */
export async function downloadStatementFile(
  options: SaveStatementOptions,
): Promise<SaveStatementResult> {
  const { blob, filename, format, directUrl, viewerUrl, downloadUrl } = options;
  const upperFormat = format.toUpperCase();

  // ── 1. In Zalo Mini App ─────────────────────────────────────────────────────
  if (isZaloMiniApp()) {
    // 1a. PDF: try openDocument for native preview + "Lưu vào máy" button.
    //     Zalo openDocument officially only supports PDF documents.
    //     For XLSX, openDocument is not officially supported by Zalo SDK.
    if ((upperFormat === "PDF" || upperFormat === "XLSX") && (viewerUrl || downloadUrl || directUrl)) {
      const docPreviewUrl = viewerUrl || downloadUrl || directUrl;
      try {
        await openDocument({
          url: docPreviewUrl!,
          title: filename,
          download: true,
          share: true,
          edit: false,
        });
        return {
          success: true,
          method: "open_document",
          message:
            upperFormat === "PDF"
              ? 'Đã mở sao kê PDF trong Zalo. Nhấn "Lưu vào máy" để tải về.'
              : 'Đã mở sao kê Excel trong Zalo. Nhấn "Lưu vào máy" để tải về.',
        };
      } catch (zaloDocErr) {
        console.warn("[file-download] Zalo openDocument failed, falling back to downloadFile:", zaloDocErr);
      }
    }

    // 1b. Universal download for ALL formats (CSV, XLSX, PDF fallback):
    //     downloadFile({url}) — Zalo fetches the URL itself and saves to device Downloads folder.
    //     CRITICAL: Must prioritize downloadUrl (attachment disposition, no inline) over viewerUrl.
    //     If inline disposition is sent with text/csv, mobile download managers treat it as inline text rather than saving!
    const targetDownloadUrl = downloadUrl || directUrl || viewerUrl;
    if (targetDownloadUrl) {
      try {
        await downloadFile({ url: targetDownloadUrl });
        return {
          success: true,
          method: "zalo_download",
          message: `Đã tải "${filename}" vào thư mục Tải về trên thiết bị.`,
        };
      } catch (zaloDownloadErr) {
        console.warn("[file-download] Zalo downloadFile({url}) failed:", zaloDownloadErr);
      }
    }

    // 1c. Last resort: open in external browser
    if (directUrl) {
      try {
        await openOutApp({ url: directUrl });
        return {
          success: true,
          method: "direct_url",
          message: `Đang mở trình duyệt để tải tệp ${filename}`,
        };
      } catch (outAppErr) {
        console.warn("[file-download] Zalo openOutApp failed:", outAppErr);
      }
    }
  }

  // ── 2. Desktop & Mobile Web: Standard Blob Download ─────────────────────────
  try {
    const objectUrl = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    // CRITICAL: Keep object URL alive for 60 seconds so browser download manager finishes
    setTimeout(() => {
      try {
        window.URL.revokeObjectURL(objectUrl);
      } catch {
        // Ignore revocation error
      }
    }, 60000);

    return {
      success: true,
      method: "blob_download",
      message: `Đã tải xuống tệp ${filename} vào thư mục tải về`,
    };
  } catch (blobErr) {
    console.error("[file-download] Blob download failed:", blobErr);
  }

  // ── 3. Direct URL Navigation Fallback ────────────────────────────────────────
  if (directUrl) {
    try {
      const link = document.createElement("a");
      link.href = directUrl;
      link.setAttribute("download", filename);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
      return {
        success: true,
        method: "direct_url",
        message: `Đang tải xuống tệp ${filename}`,
      };
    } catch (urlErr) {
      console.warn("[file-download] Direct URL fallback failed:", urlErr);
    }
  }

  return {
    success: false,
    message: "Không thể tải hoặc lưu tệp vào thiết bị",
  };
}

// Backward-compatible alias
export const saveOrShareStatement = downloadStatementFile;
