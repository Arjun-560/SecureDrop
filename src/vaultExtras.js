const STORAGE_KEY = "securedrop_vault_meta_v1";

function loadMeta(userId = "anon") {
  try {
    const all = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return all[userId] || { folders: ["General", "Docs", "Receipts"], fileMap: {} };
  } catch {
    return { folders: ["General", "Docs", "Receipts"], fileMap: {} };
  }
}

function saveMeta(userId = "anon", data) {
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  all[userId] = data;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

export function getFolders(userId) {
  return loadMeta(userId).folders;
}

export function createFolder(userId, name) {
  const clean = (name || "").trim();
  if (!clean) return getFolders(userId);
  const meta = loadMeta(userId);
  if (!meta.folders.includes(clean)) {
    meta.folders.push(clean);
    saveMeta(userId, meta);
  }
  return meta.folders;
}

export function setFileMeta(userId, fileId, updates = {}) {
  const meta = loadMeta(userId);
  meta.fileMap[fileId] = {
    folder: "General",
    customName: "",
    ...(meta.fileMap[fileId] || {}),
    ...updates,
  };
  saveMeta(userId, meta);
  return meta.fileMap[fileId];
}

export function getFileMeta(userId, fileId) {
  const meta = loadMeta(userId);
  return meta.fileMap[fileId] || { folder: "General", customName: "" };
}