# SecureDrop — PIN-Protected File Sharing, Secret Notes & Personal Vault

**SecureDrop** is a web application for sharing files and secret notes temporarily using a 6-digit PIN and QR code, alongside a personal cloud vault for organizing documents. It is built with **Vanilla JavaScript**, **Vite**, and **Supabase**, and is deployed live on **Cloudflare Workers & Pages**.

* **Live Application:** https://securedrop.chaudhariarjun556.workers.dev
* **Core Purpose:** Fast, temporary sharing via 6-digit PINs (without requiring recipient login) paired with an authenticated personal vault and transfer history.

---

## Project Overview

Sharing sensitive or temporary documents often requires unnecessary account setup or leaves files exposed longer than needed. **SecureDrop** solves this by combining:

* **Temporary PIN & QR Drop:** Upload supported files (`PDF`, `JPG`, `PNG`, `TXT`, `DOCX` up to 5 MB) or write secret notes with an expiry window and get a 6-digit PIN plus a QR code (`?pin=XXXXXX`).
* **No-Login Public Retrieval:** Recipients can open the app, enter the 6-digit PIN (or scan the QR link), verify expiry, and download the file or view the note directly.
* **Personal Smart Vault (100 MB Quota):** Authenticated users can save files into folders, search by name, filter by folder/type/starred status, rename, preview PDFs/images, and download anytime.
* **Camera Scan-to-PDF:** Capture multiple pages from a camera or image picker, apply filters (`Original`, `Enhanced`, `B&W`), and compile them into a PDF (`jsPDF`) ready for vault storage or PIN sharing.
* **Transfer History & Revocation:** Track active, expired, or revoked shares and revoke active links when no longer needed.

---

## Project Working Structure

The application is structured around **client-side UI/state orchestration**, **Supabase backend services**, and **Cloudflare static/edge hosting**:

### 1. Authentication & Session Layer (`src/main.js` + Supabase Auth)
* Supports email/password sign-up and login, password reset, and Google/GitHub OAuth redirects.
* Listens to session state (`getSession` and `onAuthStateChange`) to switch cleanly between the public/auth view and the authenticated vault workspace.
* Manages user profile display details, local/metadata phone updates, and session logout.

### 2. Personal Vault & History Layer (Supabase Storage + PostgreSQL)
* **Storage Bucket (`vault-files`):** Stores uploaded user vault files under user-scoped paths (`<user_id>/<uuid>-<filename>`) and serves short-lived signed URLs for preview and download.
* **Database Tables (`user_files` & `transfer_history`):** Tracks saved document metadata, star status, folder placement, storage quota usage (100 MB), and PIN share history/revocation state.

### 3. PIN Drop & Retrieval Workflow (Supabase Edge Functions)
* **Upload Flow (`/functions/v1/upload-file`):** Sends file or note payload (`FormData`) with selected expiry to generate a 6-digit PIN and expiration timestamp, optionally saves a copy to the user's vault, and logs an entry in `transfer_history`.
* **Receive Flow (`/functions/v1/receive-file`):** Validates the 6-digit PIN and expiry status, returns a signed retrieval URL, and supports client-side decryption (`crypto.js`) when passkey-encrypted notes (`.sdenc` / `SDENC1`) are used.

### 4. Build & Deployment Structure (Vite + Cloudflare)
* Vite bundles `index.html`, `src/main.js`, `src/style.css`, and helper modules into `./dist`.
* `wrangler.jsonc` configures static asset serving from `./dist` with SPA fallback routing on Cloudflare Workers/Pages.

---

## Technologies Used

* **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES Modules)
* **Build Tool & Bundler:** Vite
* **Backend-as-a-Service:** Supabase (Authentication, PostgreSQL Database, Storage, Edge Functions)
* **Document & Security Utilities:** `jsPDF` (multi-page scan-to-PDF), Web Crypto / custom crypto helpers (`src/crypto.js`)
* **Hosting & Deployment:** Cloudflare Workers & Pages (`wrangler`), Git / GitHub

---

## Folder Structure

```text
secure-drop-portal/
├── index.html            # Main markup for auth screen, PIN receiver, vault tabs & modals
├── package.json          # Project scripts and dependencies (@supabase/supabase-js, jspdf, vite)
├── vite.config.js        # Vite build and environment variable configuration
├── wrangler.jsonc        # Cloudflare deployment config (./dist assets & SPA routing)
├── .env.local            # Local environment variables (not committed to Git)
├── public/
│   └── sw.js             # Service worker for caching and offline/PWA support
└── src/
    ├── main.js           # Primary application controller (Auth, Vault, PIN Drop, Scanner)
    ├── crypto.js         # Encryption and decryption utilities for secret notes & files
    ├── vaultExtras.js    # Folder management and local file metadata helpers
    └── style.css         # Theme styling, layout, responsive rules, and modal styles


## UI Preview

* **Vault & File Management:** `![Personal Vault](./screenshots/vault.png)`
* **6-Digit PIN & QR Sharing:** `![PIN Drop](./screenshots/pin-drop.png)`
* **Camera Scan to PDF:** `![Scan to PDF](./screenshots/scanner.png)`


## Supabase Backend Checklist

To run with your own Supabase project, configure:

* **Authentication:** Enable Email/Password and any desired OAuth providers (such as Google or GitHub), and add your app URL under **Authentication -> URL Configuration** (Site URL and Redirect URLs).
* **Database Tables:** `user_files` (vault file metadata) and `transfer_history` (PIN share logs, expiry, and revocation status).
* **Storage Bucket:** Private bucket named `vault-files` for user vault documents.
* **Edge Functions:** `upload-file` (PIN generation & temporary upload) and `receive-file` (PIN validation & signed URL retrieval).


## Security & Privacy Highlights

* **Time-Limited PIN Access:** Shared PINs carry expiration timestamps and can be revoked from transfer history.
* **Optional Client-Side Encryption:** Secret notes (`SDENC1`) and `.sdenc` files can be encrypted/decrypted using a passkey via `src/crypto.js`.
* **Input & Quota Guardrails:** Enforces allowed file extensions/MIME types, a **5 MB** per-file upload limit, and a **100 MB** personal vault quota.


## Roadmap & Future Scope

* Dedicated UI controls for creating and managing custom vault folders
* Direct QR code camera scanning on the receiver screen
* Custom domain mapping and expanded file format previews


## Author

**Arjun Chaudhari**  
* GitHub: [https://github.com/Arjun-560](https://github.com/Arjun-560)  
* Live Demo: (https://securedrop.chaudhariarjun556.workers.dev)

