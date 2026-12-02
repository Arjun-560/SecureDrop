import "./style.css";
import { createClient } from "@supabase/supabase-js";
import { jsPDF } from "jspdf";
import { encryptText, decryptText, encryptFile, decryptFileBlob } from "./crypto.js";
import { getFolders, createFolder, setFileMeta, getFileMeta } from "./vaultExtras.js";

const SUPABASE_URL = "https://tkvixajirujlpiwnnfqi.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_BVFEyd3U-gvGX0WUnWsZGg_KRtNJHbS";
const hasSupabaseConfig = true;

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const VAULT_QUOTA_BYTES = 100 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 12000;
const ALLOWED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".txt", ".docx", ".sdenc"];
const ALLOWED_MIMES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "text/plain",
  "application/octet-stream",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
]);

const EXPIRY_SECONDS_MAP = {
  "50s": 50,
  "50sec": 50,
  "1m": 60,
  "1min": 60,
  "2m": 120,
  "5m": 300,
  "15m": 900,
  "1h": 3600,
  "24h": 86400
};

function getExpiryInfo(rawExpiry) {
  const key = String(rawExpiry || "1m").trim().toLowerCase();
  const seconds = EXPIRY_SECONDS_MAP[key] ?? 60;
  const expiresAt = new Date(Date.now() + seconds * 1000).toISOString();
  const label = key === "50sec" ? "50s" : key === "1min" ? "1m" : key;
  return { key, label, seconds, expiresAt };
}

// Auth Elements
const authView = document.getElementById("authView");
const appView = document.getElementById("appView");
const appHeader = document.getElementById("appHeader");
const userEmailBadge = document.getElementById("userEmailBadge");
const profileNameValue = document.getElementById("profileNameValue");
const profilePhoneValue = document.getElementById("profilePhoneValue");
const editPhoneBtn = document.getElementById("editPhoneBtn");
const phoneEditRow = document.getElementById("phoneEditRow");
const profilePhoneInput = document.getElementById("profilePhoneInput");
const savePhoneBtn = document.getElementById("savePhoneBtn");
const logoutBtn = document.getElementById("logoutBtn");
const profileBtn = document.getElementById("profileBtn");
const profileMenu = document.getElementById("profileMenu");

const tabLogin = document.getElementById("tabLogin");
const tabSignup = document.getElementById("tabSignup");
const authTitle = document.getElementById("authTitle");
const authSubtitle = document.getElementById("authSubtitle");
const nameField = document.getElementById("nameField");
const loginExtras = document.getElementById("loginExtras");
const authName = document.getElementById("authName");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");
const togglePwdBtn = document.getElementById("togglePwdBtn");
const forgotPwdBtn = document.getElementById("forgotPwdBtn");
const authForm = document.getElementById("authForm");
const authSubmitBtn = document.getElementById("authSubmitBtn");
const authAlert = document.getElementById("authAlert");
const googleAuthBtn = document.getElementById("googleAuthBtn");
const githubAuthBtn = document.getElementById("githubAuthBtn");
const switchText = document.getElementById("switchText");
const switchModeBtn = document.getElementById("switchModeBtn");

// Navigation & Panels
const navFilesBtn = document.getElementById("navFilesBtn");
const navUploadBtn = document.getElementById("navUploadBtn");
const navReceiveBtn = document.getElementById("navReceiveBtn");
const navHistoryBtn = document.getElementById("navHistoryBtn");
const panelFiles = document.getElementById("panel-files");
const panelUpload = document.getElementById("panel-upload");
const panelReceive = document.getElementById("panel-receive");
const panelHistory = document.getElementById("panel-history");

// My Files & History Elements
const vaultCountBadge = document.getElementById("vaultCountBadge");
const vaultSizeBadge = document.getElementById("vaultSizeBadge");
const quotaBarFill = document.getElementById("quotaBarFill");
const vaultSearchInput = document.getElementById("vaultSearchInput");
const vaultFolderFilter = document.getElementById("vaultFolderFilter");
const vaultCategoryFilter = document.getElementById("vaultCategoryFilter");
const vaultTargetFolder = document.getElementById("vaultTargetFolder");
const vaultFileInput = document.getElementById("vaultFileInput");
const vaultAlert = document.getElementById("vaultAlert");
const vaultFilesList = document.getElementById("vaultFilesList");
const vaultSharePinCard = document.getElementById("vaultSharePinCard");
const vaultSharePinValue = document.getElementById("vaultSharePinValue");
const vaultSharePinMeta = document.getElementById("vaultSharePinMeta");
const vaultShareQr = document.getElementById("vaultShareQr");
const copyVaultPinBtn = document.getElementById("copyVaultPinBtn");
const refreshHistoryBtn = document.getElementById("refreshHistoryBtn");
const historyList = document.getElementById("historyList");

// Upload & Receive Elements
const modeFileBtn = document.getElementById("modeFileBtn");
const modeNoteBtn = document.getElementById("modeNoteBtn");
const fileDropPanel = document.getElementById("fileDropPanel");
const secretNotePanel = document.getElementById("secretNotePanel");
const secretNoteInput = document.getElementById("secretNoteInput");
const burnAfterReadCheck = document.getElementById("burnAfterReadCheck");

const fileInput = document.getElementById("fileInput");
const dropZone = document.getElementById("dropZone");
const dropMainText = document.getElementById("dropMainText");
const dropSubText = document.getElementById("dropSubText");
const alsoSaveToVaultCheck = document.getElementById("alsoSaveToVaultCheck");
const expirySelect = document.getElementById("expirySelect");
const uploadBtn = document.getElementById("uploadBtn");
const uploadAlert = document.getElementById("uploadAlert");
const pinCard = document.getElementById("pinCard");
const pinValue = document.getElementById("pinValue");
const pinMeta = document.getElementById("pinMeta");
const uploadShareQr = document.getElementById("uploadShareQr");
const copyBtn = document.getElementById("copyBtn");

const receivePinInput = document.getElementById("receivePinInput");
const receiveBtn = document.getElementById("receiveBtn");
const receiveAlert = document.getElementById("receiveAlert");
const downloadCard = document.getElementById("downloadCard");
const downloadFileName = document.getElementById("downloadFileName");
const downloadFileMeta = document.getElementById("downloadFileMeta");
const vaultSecretNoteBox = document.getElementById("vaultSecretNoteBox");
const downloadLink = document.getElementById("downloadLink");

// Public PIN-Only Receive Elements
const publicPinInput = document.getElementById("publicPinInput");
const publicReceiveBtn = document.getElementById("publicReceiveBtn");
const publicReceiveAlert = document.getElementById("publicReceiveAlert");
const publicDownloadCard = document.getElementById("publicDownloadCard");
const publicDownloadFileName = document.getElementById("publicDownloadFileName");
const publicDownloadFileMeta = document.getElementById("publicDownloadFileMeta");
const publicSecretNoteBox = document.getElementById("publicSecretNoteBox");
const publicDownloadLink = document.getElementById("publicDownloadLink");

// Scanner & Preview Modals
const openScannerBtn = document.getElementById("openScannerBtn");
const scannerModal = document.getElementById("scannerModal");
const closeScannerBtn = document.getElementById("closeScannerBtn");
const cameraInput = document.getElementById("cameraInput");
const captureBtnLabel = document.getElementById("captureBtnLabel");
const scanFilterSelect = document.getElementById("scanFilterSelect");
const scannedPagesGrid = document.getElementById("scannedPagesGrid");
const pdfNameInput = document.getElementById("pdfNameInput");
const buildPdfBtn = document.getElementById("buildPdfBtn");

const previewModal = document.getElementById("previewModal");
const closePreviewBtn = document.getElementById("closePreviewBtn");
const previewTitle = document.getElementById("previewTitle");
const previewBody = document.getElementById("previewBody");

let authMode = "login";
let uploadMode = "file";
let currentUser = null;
let cachedVaultFiles = [];
let scannedDataUrls = [];
let searchDebounceTimer = null;

function ensureSupabaseReady(alertTarget = authAlert) {
  if (!hasSupabaseConfig || !SUPABASE_URL || !SUPABASE_ANON_KEY) {
    setAlert(
      alertTarget,
      "Supabase URL or Key is missing in this build.",
      "error"
    );
    return false;
  }
  return true;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err?.name === "AbortError") {
      throw new Error("Request timed out. Check your connection and try again.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function getUserKey() {
  return currentUser?.id || "anon";
}

function getEffectiveFolder(record) {
  const meta = getFileMeta(getUserKey(), record.id);
  return meta.folder || record.folder_name || "General";
}

function getEffectiveFileName(record) {
  const meta = getFileMeta(getUserKey(), record.id);
  return (meta.customName && meta.customName.trim()) || record.file_name;
}

function syncFolderDropdowns() {
  const folders = getFolders(getUserKey());
  const dbFolders = Array.from(
    new Set(cachedVaultFiles.map((f) => f.folder_name).filter(Boolean))
  );
  const allFolders = Array.from(new Set([...folders, ...dbFolders]));

  if (vaultFolderFilter) {
    const prevFilter = vaultFolderFilter.value || "all";
    vaultFolderFilter.innerHTML =
      `<option value="all">All Folders</option>` +
      allFolders.map((fn) => `<option value="${escapeHtml(fn)}">${escapeHtml(fn)}</option>`).join("");
    vaultFolderFilter.value = allFolders.includes(prevFilter) ? prevFilter : "all";
  }

  if (vaultTargetFolder) {
    const prevTarget = vaultTargetFolder.value || "General";
    vaultTargetFolder.innerHTML = allFolders
      .map((fn) => `<option value="${escapeHtml(fn)}">${escapeHtml(fn)}</option>`)
      .join("");
    vaultTargetFolder.value = allFolders.includes(prevTarget) ? prevTarget : "General";
  }
}

function drawQrOnCanvas(canvas, text) {
  if (!canvas || !text) return;
  const ctx = canvas.getContext("2d");
  const size = canvas.width;
  const cells = 21;
  const cellSize = Math.floor(size / cells);
  const offset = Math.floor((size - cells * cellSize) / 2);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);

  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r, c) =>
    (r < 7 && c < 7) || (r < 7 && c >= cells - 7) || (r >= cells - 7 && c < 7);

  ctx.fillStyle = "#0f172a";
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      let dark = false;
      if (isFinder(r, c)) {
        const lr = r >= cells - 7 ? r - (cells - 7) : r;
        const lc = c >= cells - 7 ? c - (cells - 7) : c;
        dark = lr === 0 || lr === 6 || lc === 0 || lc === 6 || (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4);
      } else {
        const bitSeed = (hash ^ ((r + 1) * 73856093) ^ ((c + 1) * 19349663)) >>> 0;
        dark = bitSeed % 2 === 0;
      }
      if (dark) {
        ctx.fillRect(offset + c * cellSize, offset + r * cellSize, cellSize, cellSize);
      }
    }
  }
}

function setAlert(el, message, variant = "info") {
  if (!el) return;
  el.textContent = message;
  el.classList.remove("hidden", "error", "success");
  if (variant === "error") el.classList.add("error");
  if (variant === "success") el.classList.add("success");
}

function hideAlert(el) {
  if (!el) return;
  el.classList.add("hidden");
  el.textContent = "";
}

function formatBytes(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function detectFileGroup(fileName, mimeType) {
  const lower = (fileName || "").toLowerCase();
  if (lower.endsWith(".sdenc")) return "enc";
  if (lower.endsWith(".pdf") || mimeType === "application/pdf") return "pdf";
  if (/\.(jpg|jpeg|png)$/.test(lower) || (mimeType && mimeType.startsWith("image/"))) return "image";
  return "doc";
}

function validateSelectedFile(file) {
  if (!file) return "Please select a file first.";
  const lowerName = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasAllowedMime = !file.type || ALLOWED_MIMES.has(file.type);
  if (!hasAllowedExt || !hasAllowedMime) {
    return "Unsupported file type. Allowed: PDF, JPG, PNG, TXT, DOCX.";
  }
  if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
    return "File size must be between 1 byte and 5 MB.";
  }
  return null;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getSavedPhone(session) {
  const user = session?.user;
  const meta = user?.user_metadata || {};
  const localKey = user?.id ? `sd_phone_${user.id}` : "";
  const localPhone = localKey ? localStorage.getItem(localKey) : "";
  return (
    user?.phone ||
    meta.phone ||
    meta.phone_number ||
    localPhone ||
    "Not added"
  );
}

const urlPinParam = new URLSearchParams(window.location.search).get("pin");
if (urlPinParam && /^\d{6}$/.test(urlPinParam.trim())) {
  const cleanPin = urlPinParam.trim();
  if (publicPinInput) publicPinInput.value = cleanPin;
  if (receivePinInput) receivePinInput.value = cleanPin;
}

// Auth UI & Session
function setAuthMode(mode) {
  authMode = mode;
  hideAlert(authAlert);

  if (mode === "signup") {
    tabSignup.classList.add("active");
    tabLogin.classList.remove("active");
    authTitle.textContent = "Create Account";
    authSubtitle.textContent = "Start saving files, notes & sharing via PIN.";
    nameField.classList.remove("hidden");
    loginExtras.classList.add("hidden");
    authSubmitBtn.textContent = "Create Account";
    switchText.textContent = "Already have an account?";
    switchModeBtn.textContent = "Login";
    authPassword.setAttribute("autocomplete", "new-password");
  } else {
    tabLogin.classList.add("active");
    tabSignup.classList.remove("active");
    authTitle.textContent = "Welcome Back";
    authSubtitle.textContent = "Login to access your files, notes & transfers.";
    nameField.classList.add("hidden");
    loginExtras.classList.remove("hidden");
    authSubmitBtn.textContent = "Login";
    switchText.textContent = "Don't have an account?";
    switchModeBtn.textContent = "Create Account";
    authPassword.setAttribute("autocomplete", "current-password");
  }
}

tabLogin.addEventListener("click", () => setAuthMode("login"));
tabSignup.addEventListener("click", () => setAuthMode("signup"));
switchModeBtn.addEventListener("click", () => setAuthMode(authMode === "login" ? "signup" : "login"));

togglePwdBtn.addEventListener("click", () => {
  authPassword.type = authPassword.type === "password" ? "text" : "password";
});

forgotPwdBtn.addEventListener("click", async () => {
  if (!ensureSupabaseReady(authAlert)) return;
  const email = authEmail.value.trim();
  if (!email) {
    setAlert(authAlert, "Enter your email address first, then click Forgot Password.", "error");
    return;
  }
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin
  });
  if (error) setAlert(authAlert, error.message, "error");
  else setAlert(authAlert, "Password reset link sent to your email.", "success");
});

async function handleOAuth(provider) {
  if (!ensureSupabaseReady(authAlert)) return;
  hideAlert(authAlert);
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: window.location.origin,
      queryParams: provider === "google" ? { prompt: "select_account" } : undefined
    }
  });
  if (error) setAlert(authAlert, error.message, "error");
}

googleAuthBtn.addEventListener("click", () => handleOAuth("google"));
githubAuthBtn.addEventListener("click", () => handleOAuth("github"));

function switchVaultTab(tab) {
  navFilesBtn.classList.toggle("active", tab === "files");
  navUploadBtn.classList.toggle("active", tab === "upload");
  navReceiveBtn.classList.toggle("active", tab === "receive");
  navHistoryBtn.classList.toggle("active", tab === "history");

  panelFiles.classList.toggle("hidden", tab !== "files");
  panelUpload.classList.toggle("hidden", tab !== "upload");
  panelReceive.classList.toggle("hidden", tab !== "receive");
  panelHistory.classList.toggle("hidden", tab !== "history");

  if (tab === "files" && currentUser) {
    loadVaultFiles();
  } else if (tab === "history" && currentUser) {
    loadTransferHistory();
  } else if (tab === "receive") {
    receivePinInput.focus();
  }
}

navFilesBtn.addEventListener("click", () => switchVaultTab("files"));
navUploadBtn.addEventListener("click", () => switchVaultTab("upload"));
navReceiveBtn.addEventListener("click", () => switchVaultTab("receive"));
navHistoryBtn.addEventListener("click", () => switchVaultTab("history"));

profileBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  profileMenu.classList.toggle("hidden");
});

document.addEventListener("click", (e) => {
  if (!profileMenu.contains(e.target) && e.target !== profileBtn) {
    profileMenu.classList.add("hidden");
  }
});

editPhoneBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  if (!phoneEditRow) return;
  phoneEditRow.classList.toggle("hidden");
  if (!phoneEditRow.classList.contains("hidden")) {
    const cur = profilePhoneValue?.textContent?.trim();
    if (profilePhoneInput) {
      profilePhoneInput.value = cur && cur !== "Not added" ? cur : "";
      profilePhoneInput.focus();
    }
  }
});

savePhoneBtn?.addEventListener("click", async (e) => {
  e.stopPropagation();
  if (!currentUser || !profilePhoneInput) return;
  const cleaned = profilePhoneInput.value.trim();
  savePhoneBtn.disabled = true;
  savePhoneBtn.textContent = "Saving...";
  try {
    const nextDisplay = cleaned || "Not added";
    const localKey = `sd_phone_${currentUser.id}`;
    if (cleaned) localStorage.setItem(localKey, cleaned);
    else localStorage.removeItem(localKey);

    if (hasSupabaseConfig) {
      const { data, error } = await supabase.auth.updateUser({
        data: { phone_number: cleaned || null, phone: cleaned || null }
      });
      if (error) {
        console.warn("Metadata phone save warning:", error.message);
      } else if (data?.user) {
        currentUser = data.user;
      }
    }

    if (profilePhoneValue) profilePhoneValue.textContent = nextDisplay;
    phoneEditRow?.classList.add("hidden");
  } finally {
    savePhoneBtn.disabled = false;
    savePhoneBtn.textContent = "Save";
  }
});

function renderSession(session) {
  if (session?.user) {
    currentUser = session.user;
    document.body.classList.add("vault-mode");
    authView.classList.add("hidden");
    appView.classList.remove("hidden");
    appHeader.classList.remove("hidden");

    const meta = session.user.user_metadata || {};
    const displayName =
      meta.full_name ||
      meta.name ||
      meta.user_name ||
      (session.user.email ? session.user.email.split("@")[0] : "User");
    const phoneNo = getSavedPhone(session);

    if (userEmailBadge) userEmailBadge.textContent = "Profile";
    if (profileNameValue) profileNameValue.textContent = displayName;
    if (profilePhoneValue) profilePhoneValue.textContent = phoneNo;
    if (profilePhoneInput) {
      profilePhoneInput.value = phoneNo !== "Not added" ? phoneNo : "";
    }

    syncFolderDropdowns();

    if (window.location.hash && window.location.hash.includes("access_token")) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }

    switchVaultTab("files");
    loadTransferHistory();
  } else {
    currentUser = null;
    cachedVaultFiles = [];
    document.body.classList.remove("vault-mode");
    authView.classList.remove("hidden");
    appView.classList.add("hidden");
    appHeader.classList.add("hidden");
    profileMenu.classList.add("hidden");
    phoneEditRow?.classList.add("hidden");
    if (userEmailBadge) userEmailBadge.textContent = "Profile";
    if (profileNameValue) profileNameValue.textContent = "User";
    if (profilePhoneValue) profilePhoneValue.textContent = "Not added";
    syncFolderDropdowns();
  }
}

supabase.auth.getSession().then(({ data }) => renderSession(data.session)).catch(() => {});
supabase.auth.onAuthStateChange((_event, session) => renderSession(session));

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideAlert(authAlert);

  if (!ensureSupabaseReady(authAlert)) return;

  const email = authEmail.value.trim();
  const password = authPassword.value;
  const fullName = authName.value.trim();

  if (!email || password.length < 6) {
    setAlert(authAlert, "Please enter a valid email and at least 6-character password.", "error");
    return;
  }

  authSubmitBtn.disabled = true;
  setAlert(authAlert, authMode === "signup" ? "Creating your account..." : "Signing in...");

  try {
    if (authMode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } }
      });
      if (error) throw error;
      if (!data.session) {
        setAlert(authAlert, "Account created! Please verify your email and sign in.", "success");
        setAuthMode("login");
      } else {
        hideAlert(authAlert);
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      hideAlert(authAlert);
    }
    authPassword.value = "";
  } catch (err) {
    setAlert(authAlert, err.message || "Authentication failed.", "error");
  } finally {
    authSubmitBtn.disabled = false;
  }
});

async function performLogout() {
  try {
    await supabase.auth.signOut({ scope: "local" });
  } catch (err) {
    console.warn("SignOut warning:", err);
  }

  try {
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith("sb-") && key.endsWith("-auth-token")) localStorage.removeItem(key);
    });
    Object.keys(sessionStorage).forEach((key) => {
      if (key.startsWith("sb-") && key.endsWith("-auth-token")) sessionStorage.removeItem(key);
    });
  } catch (_) {}

  renderSession(null);
}

logoutBtn?.addEventListener("click", async (e) => {
  e.preventDefault();
  e.stopPropagation();
  logoutBtn.disabled = true;
  logoutBtn.textContent = "Logging out...";
  try {
    await performLogout();
  } finally {
    logoutBtn.disabled = false;
    logoutBtn.textContent = "Logout";
  }
});

// ================= MY FILES (VAULT) & HISTORY =================
async function saveFileToAccountVault(file, folderName = "General", displayName = null) {
  if (!currentUser || !hasSupabaseConfig) return null;
  const totalBytes = cachedVaultFiles.reduce((acc, f) => acc + Number(f.size_bytes || 0), 0);
  if (totalBytes + file.size > VAULT_QUOTA_BYTES) {
    throw new Error("100 MB personal vault quota exceeded. Delete older files first.");
  }

  const finalFileName = (displayName || file.name).trim() || file.name;
  const safeName = finalFileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${currentUser.id}/${crypto.randomUUID()}-${safeName}`;
  const contentType = file.type || "application/octet-stream";

  const { error: upErr } = await supabase.storage
    .from("vault-files")
    .upload(storagePath, file, { contentType, upsert: false });

  if (upErr) throw new Error(upErr.message);

  const { data: inserted, error: dbErr } = await supabase
    .from("user_files")
    .insert({
      user_id: currentUser.id,
      file_name: finalFileName,
      folder_name: folderName,
      category: detectFileGroup(finalFileName, contentType).toUpperCase(),
      storage_path: storagePath,
      size_bytes: file.size,
      mime_type: contentType
    })
    .select()
    .single();

  if (dbErr) {
    await supabase.storage.from("vault-files").remove([storagePath]);
    throw new Error(dbErr.message);
  }

  if (inserted?.id) {
    setFileMeta(currentUser.id, inserted.id, { folder: folderName, customName: finalFileName });
  }
}

async function logTransferHistory({
  fileName,
  expiryLabel,
  expiresAt,
  status = "active",
  isSecretNote = false,
  secretNoteText = null,
  burnAfterReading = false
}) {
  if (!currentUser || !hasSupabaseConfig) return;
  await supabase.from("transfer_history").insert({
    user_id: currentUser.id,
    file_name: fileName,
    expiry_label: expiryLabel,
    expires_at: expiresAt,
    status,
    is_secret_note: isSecretNote,
    secret_note_text: secretNoteText,
    burn_after_reading: burnAfterReading,
    revoked: false
  });
}

function renderVaultFiles() {
  const query = (vaultSearchInput?.value || "").trim().toLowerCase();
  const folder = vaultFolderFilter?.value || "all";
  const group = vaultCategoryFilter?.value || "all";

  const totalBytes = cachedVaultFiles.reduce((acc, f) => acc + Number(f.size_bytes || 0), 0);
  const pct = Math.min(100, Math.round((totalBytes / VAULT_QUOTA_BYTES) * 100));
  vaultCountBadge.textContent = `${cachedVaultFiles.length} ${cachedVaultFiles.length === 1 ? "File" : "Files"}`;
  vaultSizeBadge.textContent = `${formatBytes(totalBytes)} / 100 MB`;
  if (quotaBarFill) quotaBarFill.style.width = `${pct}%`;

  const filtered = cachedVaultFiles.filter((f) => {
    const shownName = getEffectiveFileName(f);
    const shownFolder = getEffectiveFolder(f);
    const matchesName = !query || shownName.toLowerCase().includes(query);
    const matchesFolder = folder === "all" || shownFolder === folder;
    const fGroup = detectFileGroup(shownName, f.mime_type);
    const matchesGroup =
      group === "all" || (group === "starred" ? Boolean(f.is_starred) : fGroup === group);
    return matchesName && matchesFolder && matchesGroup;
  });

  if (!filtered.length) {
    vaultFilesList.innerHTML =
      '<p class="empty-vault-msg">No matching files in your vault. Click <strong>+ Save File</strong> to upload documents.</p>';
    return;
  }

  vaultFilesList.innerHTML = filtered
    .map((f) => {
      const shownName = getEffectiveFileName(f);
      const shownFolder = getEffectiveFolder(f);
      const fGroup = detectFileGroup(shownName, f.mime_type).toUpperCase();
      const dateStr = f.created_at ? new Date(f.created_at).toLocaleDateString() : "";
      const starIcon = f.is_starred ? "★" : "☆";
      return `
        <div class="file-item-card" data-file-id="${f.id}">
          <div>
            <div class="file-item-top">
              <div class="file-item-name">${escapeHtml(shownName)}</div>
              <div class="file-badges">
                <button type="button" class="star-btn" data-action="star" data-id="${f.id}" title="Toggle Star">${starIcon}</button>
                <span class="file-type-chip">${fGroup}</span>
              </div>
            </div>
            <div class="file-item-meta">${escapeHtml(shownFolder)} • ${formatBytes(f.size_bytes)}${dateStr ? ` • ${dateStr}` : ""}</div>
          </div>
          <div class="file-actions-row">
            <button type="button" class="btn-soft-action" data-action="preview" data-id="${f.id}">Preview</button>
            <button type="button" class="btn-soft-action" data-action="rename" data-id="${f.id}">Rename</button>
            <button type="button" class="btn-soft-action" data-action="folder" data-id="${f.id}">Move Folder</button>
            <button type="button" class="btn-soft-action" data-action="download" data-id="${f.id}">Download</button>
            <button type="button" class="btn-soft-action pin" data-action="share" data-id="${f.id}">Share PIN</button>
            <button type="button" class="btn-soft-action danger" data-action="delete" data-id="${f.id}">Delete</button>
          </div>
        </div>
      `;
    })
    .join("");
}

async function loadVaultFiles() {
  if (!currentUser || !hasSupabaseConfig) return;
  const { data, error } = await supabase
    .from("user_files")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    setAlert(vaultAlert, error.message, "error");
    return;
  }
  cachedVaultFiles = data || [];
  syncFolderDropdowns();
  renderVaultFiles();
}

async function loadTransferHistory() {
  if (!currentUser || !hasSupabaseConfig) return;
  const { data, error } = await supabase
    .from("transfer_history")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(25);

  if (error || !data?.length) {
    historyList.innerHTML = '<p class="empty-vault-msg">No transfer history yet.</p>';
    return;
  }

  const now = Date.now();
  historyList.innerHTML = data
    .map((item) => {
      const isExpired = !item.revoked && item.status === "active" && new Date(item.expires_at).getTime() <= now;
      const displayStatus = item.revoked ? "revoked" : isExpired ? "expired" : item.status;
      const typeTag = item.is_secret_note ? "Secret Note" : "File";
      const burnTag = item.burn_after_reading ? " • 1-Time Read" : "";
      const created = item.created_at ? new Date(item.created_at).toLocaleString() : "";
      const canRevoke = displayStatus === "active";

      return `
        <div class="history-row">
          <div>
            <div class="history-file">${escapeHtml(item.file_name)} <span class="file-type-chip">${typeTag}</span></div>
            <div class="history-meta">Expiry: ${escapeHtml(item.expiry_label)}${burnTag} • ${created}</div>
          </div>
          <div class="history-right">
            <span class="history-status ${displayStatus}">${displayStatus}</span>
            ${
              canRevoke
                ? `<button type="button" class="btn-soft-action danger" data-revoke-id="${item.id}">Revoke</button>`
                : ""
            }
          </div>
        </div>
      `;
    })
    .join("");
}

historyList?.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-revoke-id]");
  if (!btn || !hasSupabaseConfig) return;
  const id = btn.dataset.revokeId;
  btn.disabled = true;
  try {
    await supabase.from("transfer_history").update({ revoked: true, status: "revoked" }).eq("id", id);
    await loadTransferHistory();
  } finally {
    btn.disabled = false;
  }
});

vaultSearchInput?.addEventListener("input", () => {
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(renderVaultFiles, 150);
});
vaultFolderFilter?.addEventListener("change", renderVaultFiles);
vaultCategoryFilter?.addEventListener("change", renderVaultFiles);
refreshHistoryBtn?.addEventListener("click", loadTransferHistory);

vaultFileInput?.addEventListener("change", async () => {
  const file = vaultFileInput.files?.[0];
  if (!file) return;
  hideAlert(vaultAlert);

  if (!ensureSupabaseReady(vaultAlert)) {
    vaultFileInput.value = "";
    return;
  }

  const err = validateSelectedFile(file);
  if (err) {
    setAlert(vaultAlert, err, "error");
    vaultFileInput.value = "";
    return;
  }

  const chosenFolder = vaultTargetFolder?.value || "General";
  setAlert(vaultAlert, `Saving "${file.name}" into ${chosenFolder}...`);
  try {
    await saveFileToAccountVault(file, chosenFolder);
    setAlert(vaultAlert, `"${file.name}" saved safely to ${chosenFolder}.`, "success");
    await loadVaultFiles();
  } catch (e) {
    setAlert(vaultAlert, e.message || "Could not save file.", "error");
  } finally {
    vaultFileInput.value = "";
  }
});

async function uploadBlobAndGetPin(fileOrBlob, fileName, expiry) {
  if (!hasSupabaseConfig) {
    throw new Error("Supabase configuration missing.");
  }
  const expiryInfo = getExpiryInfo(expiry);
  const formData = new FormData();
  const fileObj =
    fileOrBlob instanceof File
      ? fileOrBlob
      : new File([fileOrBlob], fileName, { type: fileOrBlob.type || "application/octet-stream" });

  formData.append("file", fileObj);
  formData.append("expiry", expiryInfo.key);
  formData.append("expirySeconds", String(expiryInfo.seconds));
  formData.append("expiresAt", expiryInfo.expiresAt);

  const response = await fetchWithTimeout(`${SUPABASE_URL}/functions/v1/upload-file`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      apikey: SUPABASE_ANON_KEY
    },
    body: formData
  });

  const data = await response.json();
  if (!response.ok || !data?.pin) throw new Error(data?.error || "PIN generation failed.");
  return {
    ...data,
    expires_at: data.expires_at || expiryInfo.expiresAt,
    expiry_label: expiryInfo.label
  };
}

vaultFilesList?.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const action = btn.dataset.action;
  const id = btn.dataset.id;
  const record = cachedVaultFiles.find((item) => item.id === id);
  if (!record) return;

  const shownName = getEffectiveFileName(record);
  hideAlert(vaultAlert);

  if (action === "star") {
    const nextStar = !record.is_starred;
    await supabase.from("user_files").update({ is_starred: nextStar }).eq("id", record.id);
    record.is_starred = nextStar;
    renderVaultFiles();
    return;
  }

  if (action === "rename") {
    const nextName = window.prompt("Enter new file name:", shownName);
    if (!nextName || !nextName.trim()) return;
    const cleanName = nextName.trim();
    setFileMeta(getUserKey(), record.id, { customName: cleanName });
    await supabase.from("user_files").update({ file_name: cleanName }).eq("id", record.id);
    record.file_name = cleanName;
    setAlert(vaultAlert, `Renamed to "${cleanName}".`, "success");
    renderVaultFiles();
    return;
  }

  if (action === "folder") {
    const folders = getFolders(getUserKey());
    const nextFolder = window.prompt(
      `Enter folder name (${folders.join(", ")}):`,
      getEffectiveFolder(record)
    );
    if (!nextFolder || !nextFolder.trim()) return;
    const cleanFolder = nextFolder.trim();
    createFolder(getUserKey(), cleanFolder);
    setFileMeta(getUserKey(), record.id, { folder: cleanFolder });
    await supabase.from("user_files").update({ folder_name: cleanFolder }).eq("id", record.id);
    record.folder_name = cleanFolder;
    syncFolderDropdowns();
    setAlert(vaultAlert, `Moved "${shownName}" to "${cleanFolder}".`, "success");
    renderVaultFiles();
    return;
  }

  if (action === "delete") {
    btn.disabled = true;
    try {
      await supabase.storage.from("vault-files").remove([record.storage_path]);
      const { error } = await supabase.from("user_files").delete().eq("id", record.id);
      if (error) throw error;
      setAlert(vaultAlert, `Deleted "${shownName}".`, "success");
      await loadVaultFiles();
    } catch (err) {
      setAlert(vaultAlert, err.message || "Delete failed.", "error");
    } finally {
      btn.disabled = false;
    }
    return;
  }

  const { data: signed, error: signErr } = await supabase.storage
    .from("vault-files")
    .createSignedUrl(record.storage_path, 120);

  if (signErr || !signed?.signedUrl) {
    setAlert(vaultAlert, "Could not access file.", "error");
    return;
  }

  if (action === "preview") {
    previewTitle.textContent = shownName;
    const group = detectFileGroup(shownName, record.mime_type);
    if (group === "image") {
      previewBody.innerHTML = `<img src="${signed.signedUrl}" alt="${escapeHtml(shownName)}" />`;
    } else if (group === "pdf") {
      previewBody.innerHTML = `<iframe src="${signed.signedUrl}" title="PDF Preview"></iframe>`;
    } else {
      previewBody.innerHTML = `<p style="text-align:center;">Preview works directly for PDF &amp; Images. <a href="${signed.signedUrl}" download="${escapeHtml(shownName)}">Download file</a> to view.</p>`;
    }
    previewModal.classList.remove("hidden");
  } else if (action === "download") {
    const a = document.createElement("a");
    a.href = signed.signedUrl;
    a.download = shownName;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    a.remove();
  } else if (action === "share") {
    btn.disabled = true;
    btn.textContent = "Generating...";
    try {
      const selectedExpiry = expirySelect?.value || "1m";
      const expiryInfo = getExpiryInfo(selectedExpiry);
      const blobResp = await fetchWithTimeout(signed.signedUrl);
      const blob = await blobResp.blob();
      const pinData = await uploadBlobAndGetPin(blob, shownName, expiryInfo.key);

      vaultSharePinValue.textContent = pinData.pin;
      const expStr = pinData.expires_at ? new Date(pinData.expires_at).toLocaleTimeString() : expiryInfo.label;
      vaultSharePinMeta.textContent = `File: ${shownName} • Expires at ${expStr}`;
      drawQrOnCanvas(vaultShareQr, `${window.location.origin}/?pin=${pinData.pin}`);
      vaultSharePinCard.classList.remove("hidden");

      await logTransferHistory({
        fileName: shownName,
        expiryLabel: pinData.expiry_label,
        expiresAt: pinData.expires_at
      });
      await loadTransferHistory();
    } catch (err) {
      setAlert(vaultAlert, err.message || "Could not share file.", "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "Share PIN";
    }
  }
});

copyVaultPinBtn?.addEventListener("click", async () => {
  const code = vaultSharePinValue.textContent.trim();
  if (!code || code === "------") return;
  await navigator.clipboard.writeText(code);
  copyVaultPinBtn.textContent = "Copied!";
  setTimeout(() => (copyVaultPinBtn.textContent = "Copy PIN"), 1500);
});

closePreviewBtn?.addEventListener("click", () => {
  previewModal.classList.add("hidden");
  previewBody.innerHTML = "";
});

// ================= UPLOAD MODE SWITCH (FILE vs SECRET NOTE) =================
function setUploadMode(mode) {
  uploadMode = mode;
  modeFileBtn?.classList.toggle("active", mode === "file");
  modeNoteBtn?.classList.toggle("active", mode === "note");
  fileDropPanel?.classList.toggle("hidden", mode !== "file");
  secretNotePanel?.classList.toggle("hidden", mode !== "note");
  hideAlert(uploadAlert);
}

modeFileBtn?.addEventListener("click", () => setUploadMode("file"));
modeNoteBtn?.addEventListener("click", () => setUploadMode("note"));

function updateSelectedDisplay(file) {
  if (!file) {
    dropMainText.textContent = "Drag & drop a file here";
    dropSubText.textContent = "PDF, JPG, PNG, TXT, DOCX • Up to 5 MB";
    return;
  }
  dropMainText.textContent = file.name;
  dropSubText.textContent = `${formatBytes(file.size)} • Ready to upload`;
}

fileInput.addEventListener("change", () => {
  const file = fileInput.files?.[0] || null;
  hideAlert(uploadAlert);
  if (file) {
    const err = validateSelectedFile(file);
    if (err) {
      updateSelectedDisplay(null);
      setAlert(uploadAlert, err, "error");
      return;
    }
  }
  updateSelectedDisplay(file);
});

["dragenter", "dragover"].forEach((evt) => {
  dropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropZone.classList.add("dragover");
  });
});

["dragleave", "drop"].forEach((evt) => {
  dropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropZone.classList.remove("dragover");
  });
});

dropZone.addEventListener("drop", (e) => {
  const dropped = e.dataTransfer?.files?.[0];
  if (!dropped) return;
  const dt = new DataTransfer();
  dt.items.add(dropped);
  fileInput.files = dt.files;
  fileInput.dispatchEvent(new Event("change"));
});

uploadBtn.addEventListener("click", async () => {
  hideAlert(uploadAlert);
  pinCard.classList.add("hidden");

  if (!ensureSupabaseReady(uploadAlert)) return;

  const expiryInfo = getExpiryInfo(expirySelect.value);
  const burnAfterReading = Boolean(burnAfterReadCheck?.checked);

  if (uploadMode === "note") {
    const noteText = (secretNoteInput?.value || "").trim();
    if (!noteText) {
      setAlert(uploadAlert, "Please enter a secret note or message first.", "error");
      return;
    }

    uploadBtn.disabled = true;
    setAlert(uploadAlert, "Generating PIN for secret note...");

    try {
      const noteBlob = new Blob([noteText], { type: "text/plain" });
      const data = await uploadBlobAndGetPin(noteBlob, "Secret_Note.txt", expiryInfo.key);

      await logTransferHistory({
        fileName: `Note: ${noteText.slice(0, 28)}${noteText.length > 28 ? "..." : ""}`,
        expiryLabel: data.expiry_label,
        expiresAt: data.expires_at,
        isSecretNote: true,
        secretNoteText: noteText,
        burnAfterReading
      });
      await loadTransferHistory();

      secretNoteInput.value = "";
      pinValue.textContent = data.pin;
      pinMeta.textContent = `Secret Note • Expires: ${new Date(data.expires_at).toLocaleTimeString()}`;
      drawQrOnCanvas(uploadShareQr, `${window.location.origin}/?pin=${data.pin}`);
      pinCard.classList.remove("hidden");
    } catch (err) {
      setAlert(uploadAlert, err.message || "Could not generate note PIN.", "error");
    } finally {
      uploadBtn.disabled = false;
    }
    return;
  }

  const file = fileInput.files?.[0];
  const validationErr = validateSelectedFile(file);
  if (validationErr) {
    setAlert(uploadAlert, validationErr, "error");
    return;
  }

  uploadBtn.disabled = true;
  setAlert(uploadAlert, "Uploading file & generating 6-digit PIN...");

  try {
    const data = await uploadBlobAndGetPin(file, file.name, expiryInfo.key);

    if (alsoSaveToVaultCheck?.checked && currentUser) {
      await saveFileToAccountVault(file, vaultTargetFolder?.value || "General");
    }

    await logTransferHistory({
      fileName: file.name,
      expiryLabel: data.expiry_label,
      expiresAt: data.expires_at,
      burnAfterReading
    });
    await loadTransferHistory();

    pinValue.textContent = data.pin;
    pinMeta.textContent = `Expires at: ${new Date(data.expires_at).toLocaleString()}`;
    drawQrOnCanvas(uploadShareQr, `${window.location.origin}/?pin=${data.pin}`);
    pinCard.classList.remove("hidden");

    fileInput.value = "";
    updateSelectedDisplay(null);
  } catch (err) {
    setAlert(uploadAlert, err.message || "Unexpected upload error.", "error");
  } finally {
    uploadBtn.disabled = false;
  }
});

copyBtn.addEventListener("click", async () => {
  const code = pinValue.textContent.trim();
  if (!code || code === "------") return;
  try {
    await navigator.clipboard.writeText(code);
    copyBtn.textContent = "Copied!";
    setTimeout(() => (copyBtn.textContent = "Copy PIN"), 1500);
  } catch {
    setAlert(uploadAlert, "Copy failed. Please copy the PIN manually.", "error");
  }
});

async function verifyPinAndFetchFile(pin, alertEl, cardEl, nameEl, metaEl, linkEl, noteBoxEl) {
  hideAlert(alertEl);
  cardEl.classList.add("hidden");
  if (noteBoxEl) {
    noteBoxEl.classList.add("hidden");
    noteBoxEl.textContent = "";
  }

  if (!ensureSupabaseReady(alertEl)) return;

  if (!/^\d{6}$/.test(pin)) {
    setAlert(alertEl, "Please enter a valid 6-digit numeric PIN.", "error");
    return;
  }

  setAlert(alertEl, "Verifying PIN and checking file expiry...");

  const response = await fetchWithTimeout(`${SUPABASE_URL}/functions/v1/receive-file`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      apikey: SUPABASE_ANON_KEY
    },
    body: JSON.stringify({ pin })
  });

  const data = await response.json();
  if (!response.ok || !data?.signed_url) {
    throw new Error(data?.error || "Invalid or expired PIN.");
  }

  const rawName = data.original_filename || "Shared Document";
  const expStr = data.expires_at ? new Date(data.expires_at).toLocaleString() : "";

  if (rawName === "Secret_Note.txt" && noteBoxEl) {
    const txtResp = await fetchWithTimeout(data.signed_url);
    let txtContent = await txtResp.text();
    if (txtContent.startsWith("SDENC1:")) {
      const key = window.prompt("This secret note is encrypted. Enter passkey:");
      txtContent = await decryptText(txtContent, key || "");
    }
    noteBoxEl.textContent = txtContent;
    noteBoxEl.classList.remove("hidden");
  }

  let finalHref = data.signed_url;
  let finalDownloadName = rawName;

  if (rawName.endsWith(".sdenc")) {
    const fileResp = await fetchWithTimeout(data.signed_url);
    const encBlob = await fileResp.blob();
    const key = window.prompt("This file is encrypted. Enter passkey to decrypt:");
    const decBlob = await decryptFileBlob(encBlob, key || "");
    finalHref = URL.createObjectURL(decBlob);
    finalDownloadName = rawName.replace(/\.sdenc$/i, "") || "decrypted_file";
  }

  setAlert(alertEl, "PIN verified! Item retrieved.", "success");
  nameEl.textContent = finalDownloadName;
  metaEl.textContent = `${data.size_bytes ? formatBytes(data.size_bytes) : ""}${
    expStr ? ` • Expires: ${expStr}` : ""
  }`;
  linkEl.href = finalHref;
  linkEl.setAttribute("download", finalDownloadName);

  cardEl.classList.remove("hidden");
}

receiveBtn.addEventListener("click", async () => {
  receiveBtn.disabled = true;
  try {
    await verifyPinAndFetchFile(
      receivePinInput.value.trim(),
      receiveAlert,
      downloadCard,
      downloadFileName,
      downloadFileMeta,
      downloadLink,
      vaultSecretNoteBox
    );
  } catch (err) {
    setAlert(receiveAlert, err.message || "Could not retrieve file.", "error");
  } finally {
    receiveBtn.disabled = false;
  }
});

publicReceiveBtn?.addEventListener("click", async () => {
  publicReceiveBtn.disabled = true;
  try {
    await verifyPinAndFetchFile(
      (publicPinInput?.value || "").trim(),
      publicReceiveAlert,
      publicDownloadCard,
      publicDownloadFileName,
      publicDownloadFileMeta,
      publicDownloadLink,
      publicSecretNoteBox
    );
  } catch (err) {
    setAlert(publicReceiveAlert, err.message || "Could not retrieve file.", "error");
  } finally {
    publicReceiveBtn.disabled = false;
  }
});

// ================= CAMERA SCAN TO PDF =================
function renderScannedPages() {
  captureBtnLabel.textContent =
    scannedDataUrls.length === 0 ? "Capture Page 1" : `Add Page ${scannedDataUrls.length + 1}`;
  buildPdfBtn.disabled = scannedDataUrls.length === 0;
  buildPdfBtn.textContent = `Convert to PDF (${scannedDataUrls.length} ${
    scannedDataUrls.length === 1 ? "Page" : "Pages"
  })`;

  if (scannedDataUrls.length === 0) {
    scannedPagesGrid.innerHTML =
      '<p class="scanner-empty">Tap <strong>Capture Page 1</strong> to take a photo with your phone camera (or pick images). Add as many pages as needed.</p>';
    return;
  }

  scannedPagesGrid.innerHTML = scannedDataUrls
    .map(
      (url, idx) => `
      <div class="scan-thumb-card">
        <img src="${url}" alt="Scanned page ${idx + 1}" />
        <span class="scan-page-tag">Page ${idx + 1}</span>
        <button type="button" class="scan-remove-btn" data-remove-idx="${idx}" aria-label="Remove page">&times;</button>
      </div>`
    )
    .join("");
}

openScannerBtn?.addEventListener("click", () => {
  scannerModal.classList.remove("hidden");
  renderScannedPages();
});

closeScannerBtn?.addEventListener("click", () => {
  scannerModal.classList.add("hidden");
});

scannedPagesGrid?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-remove-idx]");
  if (!btn) return;
  const idx = Number(btn.dataset.removeIdx);
  scannedDataUrls.splice(idx, 1);
  renderScannedPages();
});

function processImageWithFilter(file, filterMode) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");

        if (filterMode === "enhanced") {
          ctx.filter = "contrast(1.32) brightness(1.06) saturate(1.05)";
        } else if (filterMode === "bw") {
          ctx.filter = "grayscale(1) contrast(1.65) brightness(1.1)";
        }

        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

cameraInput?.addEventListener("change", async () => {
  const files = Array.from(cameraInput.files || []);
  if (!files.length) return;

  const filterMode = scanFilterSelect.value;
  for (const imgFile of files) {
    const processedUrl = await processImageWithFilter(imgFile, filterMode);
    scannedDataUrls.push(processedUrl);
  }
  cameraInput.value = "";
  renderScannedPages();
});

buildPdfBtn?.addEventListener("click", async () => {
  if (scannedDataUrls.length === 0) return;

  buildPdfBtn.disabled = true;
  buildPdfBtn.textContent = "Creating PDF...";

  try {
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 8;

    for (let i = 0; i < scannedDataUrls.length; i++) {
      if (i > 0) pdf.addPage();
      const dataUrl = scannedDataUrls[i];
      const props = pdf.getImageProperties(dataUrl);
      const availW = pageW - margin * 2;
      const availH = pageH - margin * 2;
      const scale = Math.min(availW / props.width, availH / props.height);
      const drawW = props.width * scale;
      const drawH = props.height * scale;
      const x = (pageW - drawW) / 2;
      const y = (pageH - drawH) / 2;
      pdf.addImage(dataUrl, "JPEG", x, y, drawW, drawH);
    }

    const rawTitle = (pdfNameInput.value || "Scanned_Document").trim().replace(/[^a-zA-Z0-9._-]/g, "_");
    const finalName = rawTitle.toLowerCase().endsWith(".pdf") ? rawTitle : `${rawTitle}.pdf`;

    const pdfBlob = pdf.output("blob");
    const pdfFile = new File([pdfBlob], finalName, { type: "application/pdf" });

    const dt = new DataTransfer();
    dt.items.add(pdfFile);
    fileInput.files = dt.files;
    fileInput.dispatchEvent(new Event("change"));

    scannedDataUrls = [];
    scannerModal.classList.add("hidden");
  } catch (err) {
    setAlert(uploadAlert, "Could not generate PDF from scanned photos.", "error");
  } finally {
    buildPdfBtn.disabled = false;
  }
});