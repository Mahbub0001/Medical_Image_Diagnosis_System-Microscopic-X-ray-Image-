import axios from "axios";
import { Capacitor } from "@capacitor/core";

// Cloud fallback (Hugging Face Space)
export const HF_FALLBACK_URL = "https://mahbub0001-medical-image-classifier.hf.space";
export const DEFAULT_URL = (import.meta.env.VITE_API_URL || HF_FALLBACK_URL).replace(/\/+$/, "");

const LOCAL_PROBE_TIMEOUT_MS = 1200;
const BASE_URL_CACHE_TTL_MS = 30000;

let resolvedBaseUrl = null;
let lastResolveTime = 0;
let resolvePromise = null;

export const isNativeApp = () => {
  return Capacitor.isNativePlatform();
};

export const isLocalAddress = (url) => {
  if (!url) return false;
  return (
    url.includes("localhost") ||
    url.includes("127.0.0.1") ||
    url.includes("[::1]") ||
    url.includes("192.168.") ||
    url.includes("10.0.") ||
    url.includes("172.")
  );
};

export const isRunningLocally = () => {
  if (isNativeApp() || typeof window === "undefined") return false;
  const host = window.location.hostname || "";
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host.startsWith("192.168.") ||
    host.startsWith("10.")
  );
};

const getLocalCandidates = () => {
  const candidates = [];
  if (typeof window !== "undefined") {
    const host = window.location.hostname || "127.0.0.1";
    const localHost = host === "localhost" || host === "::1" ? "127.0.0.1" : host;
    // Prefer explicit IPv4 loopback first on Windows to avoid IPv6 localhost timeouts
    candidates.push(`http://${localHost}:8000`);
    candidates.push(`http://${localHost}:10000`);
  }
  candidates.push("http://127.0.0.1:8000", "http://127.0.0.1:10000");
  const saved = localStorage.getItem("biolens_api_url");
  if (saved && saved.trim() && isLocalAddress(saved)) {
    const clean = saved.trim().replace(/\/+$/, "").replace("://localhost:", "://127.0.0.1:");
    candidates.push(clean);
  }
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl && envUrl.trim() && isLocalAddress(envUrl)) {
    candidates.push(envUrl.trim().replace(/\/+$/, ""));
  }
  return [...new Set(candidates)];
};

const probeServerHealth = async (baseUrl) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LOCAL_PROBE_TIMEOUT_MS);
  try {
    const res = await fetch(`${baseUrl}/health`, {
      method: "GET",
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
};

export const resolveActiveApiBaseUrl = async (forceRefresh = false) => {
  const now = Date.now();
  const cachedIsLocal = resolvedBaseUrl && isLocalAddress(resolvedBaseUrl);
  if (
    !forceRefresh &&
    resolvedBaseUrl &&
    (cachedIsLocal || !isRunningLocally()) &&
    now - lastResolveTime < BASE_URL_CACHE_TTL_MS
  ) {
    return resolvedBaseUrl;
  }
  if (resolvePromise && !forceRefresh) {
    return resolvePromise;
  }

  resolvePromise = (async () => {
    const saved = localStorage.getItem("biolens_api_url")?.trim().replace(/\/+$/, "");

    // If running locally, ALWAYS check local backend first (even if HF was previously cached)
    if (isRunningLocally()) {
      const localCandidates = getLocalCandidates();
      for (const candidate of localCandidates) {
        const alive = await probeServerHealth(candidate);
        if (alive) {
          resolvedBaseUrl = candidate;
          lastResolveTime = Date.now();
          console.log("[BioLens] Using local backend:", candidate);
          return candidate;
        }
      }
      // Fallback to explicitly saved remote URL (if non-local) or HF Space
      const fallback = saved && !isLocalAddress(saved) ? saved : DEFAULT_URL;
      resolvedBaseUrl = fallback;
      lastResolveTime = Date.now();
      console.log("[BioLens] Local backend unavailable, falling back to HF:", fallback);
      return fallback;
    }

    // Non-local (deployed web / native Android): use saved URL if present, else default HF
    if (saved) {
      resolvedBaseUrl = saved;
      lastResolveTime = Date.now();
      return saved;
    }
    resolvedBaseUrl = DEFAULT_URL;
    lastResolveTime = Date.now();
    return DEFAULT_URL;
  })();

  try {
    return await resolvePromise;
  } finally {
    resolvePromise = null;
  }
};

export const getApiBaseUrl = () => {
  if (resolvedBaseUrl) {
    return resolvedBaseUrl;
  }
  const saved = localStorage.getItem("biolens_api_url")?.trim().replace(/\/+$/, "");
  if (saved) {
    return saved;
  }
  return DEFAULT_URL;
};

export const setApiBaseUrl = (url) => {
  if (!url || !url.trim()) {
    localStorage.removeItem("biolens_api_url");
    resolvedBaseUrl = null;
    lastResolveTime = 0;
  } else {
    const clean = url.trim().replace(/\/+$/, "");
    localStorage.setItem("biolens_api_url", clean);
    resolvedBaseUrl = clean;
    lastResolveTime = Date.now();
  }
};

export const api = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 120000, // 2 minutes for heavy ML inference
});

// Dynamically resolve local-first (with HF fallback) before each request
api.interceptors.request.use(async (config) => {
  const baseURL = config._useFallbackUrl ? HF_FALLBACK_URL : await resolveActiveApiBaseUrl();
  config.baseURL = baseURL;
  config.headers["ngrok-skip-browser-warning"] = "true";

  // When uploading FormData, let browser/WebView automatically set Content-Type with correct boundary
  if (config.data instanceof FormData) {
    if (config.headers && typeof config.headers.delete === "function") {
      config.headers.delete("Content-Type");
      config.headers.delete("content-type");
    }
    delete config.headers["Content-Type"];
    delete config.headers["content-type"];
  }
  return config;
});

// If a local backend request fails due to connection drop/downtime, retry once against HF fallback
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config;
    const isNetworkOrGatewayError =
      !error?.response || [502, 503, 504].includes(error.response.status);

    if (
      config &&
      !config._hfFallbackRetried &&
      isNetworkOrGatewayError &&
      config.baseURL &&
      config.baseURL !== HF_FALLBACK_URL &&
      isLocalAddress(config.baseURL)
    ) {
      console.warn(
        `[BioLens] Local backend (${config.baseURL}) failed, retrying on HF fallback: ${HF_FALLBACK_URL}`
      );
      config._hfFallbackRetried = true;
      config._useFallbackUrl = true;
      config.baseURL = HF_FALLBACK_URL;
      resolvedBaseUrl = HF_FALLBACK_URL;
      lastResolveTime = Date.now();
      return api.request(config);
    }

    return Promise.reject(error);
  }
);

// Helper to resolve static assets (heatmaps, reports, uploads) against current API server
export const resolveServerUrl = (path) => {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  const base = getApiBaseUrl();
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${cleanPath}`;
};
