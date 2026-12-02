const ENC_PREFIX = "SDENC1:";
const ITERATIONS = 150000;

function toBase64(bytes) {
  let bin = "";
  const arr = new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin);
}

function fromBase64(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveAesKey(passkey, salt, usages) {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(passkey),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: ITERATIONS,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    usages
  );
}

// Secret Note Encrypt -> Returns string starting with SDENC1:
export async function encryptText(plainText, passkey) {
  if (!passkey || !passkey.trim()) return plainText;

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passkey.trim(), salt, ["encrypt"]);

  const cipherBuf = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(plainText)
  );

  return (
    ENC_PREFIX +
    JSON.stringify({
      s: toBase64(salt),
      iv: toBase64(iv),
      d: toBase64(cipherBuf),
    })
  );
}

// Secret Note Decrypt
export async function decryptText(payload, passkey) {
  if (typeof payload !== "string" || !payload.startsWith(ENC_PREFIX)) {
    return payload;
  }
  if (!passkey || !passkey.trim()) {
    throw new Error("Passkey required to decrypt this secret note.");
  }

  const parsed = JSON.parse(payload.slice(ENC_PREFIX.length));
  const salt = fromBase64(parsed.s);
  const iv = fromBase64(parsed.iv);
  const data = fromBase64(parsed.d);
  const key = await deriveAesKey(passkey.trim(), salt, ["decrypt"]);

  const plainBuf = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    data
  );
  return new TextDecoder().decode(plainBuf);
}

// File Encrypt -> Returns encrypted Blob (.sdenc)
export async function encryptFile(file, passkey) {
  if (!passkey || !passkey.trim()) {
    return { blob: file, encrypted: false, fileName: file.name };
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passkey.trim(), salt, ["encrypt"]);

  const plainBuf = await file.arrayBuffer();
  const cipherBuf = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    plainBuf
  );

  const magic = new TextEncoder().encode("SDEC1"); // 5 bytes
  const saltLen = new Uint8Array([salt.length]); // 16
  const ivLen = new Uint8Array([iv.length]); // 12

  const combined = new Uint8Array(
    magic.length + 1 + salt.length + 1 + iv.length + cipherBuf.byteLength
  );

  let offset = 0;
  combined.set(magic, offset); offset += magic.length;
  combined.set(saltLen, offset); offset += 1;
  combined.set(salt, offset); offset += salt.length;
  combined.set(ivLen, offset); offset += 1;
  combined.set(iv, offset); offset += iv.length;
  combined.set(new Uint8Array(cipherBuf), offset);

  return {
    blob: new Blob([combined], { type: "application/octet-stream" }),
    encrypted: true,
    fileName: `${file.name}.sdenc`,
  };
}

// File Decrypt -> Returns original decrypted Blob
export async function decryptFileBlob(blob, passkey, mimeType = "application/octet-stream") {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const magicStr = new TextDecoder().decode(bytes.slice(0, 5));

  // Unencrypted file fallback
  if (magicStr !== "SDEC1") {
    return blob;
  }

  if (!passkey || !passkey.trim()) {
    throw new Error("Passkey required to decrypt this file.");
  }

  let offset = 5;
  const saltLen = bytes[offset]; offset += 1;
  const salt = bytes.slice(offset, offset + saltLen); offset += saltLen;

  const ivLen = bytes[offset]; offset += 1;
  const iv = bytes.slice(offset, offset + ivLen); offset += ivLen;

  const cipherBytes = bytes.slice(offset);
  const key = await deriveAesKey(passkey.trim(), salt, ["decrypt"]);

  const plainBuf = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    cipherBytes
  );

  return new Blob([plainBuf], { type: mimeType || "application/octet-stream" });
}