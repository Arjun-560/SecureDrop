export const NOTE_TEMPLATES = {
  wifi: "Wi-Fi Name (SSID): \nPassword: \nRouter IP / Notes: ",
  credentials: "Service / Portal: \nUsername / Email: \nPassword / Token: ",
  link: "URL / Link: \nAccess Code / PIN: \nValid Until: ",
  quick: "",
};

export function applyNoteTemplate(templateKey) {
  return NOTE_TEMPLATES[templateKey] ?? "";
}

export async function copySecretText(text) {
  if (!text) return false;
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const area = document.createElement("textarea");
  area.value = text;
  document.body.appendChild(area);
  area.select();
  document.execCommand("copy");
  document.body.removeChild(area);
  return true;
}

export function downloadSecretTxt(text, fileName = "securedrop-note.txt") {
  const blob = new Blob([text || ""], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}