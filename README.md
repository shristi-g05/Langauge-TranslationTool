# AetherTranslate - Premium AI Language Translator

A modern, fast, and feature-rich Language Translation web application built with a responsive glassmorphic HTML/CSS/JS frontend and a secure Node.js + Express backend.

---

## 🌟 Key Features

- **Multi-Provider Backend:** Plug-and-play support for Google Translate, Microsoft Azure Translator, or keyless **MyMemory Translation API** (default).
- **Voice Typing (Speech-to-Text):** Dictate your sentences directly into the text area (supported on Chrome/Edge/Opera).
- **Text-to-Speech (Audio Pronunciation):** Listen to high-quality audio pronunciations of the input or translated text in their native accents.
- **Glassmorphism Interface:** Aesthetic, premium, responsive dark and light themes with fluid transitions.
- **Translation Drawer History:** Star and save your favorite translations locally to reference later.
- **Instant Search Selection:** Quickly search and select from supported languages with the dynamic search field.
- **Micro-Interactions:** Custom loaders, copy-to-clipboard transient indicators, text-clearing, and smooth transitions.

---

## 🛠️ Technology Stack

- **Frontend:** Vanilla HTML5, Vanilla CSS3 (custom HSL themes), Modern JavaScript (ES6+).
- **Backend:** Node.js, Express framework, dotenv (environment variables), CORS middleware.
- **APIs Used:** Web Speech Recognition API (Speech-to-Text), Web Speech Synthesis API (Text-to-Speech), browser LocalStorage.

---

## 📂 Project Structure

```text
├── public/
│   ├── index.html   # Main structural page with SEO tags
│   ├── style.css    # Premium design system, variables, layouts, and responsiveness
│   └── app.js       # App logic: triggers translation, audio playback, saves history
├── .env             # Environment file containing API keys (ignored in git)
├── .env.example     # Configuration blueprint template
├── package.json     # Project dependencies and script shortcuts
└── server.js        # Express server running translation proxy endpoints
```

---

## 🚀 Setup & Installation

### 1. Install Node.js
Ensure you have **Node.js (v18 or higher)** installed. You can check your version by running:
```bash
node -v
```

### 2. Install Dependencies
Run the command below in the project root directory:
```bash
npm install
```

### 3. Setup Configuration
Create a `.env` file in the root folder or copy the existing template:
```bash
copy .env.example .env
```

To run the application immediately, you **do not need any API keys**. It will use the keyless MyMemory Translation API by default.

---

## 🔑 Configuring Premium Providers (Optional)

You can activate premium translation APIs by adding your keys to the `.env` file. The server automatically detects these variables and shifts to the respective provider.

### A. Google Cloud Translation API
1. Create a project in the [Google Cloud Console](https://console.cloud.google.com/).
2. Enable the **Cloud Translation API**.
3. Generate an API Key under **APIs & Services > Credentials**.
4. Set it in your `.env` file:
   ```env
   GOOGLE_API_KEY=your_google_api_key_here
   ```

### B. Microsoft Azure Translator API
1. Create a Translator resource in the [Azure Portal](https://portal.azure.com/).
2. Copy one of the keys from the **Keys and Endpoint** tab.
3. Note your resource region (e.g. `eastus`, `westeurope`, or `global`).
4. Set it in your `.env` file:
   ```env
   AZURE_TRANSLATOR_KEY=your_azure_translator_key_here
   AZURE_TRANSLATOR_REGION=your_azure_resource_region_here
   ```

---

## 🏃 Running the Application

### Development Mode (with native watch feature)
Run the development server which auto-restarts on any file changes:
```bash
npm run dev
```

### Production Mode
Run the stable server:
```bash
npm start
```

Once started, open your browser and navigate to:
```text
http://127.0.0.1:3000
```

---

## 💡 Usage Walkthrough

1. **Translating Text:** Type your text in the left text area, select your languages (or use *Auto Detect*), and click **Translate** (or press `Ctrl + Enter` / `Cmd + Enter`).
2. **Text-to-Speech:** Click the speaker icon beneath either text box to hear the text read aloud. The app automatically targets the speech engine to matching regional accents.
3. **Voice Input:** Click the microphone icon to begin voice dictation. Say what you want to translate, and watch the text appear. Click it again to stop.
4. **Copying Translation:** Click the clipboard icon next to the translated text. A "Copied!" notification will display.
5. **Starring Translations:** Click the star icon to save the translation. Click the clock-icon in the top right to open the history list. You can click any item in the history to load it back into the translator.
