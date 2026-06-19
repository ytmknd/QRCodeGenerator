// Language dictionary
const I18N = {
  ja: {
    appName: "QRCode Generator",
    title: "QRコードを作成",
    description: "文字列やURLを入力して、QRコード画像を生成できます。",
    inputLabel: "テキスト / URL",
    inputPlaceholder: "例: https://example.com",
    logoLabel: "中央に埋め込む画像（任意）",
    logoHint: "ロゴが大きすぎると読み取れなくなる場合があります。",
    logoClearBtn: "画像を外す",
    logoLoaded: "中央に埋め込む画像を読み込みました。",
    logoCleared: "中央の画像を外しました。",
    logoLoadError: "画像の読み込みに失敗しました。別の画像を選んでください。",
    generateBtn: "生成する",
    clearBtn: "クリア",
    preview: "プレビュー",
    previewAria: "QRコードプレビュー",
    downloadBtn: "画像をダウンロード",
    copyBtn: "画像をコピー",
    emptyInput: "入力内容が空です。テキストまたはURLを入力してください。",
    generateSuccess: "QRコードを生成しました。",
    generateError: "QRコードの生成に失敗しました。",
    libraryError: "QRライブラリの読み込みに失敗しました。ページを再読み込みしてください。",
    downloadSuccess: "QRコード画像をダウンロードしました。",
    downloadFirst: "先にQRコードを生成してください。",
    copySuccess: "QRコード画像をクリップボードにコピーしました。",
    copyFirst: "先にQRコードを生成してください。",
    copyNotSupported: "このブラウザは画像のクリップボードコピーに対応していません。",
    copyError: "コピーに失敗しました。HTTPS環境か権限設定を確認してください。",
    clearSuccess: "入力をクリアしました。",
    previewPlaceholder: "ここにQRコードが表示されます",
    footerNote: "✓ すべての処理はブラウザ内で完結します。テキストやQRコード画像がサーバーに送信されることはありません。"
  },
  en: {
    appName: "QRCode Generator",
    title: "Create QR Code",
    description: "Enter text or a URL to generate a QR code image.",
    inputLabel: "Text / URL",
    inputPlaceholder: "Example: https://example.com",
    logoLabel: "Center image (optional)",
    logoHint: "A logo that is too large may make the code unreadable.",
    logoClearBtn: "Remove image",
    logoLoaded: "Center image loaded.",
    logoCleared: "Center image removed.",
    logoLoadError: "Failed to load the image. Please choose another file.",
    generateBtn: "Generate",
    clearBtn: "Clear",
    preview: "Preview",
    previewAria: "Generated QR code preview",
    downloadBtn: "Download Image",
    copyBtn: "Copy Image",
    emptyInput: "Input is empty. Please enter text or a URL.",
    generateSuccess: "QR code generated successfully.",
    generateError: "Failed to generate QR code.",
    libraryError: "Failed to load QR library. Please reload the page.",
    downloadSuccess: "QR code image downloaded.",
    downloadFirst: "Generate a QR code first.",
    copySuccess: "QR code image copied to clipboard.",
    copyFirst: "Generate a QR code first.",
    copyNotSupported: "Your browser does not support copying images to clipboard.",
    copyError: "Copy failed. Check HTTPS context or browser permissions.",
    clearSuccess: "Input cleared.",
    previewPlaceholder: "QR code will appear here",
    footerNote: "✓ All processing is completed within the browser. Your text and QR code images are never sent to any server."
  }
};

// Detect language from the browser. Japanese locales show Japanese; everything
// else falls back to English.
function detectLanguage() {
  const candidates = navigator.languages && navigator.languages.length
    ? navigator.languages
    : [navigator.language];
  const prefersJapanese = candidates.some(
    (lang) => typeof lang === "string" && lang.toLowerCase().startsWith("ja")
  );
  return prefersJapanese ? "ja" : "en";
}

let currentLanguage = detectLanguage();

function t(key) {
  return I18N[currentLanguage]?.[key] || I18N.ja[key] || key;
}

function updateUI() {
  document.documentElement.lang = currentLanguage;

  // Update text nodes
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    const translation = t(key);
    if (translation !== key) {
      el.textContent = translation;
    }
  });

  // Update placeholder attributes
  document.querySelectorAll("[data-i18n-attr-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-attr-placeholder");
    el.placeholder = t(key);
  });

  // Update aria-label attributes
  document.querySelectorAll("[data-i18n-attr-aria-label]").forEach((el) => {
    const key = el.getAttribute("data-i18n-attr-aria-label");
    el.setAttribute("aria-label", t(key));
  });
}

// QR rendering constants
const QR_SIZE = 320;
// Logo box edge as a fraction of the QR width. Kept conservative so the
// error-correction (level H, ~30%) can still recover the masked modules.
const LOGO_SIZE_RATIO = 0.22;

// Global variables for UI elements and state
let textInput;
let preview;
let statusEl;
let generateBtn;
let clearBtn;
let downloadBtn;
let copyBtn;
let logoInput;
let logoClearBtn;
let currentImageBlob = null;
let currentObjectUrl = null;
let currentLogoImage = null;
let liveUpdateTimer = null;

// Delay before regenerating the preview while the user is still typing.
const LIVE_UPDATE_DELAY = 300;

// Initialize UI on page load
document.addEventListener("DOMContentLoaded", () => {
  // Initialize UI element references
  textInput = document.getElementById("qr-text");
  preview = document.getElementById("qr-preview");
  statusEl = document.getElementById("status");
  generateBtn = document.getElementById("generate-btn");
  clearBtn = document.getElementById("clear-btn");
  downloadBtn = document.getElementById("download-btn");
  copyBtn = document.getElementById("copy-btn");
  logoInput = document.getElementById("qr-logo");
  logoClearBtn = document.getElementById("logo-clear-btn");

  // Apply the detected language to the UI
  updateUI();

  // Show placeholder before any interaction
  showPlaceholder();

  // Attach event listeners
  generateBtn.addEventListener("click", handleGenerate);
  clearBtn.addEventListener("click", handleClear);
  downloadBtn.addEventListener("click", handleDownload);
  copyBtn.addEventListener("click", handleCopyImage);
  logoInput.addEventListener("change", handleLogoChange);
  logoClearBtn.addEventListener("click", handleLogoClear);

  // Live preview: regenerate as the text/URL changes
  textInput.addEventListener("input", handleTextInput);

  // Keyboard shortcut: Ctrl+Enter to generate
  textInput.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      handleGenerate();
    }
  });
});

// Debounced live update so the preview follows the input without regenerating
// on every keystroke. An empty field just clears the preview, with no error.
function handleTextInput() {
  if (liveUpdateTimer) {
    clearTimeout(liveUpdateTimer);
  }

  liveUpdateTimer = setTimeout(() => {
    liveUpdateTimer = null;
    if (textInput.value.trim()) {
      handleGenerate();
    } else {
      clearObjectUrl();
      currentImageBlob = null;
      disableOutputActions();
      showPlaceholder();
      setStatus("", false);
    }
  }, LIVE_UPDATE_DELAY);
}

async function handleGenerate() {
  const text = textInput.value.trim();

  if (!text) {
    setStatus(t("emptyInput"), true);
    disableOutputActions();
    showPlaceholder();
    return;
  }

  try {
    const blob = await generateQrBlob(text);
    renderBlobPreview(blob);
    currentImageBlob = blob;
    downloadBtn.disabled = false;
    copyBtn.disabled = false;
    setStatus(t("generateSuccess"), false);
  } catch (error) {
    console.error(error);
    currentImageBlob = null;
    disableOutputActions();
    showPlaceholder();
    const details = error instanceof Error ? error.message : "不明なエラー";
    setStatus(`${t("generateError")}。${details}`, true);
  }
}

function handleClear() {
  textInput.value = "";
  clearObjectUrl();
  currentImageBlob = null;
  resetLogo();
  disableOutputActions();
  showPlaceholder();
  setStatus(t("clearSuccess"), false);
}

function handleLogoChange(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) {
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => {
      currentLogoImage = image;
      logoClearBtn.disabled = false;
      setStatus(t("logoLoaded"), false);
      refreshPreviewIfGenerated();
    };
    image.onerror = () => {
      resetLogo();
      setStatus(t("logoLoadError"), true);
    };
    image.src = reader.result;
  };
  reader.onerror = () => {
    resetLogo();
    setStatus(t("logoLoadError"), true);
  };
  reader.readAsDataURL(file);
}

function handleLogoClear() {
  resetLogo();
  setStatus(t("logoCleared"), false);
  refreshPreviewIfGenerated();
}

// Re-runs generation so the center image change is reflected in the preview
// immediately, but only when a QR code is already on screen.
function refreshPreviewIfGenerated() {
  if (currentImageBlob && textInput.value.trim()) {
    handleGenerate();
  }
}

function resetLogo() {
  currentLogoImage = null;
  if (logoInput) {
    logoInput.value = "";
  }
  if (logoClearBtn) {
    logoClearBtn.disabled = true;
  }
}

function handleDownload() {
  if (!currentImageBlob) {
    setStatus(t("downloadFirst"), true);
    return;
  }

  const link = document.createElement("a");
  const url = URL.createObjectURL(currentImageBlob);
  link.href = url;
  link.download = "qr-code.png";
  link.click();
  URL.revokeObjectURL(url);

  setStatus(t("downloadSuccess"), false);
}

async function handleCopyImage() {
  if (!currentImageBlob) {
    setStatus(t("copyFirst"), true);
    return;
  }

  if (!navigator.clipboard || !window.ClipboardItem) {
    setStatus(t("copyNotSupported"), true);
    return;
  }

  try {
    await navigator.clipboard.write([
      new ClipboardItem({
        "image/png": currentImageBlob
      })
    ]);
    setStatus(t("copySuccess"), false);
  } catch (error) {
    console.error(error);
    setStatus(t("copyError"), true);
  }
}

async function generateQrBlob(text) {
  if (!window.QRCode || typeof window.QRCode !== "function") {
    throw new Error(t("libraryError"));
  }

  return generateQrBlobFromLibrary(text);
}

function generateQrBlobFromLibrary(text) {
  return new Promise((resolve, reject) => {
    if (!window.QRCode || typeof window.QRCode !== "function") {
      reject(new Error("QRライブラリが利用できません。"));
      return;
    }

    const sandbox = document.createElement("div");
    sandbox.style.position = "fixed";
    sandbox.style.left = "-9999px";
    sandbox.style.top = "-9999px";
    document.body.appendChild(sandbox);

    try {
      new window.QRCode(sandbox, {
        text,
        width: QR_SIZE,
        height: QR_SIZE,
        colorDark: "#17212e",
        colorLight: "#ffffff",
        correctLevel: window.QRCode.CorrectLevel.H
      });

      requestAnimationFrame(() => {
        try {
          const canvas = getQrCanvas(sandbox);
          if (currentLogoImage) {
            drawLogoOnCanvas(canvas, currentLogoImage);
          }
          canvas.toBlob((blob) => {
            cleanupSandbox(sandbox);
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error("QR生成後の画像化に失敗しました。"));
            }
          }, "image/png");
        } catch (error) {
          cleanupSandbox(sandbox);
          reject(error);
        }
      });
    } catch (error) {
      cleanupSandbox(sandbox);
      reject(error);
    }
  });
}

function cleanupSandbox(node) {
  if (node && node.parentNode) {
    node.parentNode.removeChild(node);
  }
}

// Returns a canvas holding the rendered QR code. qrcodejs draws to a <canvas>
// when supported; otherwise it falls back to an <img>, which we copy onto a
// fresh canvas so the logo can be composited the same way in both cases.
function getQrCanvas(sandbox) {
  const canvas = sandbox.querySelector("canvas");
  if (canvas) {
    return canvas;
  }

  const image = sandbox.querySelector("img");
  if (image && image.src.startsWith("data:image/") && image.complete) {
    const fallback = document.createElement("canvas");
    fallback.width = QR_SIZE;
    fallback.height = QR_SIZE;
    fallback.getContext("2d").drawImage(image, 0, 0, QR_SIZE, QR_SIZE);
    return fallback;
  }

  throw new Error("QRコード描画結果を取得できませんでした。");
}

// Draws the logo at the center of the QR canvas with a rounded white backing
// plate so the surrounding modules stay legible.
function drawLogoOnCanvas(canvas, logoImage) {
  const ctx = canvas.getContext("2d");
  const size = canvas.width;
  const boxSize = Math.round(size * LOGO_SIZE_RATIO);
  const padding = Math.round(boxSize * 0.12);
  const plateSize = boxSize + padding * 2;
  const plateX = (size - plateSize) / 2;
  const plateY = (size - plateSize) / 2;
  const radius = Math.round(plateSize * 0.18);

  ctx.save();

  // White backing plate.
  ctx.fillStyle = "#ffffff";
  drawRoundedRect(ctx, plateX, plateY, plateSize, plateSize, radius);
  ctx.fill();

  // Logo, scaled to fit the box while preserving aspect ratio.
  const sourceWidth = logoImage.naturalWidth || logoImage.width || boxSize;
  const sourceHeight = logoImage.naturalHeight || logoImage.height || boxSize;
  const scale = Math.min(boxSize / sourceWidth, boxSize / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  const drawX = (size - drawWidth) / 2;
  const drawY = (size - drawHeight) / 2;
  ctx.drawImage(logoImage, drawX, drawY, drawWidth, drawHeight);

  ctx.restore();
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function renderBlobPreview(blob) {
  clearObjectUrl();
  currentObjectUrl = URL.createObjectURL(blob);

  const image = document.createElement("img");
  image.src = currentObjectUrl;
  image.alt = "生成されたQRコード";

  preview.innerHTML = "";
  preview.appendChild(image);
}

function clearObjectUrl() {
  if (currentObjectUrl) {
    URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = null;
  }
}

function setStatus(message, isError) {
  statusEl.textContent = message;
  statusEl.style.color = isError ? "#b0122f" : "#24427f";
}

function showPlaceholder() {
  preview.innerHTML = `<p class="qr-placeholder">${t("previewPlaceholder")}</p>`;
}

function disableOutputActions() {
  downloadBtn.disabled = true;
  copyBtn.disabled = true;
}

