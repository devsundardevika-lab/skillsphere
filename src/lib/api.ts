import axios from "axios";

const API_URL = "/api";

// Configure default Axios setup
axios.defaults.baseURL = API_URL;
axios.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export { axios };

export function getAuthToken(): string | null {
  return localStorage.getItem("skillsphere_token");
}

export function setAuthToken(token: string) {
  localStorage.setItem("skillsphere_token", token);
}

export function clearAuthToken() {
  localStorage.removeItem("skillsphere_token");
}

export async function apiRequest(endpoint: string, options: RequestInit = {}) {
  const token = getAuthToken();
  
  const headers = new Headers(options.headers || {});
  
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  // Handle auto Content-Type for JSON, but omit for FormData (which multer needs to count boundaries)
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Request failed with status ${response.status}`);
  }

  return response.json();
}

/**
 * Normalizes and secures file URLs (Cloudinary/Local) for external viewing or download.
 * Replaces localhost or relative paths with the live browser origin.
 */
export function getSanitizedFileUrl(url: string | undefined): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (trimmed.startsWith("http://res.cloudinary.com") || trimmed.startsWith("https://res.cloudinary.com")) {
    return trimmed;
  }
  if (trimmed.startsWith("http://localhost:3000")) {
    return trimmed.replace("http://localhost:3000", window.location.origin);
  }
  if (trimmed.startsWith("http://127.0.0.1:3000")) {
    return trimmed.replace("http://127.0.0.1:3000", window.location.origin);
  }
  if (trimmed.startsWith("/")) {
    return `${window.location.origin}${trimmed}`;
  }
  return trimmed;
}

/**
 * Securely opens a sanitized course media URL (video/PDF) directly in a new tab.
 */
export function openFileInNewTab(url: string | undefined) {
  if (!url) return;
  const sanitized = getSanitizedFileUrl(url);
  const link = document.createElement("a");
  link.href = sanitized;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Triggers a direct file download for Cloudinary PDFs using fl_attachment,
 * or forces local download with custom fallback trigger.
 */
export function downloadCloudinaryOrLocalFile(url: string | undefined, filename: string) {
  if (!url) return;
  const sanitized = getSanitizedFileUrl(url);
  
  if (sanitized.includes("cloudinary.com")) {
    // Inject fl_attachment directly into Cloudinary's dynamic path matching block
    const downloadUrl = sanitized.includes("/upload/")
      ? sanitized.replace("/upload/", "/upload/fl_attachment/")
      : sanitized;
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } else {
    const link = document.createElement("a");
    link.href = sanitized;
    const cleanFilename = filename.toLowerCase().endsWith(".pdf") ? filename : `${filename}.pdf`;
    link.setAttribute("download", cleanFilename);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

