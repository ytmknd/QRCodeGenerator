# QRCode Generator

A simple web app that generates QR code images in the browser.

## Features

- Generate a QR code from text or a URL
- Live preview that updates automatically as you edit the text/URL
- Embed an optional image (logo) in the center of the QR code
  - Uses error-correction level H so the code stays scannable
  - Preview updates immediately when the image is selected or removed
- Download the generated QR code as a PNG image
- Copy the generated QR code image to the clipboard
- Automatic UI language: Japanese for Japanese browsers, English otherwise (no manual switch)
- Browser-side processing (text and images never leave the browser; no external QR API requests)

## Tech Stack

- HTML, CSS, JavaScript
- Local dependency: `qrcodejs`

## Project Structure

- `index.html` - App layout and script includes
- `styles.css` - UI styles
- `app.js` - QR generation and actions (preview, download, copy)

## Setup

### Online (GitHub Pages)

Access the app directly at: **https://ytmknd.github.io/QRCodeGenerator/**

### Local Installation

1. Install dependencies:

```bash
npm install
```

2. Open the app:

- Option A: Open `index.html` directly in your browser.
- Option B (recommended): Serve the folder with a local server and open it via `http://localhost`.

## Usage

1. Enter text or a URL in the input field. The preview updates automatically as you type.
2. (Optional) Choose a center image to embed in the middle of the QR code. The preview
   updates right away; use **Remove image** to clear it. Keep the logo small enough that
   the code remains readable.
3. Use **Download Image** to save the PNG file.
4. Use **Copy Image** to copy the QR image to your clipboard.

You can still press **Generate** (or `Ctrl`/`Cmd` + `Enter`) to render on demand.

The UI language is selected automatically from your browser settings (Japanese for
Japanese locales, English otherwise).

## Clipboard Notes

Copying image data to the clipboard depends on browser capabilities and permissions.

- In most browsers, clipboard image write requires a secure context:
  - `https://...` or
  - `http://localhost`
- If copy fails, try running the app from localhost and check browser permission prompts.

## Deployment

This project is deployed as static files on GitHub Pages:
- Live: https://ytmknd.github.io/QRCodeGenerator/
- Repository: https://github.com/ytmknd/QRCodeGenerator

The app loads `qrcodejs` from jsDelivr CDN for GitHub Pages compatibility.

## License

ISC (same as `package.json`)
