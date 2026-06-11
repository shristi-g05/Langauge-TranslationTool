/**
 * AetherTranslate Frontend JavaScript Logic
 * Handles custom dropdowns, API fetching, Speech recognition/synthesis,
 * clipboard copy, localStorage history, and theme settings.
 */

document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const htmlElement = document.documentElement;
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const historyToggleBtn = document.getElementById('history-toggle-btn');
  const closeSidebarBtn = document.getElementById('close-sidebar-btn');
  const historySidebar = document.getElementById('history-sidebar');
  const clearHistoryBtn = document.getElementById('clear-history-btn');
  const historyItemsList = document.getElementById('history-items-list');

  const sourceSelectContainer = document.getElementById('source-select-container');
  const sourceSelectTrigger = document.getElementById('source-select-trigger');
  const sourceOptionsList = document.getElementById('source-options-list');
  const sourceSearchInput = sourceSelectContainer.querySelector('.dropdown-search');

  const targetSelectContainer = document.getElementById('target-select-container');
  const targetSelectTrigger = document.getElementById('target-select-trigger');
  const targetOptionsList = document.getElementById('target-options-list');
  const targetSearchInput = targetSelectContainer.querySelector('.dropdown-search');

  const sourceTextArea = document.getElementById('source-text-area');
  const targetTextArea = document.getElementById('target-text-area');
  const charCounter = document.getElementById('char-counter');
  const clearTextBtn = document.getElementById('clear-text-btn');
  const loadingOverlay = document.getElementById('loading-overlay');
  const providerBadge = document.getElementById('provider-badge');

  const voiceInputBtn = document.getElementById('voice-input-btn');
  const sourceSpeakBtn = document.getElementById('source-speak-btn');
  const targetSpeakBtn = document.getElementById('target-speak-btn');
  const swapLanguagesBtn = document.getElementById('swap-languages-btn');
  const copyClipboardBtn = document.getElementById('copy-clipboard-btn');
  const starTranslationBtn = document.getElementById('star-translation-btn');

  const notificationToast = document.getElementById('notification-toast');
  const toastMessage = document.getElementById('toast-message');
  const toastCloseBtn = document.getElementById('toast-close-btn');

  // Application State
  let languagesList = [];
  let currentSourceLanguage = 'auto';
  let currentTargetLanguage = 'es';
  let isTranslating = false;
  let speechRecognition = null;
  let isListeningInstance = false;
  let translationHistory = JSON.parse(localStorage.getItem('aether_translate_history') || '[]');

  // --- Initial Setup ---
  initTheme();
  fetchLanguages();
  renderHistory();

  // --- Theme Controller ---
  function initTheme() {
    const savedTheme = localStorage.getItem('aether_theme') || 'dark';
    htmlElement.setAttribute('data-theme', savedTheme);
  }

  themeToggleBtn.addEventListener('click', () => {
    const currentTheme = htmlElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    htmlElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('aether_theme', newTheme);
  });

  // --- Toggle Drawer Sidebar ---
  historyToggleBtn.addEventListener('click', () => {
    historySidebar.classList.toggle('open');
  });

  closeSidebarBtn.addEventListener('click', () => {
    historySidebar.classList.remove('open');
  });

  // Close sidebar on outer click
  document.addEventListener('click', (e) => {
    if (!historySidebar.contains(e.target) && !historyToggleBtn.contains(e.target)) {
      historySidebar.classList.remove('open');
    }
  });

  // --- Fetch Languages & Setup Dropdowns ---
  async function fetchLanguages() {
    try {
      const response = await fetch('/api/languages');
      if (!response.ok) throw new Error('Failed to retrieve supported languages.');
      languagesList = await response.json();
      
      populateDropdowns();
    } catch (error) {
      showToast(`Error initializing languages: ${error.message}`);
    }
  }

  function populateDropdowns() {
    // Clear lists
    sourceOptionsList.innerHTML = '';
    targetOptionsList.innerHTML = '';

    languagesList.forEach(lang => {
      // Source languages (Includes Auto Detect)
      const sourceLi = createOptionElement(lang, true);
      sourceOptionsList.appendChild(sourceLi);

      // Target languages (Excludes Auto Detect)
      if (lang.code !== 'auto') {
        const targetLi = createOptionElement(lang, false);
        targetOptionsList.appendChild(targetLi);
      }
    });

    // Update triggers visual
    updateDropdownTriggers();
  }

  function createOptionElement(lang, isSource) {
    const li = document.createElement('li');
    li.className = 'custom-option';
    li.dataset.code = lang.code;
    li.textContent = lang.name;

    // Set initial selected state
    const currentCode = isSource ? currentSourceLanguage : currentTargetLanguage;
    if (lang.code === currentCode) {
      li.classList.add('selected');
    }

    li.addEventListener('click', () => {
      if (isSource) {
        currentSourceLanguage = lang.code;
        sourceSelectContainer.classList.remove('open');
      } else {
        currentTargetLanguage = lang.code;
        targetSelectContainer.classList.remove('open');
      }
      
      // Update selected classes
      const container = isSource ? sourceOptionsList : targetOptionsList;
      container.querySelectorAll('.custom-option').forEach(el => el.classList.remove('selected'));
      li.classList.add('selected');

      updateDropdownTriggers();
      
      // Auto-trigger translation if there is source text
      if (sourceTextArea.value.trim()) {
        triggerTranslation();
      }
    });

    return li;
  }

  function updateDropdownTriggers() {
    const sourceLang = languagesList.find(l => l.code === currentSourceLanguage);
    const targetLang = languagesList.find(l => l.code === currentTargetLanguage);

    if (sourceLang) {
      sourceSelectTrigger.querySelector('.selected-value').textContent = sourceLang.name;
    }
    if (targetLang) {
      targetSelectTrigger.querySelector('.selected-value').textContent = targetLang.name;
    }
  }

  // Handle open/close dropdown events
  sourceSelectTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    targetSelectContainer.classList.remove('open');
    sourceSelectContainer.classList.toggle('open');
    if (sourceSelectContainer.classList.contains('open')) {
      sourceSearchInput.value = '';
      filterOptions(sourceOptionsList, '');
      sourceSearchInput.focus();
    }
  });

  targetSelectTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    sourceSelectContainer.classList.remove('open');
    targetSelectContainer.classList.toggle('open');
    if (targetSelectContainer.classList.contains('open')) {
      targetSearchInput.value = '';
      filterOptions(targetOptionsList, '');
      targetSearchInput.focus();
    }
  });

  // Close dropdowns when clicking outside
  document.addEventListener('click', () => {
    sourceSelectContainer.classList.remove('open');
    targetSelectContainer.classList.remove('open');
  });

  // Filter dropdown items by search term
  function filterOptions(optionsList, query) {
    const items = optionsList.querySelectorAll('.custom-option');
    const q = query.toLowerCase().trim();

    items.forEach(item => {
      const text = item.textContent.toLowerCase();
      if (text.includes(q)) {
        item.style.display = 'block';
      } else {
        item.style.display = 'none';
      }
    });
  }

  sourceSearchInput.addEventListener('input', (e) => {
    filterOptions(sourceOptionsList, e.target.value);
  });

  targetSearchInput.addEventListener('input', (e) => {
    filterOptions(targetOptionsList, e.target.value);
  });

  // Avoid closing when clicking inside options box search
  sourceSelectContainer.querySelector('.custom-select-options-box').addEventListener('click', (e) => {
    e.stopPropagation();
  });
  targetSelectContainer.querySelector('.custom-select-options-box').addEventListener('click', (e) => {
    e.stopPropagation();
  });


  // --- Input Text Handling ---
  sourceTextArea.addEventListener('input', () => {
    const text = sourceTextArea.value;
    charCounter.textContent = `${text.length} / 5000`;

    // Manage clear button
    if (text.length > 0) {
      clearTextBtn.classList.remove('hidden');
    } else {
      clearTextBtn.classList.add('hidden');
      targetTextArea.value = '';
      starTranslationBtn.classList.remove('active');
    }
  });

  clearTextBtn.addEventListener('click', () => {
    sourceTextArea.value = '';
    targetTextArea.value = '';
    charCounter.textContent = '0 / 5000';
    clearTextBtn.classList.add('hidden');
    starTranslationBtn.classList.remove('active');
    sourceTextArea.focus();
  });


  // --- Translate API Core Call ---
  async function triggerTranslation() {
    const text = sourceTextArea.value.trim();
    if (!text) {
      return;
    }

    isTranslating = true;
    loadingOverlay.classList.add('active');
    starTranslationBtn.classList.remove('active');

    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          from: currentSourceLanguage,
          to: currentTargetLanguage
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.details || result.error || 'Translation request failed.');
      }

      targetTextArea.value = result.translatedText;
      
      // Update provider badge with formatting
      let providerName = 'Free API';
      if (result.provider === 'google') providerName = 'Google Translate';
      if (result.provider === 'azure') providerName = 'Azure Translator';
      providerBadge.textContent = providerName;

      // Check if translation is already starred
      checkStarredStatus(text, result.translatedText);

    } catch (error) {
      console.error(error);
      showToast(`Translation Failed: ${error.message}`);
      targetTextArea.value = '';
    } finally {
      isTranslating = false;
      loadingOverlay.classList.remove('active');
    }
  }

  // Translate Action button click
  document.getElementById('translate-action-btn').addEventListener('click', triggerTranslation);

  // Ctrl+Enter or Cmd+Enter to translate
  sourceTextArea.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      triggerTranslation();
    }
  });


  // --- Swap Languages ---
  swapLanguagesBtn.addEventListener('click', () => {
    // Target can't be auto-detect
    if (currentSourceLanguage === 'auto') {
      showToast('Cannot swap: Select a source language instead of "Auto Detect" first.');
      return;
    }

    const tempCode = currentSourceLanguage;
    currentSourceLanguage = currentTargetLanguage;
    currentTargetLanguage = tempCode;

    // Swap text areas if translation exists
    const sourceText = sourceTextArea.value;
    const targetText = targetTextArea.value;

    sourceTextArea.value = targetText;
    targetTextArea.value = sourceText;

    charCounter.textContent = `${sourceTextArea.value.length} / 5000`;
    if (sourceTextArea.value.length > 0) {
      clearTextBtn.classList.remove('hidden');
    } else {
      clearTextBtn.classList.add('hidden');
    }

    // Refresh option lists
    populateDropdowns();

    // Trigger translate if new source text exists
    if (sourceTextArea.value.trim()) {
      triggerTranslation();
    }
  });


  // --- Speech synthesis (Text-to-Speech) ---
  function readAloud(text, langCode) {
    if (!text || !text.trim()) return;
    
    // Stop any active speech synthesis
    window.speechSynthesis.cancel();

    // Fix 'auto' code for voice matching
    const voiceLang = langCode === 'auto' ? 'en-US' : langCode;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voiceLang;

    // Try to find matching voice on system
    const voices = window.speechSynthesis.getVoices();
    const matchingVoice = voices.find(voice => voice.lang.startsWith(voiceLang));
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }

    window.speechSynthesis.speak(utterance);
  }

  // Load voices dynamically (Web Speech API quirk for Chrome/Firefox)
  if (typeof window.speechSynthesis !== 'undefined' && window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = () => {};
  }

  sourceSpeakBtn.addEventListener('click', () => {
    readAloud(sourceTextArea.value, currentSourceLanguage);
  });

  targetSpeakBtn.addEventListener('click', () => {
    readAloud(targetTextArea.value, currentTargetLanguage);
  });


  // --- Speech recognition (Speech-to-Text / Voice Typing) ---
  function initSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      voiceInputBtn.style.display = 'none'; // Hide if completely unsupported
      return;
    }

    speechRecognition = new SpeechRecognition();
    speechRecognition.continuous = false;
    speechRecognition.interimResults = false;

    speechRecognition.onstart = () => {
      isListeningInstance = true;
      voiceInputBtn.classList.add('recording');
    };

    speechRecognition.onend = () => {
      isListeningInstance = false;
      voiceInputBtn.classList.remove('recording');
    };

    speechRecognition.onerror = (event) => {
      console.error(event.error);
      voiceInputBtn.classList.remove('recording');
      isListeningInstance = false;
      if (event.error === 'not-allowed') {
        showToast('Microphone access denied. Please grant permission in browser settings.');
      } else {
        showToast(`Voice typing error: ${event.error}`);
      }
    };

    speechRecognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      
      // Insert transcript at cursor position or append
      const startPos = sourceTextArea.selectionStart;
      const endPos = sourceTextArea.selectionEnd;
      const originalText = sourceTextArea.value;
      
      sourceTextArea.value = originalText.substring(0, startPos) + transcript + originalText.substring(endPos);
      
      // Update counters & events
      sourceTextArea.dispatchEvent(new Event('input'));
      
      // Auto-focus and highlight change
      sourceTextArea.focus();
      sourceTextArea.setSelectionRange(startPos + transcript.length, startPos + transcript.length);
    };
  }

  // Setup speech recognition
  initSpeechRecognition();

  voiceInputBtn.addEventListener('click', () => {
    if (!speechRecognition) {
      showToast('Speech recognition is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    if (isListeningInstance) {
      speechRecognition.stop();
    } else {
      // Set language to recognize based on source selector
      speechRecognition.lang = currentSourceLanguage === 'auto' ? 'en-US' : currentSourceLanguage;
      speechRecognition.start();
    }
  });


  // --- Copy to Clipboard ---
  copyClipboardBtn.addEventListener('click', async () => {
    const text = targetTextArea.value.trim();
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      
      // Toggle icon transitions
      const copyIcon = copyClipboardBtn.querySelector('.copy-icon');
      const checkIcon = copyClipboardBtn.querySelector('.check-icon');
      
      copyIcon.classList.add('hidden');
      checkIcon.classList.remove('hidden');
      copyClipboardBtn.classList.add('tooltip-visible');

      setTimeout(() => {
        copyIcon.classList.remove('hidden');
        checkIcon.classList.add('hidden');
        copyClipboardBtn.classList.remove('tooltip-visible');
      }, 2000);

    } catch (err) {
      showToast('Failed to copy to clipboard.');
    }
  });


  // --- History Drawer & Favorites Logic ---
  starTranslationBtn.addEventListener('click', () => {
    const sourceText = sourceTextArea.value.trim();
    const targetText = targetTextArea.value.trim();

    if (!sourceText || !targetText) return;

    // Check if already starred
    const index = translationHistory.findIndex(
      item => item.sourceText === sourceText && item.targetText === targetText
    );

    if (index > -1) {
      // Unstar
      translationHistory.splice(index, 1);
      starTranslationBtn.classList.remove('active');
    } else {
      // Star new
      const newItem = {
        id: Date.now(),
        from: currentSourceLanguage,
        to: currentTargetLanguage,
        sourceText,
        targetText
      };
      translationHistory.unshift(newItem);
      starTranslationBtn.classList.add('active');
      
      // Proactively open history drawer briefly to show feedback
      historySidebar.classList.add('open');
    }

    localStorage.setItem('aether_translate_history', JSON.stringify(translationHistory));
    renderHistory();
  });

  function checkStarredStatus(src, trg) {
    const exists = translationHistory.some(
      item => item.sourceText === src && item.targetText === trg
    );
    if (exists) {
      starTranslationBtn.classList.add('active');
    } else {
      starTranslationBtn.classList.remove('active');
    }
  }

  function renderHistory() {
    historyItemsList.innerHTML = '';

    if (translationHistory.length === 0) {
      const placeholder = document.createElement('li');
      placeholder.className = 'empty-history-placeholder';
      placeholder.textContent = 'No history items saved. Tap the star icon to save favorite translations.';
      historyItemsList.appendChild(placeholder);
      return;
    }

    translationHistory.forEach(item => {
      const li = document.createElement('li');
      li.className = 'history-item';
      li.dataset.id = item.id;

      // Setup click to reload this history item
      li.addEventListener('click', (e) => {
        // Ignore if clicking the delete button
        if (e.target.closest('.delete-history-item-btn')) return;

        sourceTextArea.value = item.sourceText;
        targetTextArea.value = item.targetText;
        currentSourceLanguage = item.from;
        currentTargetLanguage = item.to;
        
        charCounter.textContent = `${item.sourceText.length} / 5000`;
        clearTextBtn.classList.remove('hidden');
        starTranslationBtn.classList.add('active');

        populateDropdowns();
        historySidebar.classList.remove('open');
      });

      const langsDiv = document.createElement('div');
      langsDiv.className = 'history-item-langs';
      
      const fromName = languagesList.find(l => l.code === item.from)?.name || item.from.toUpperCase();
      const toName = languagesList.find(l => l.code === item.to)?.name || item.to.toUpperCase();
      
      langsDiv.innerHTML = `
        <span>${fromName}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 12h14M12 5l7 7-7 7"/>
        </svg>
        <span>${toName}</span>
      `;

      const sourceDiv = document.createElement('div');
      sourceDiv.className = 'history-item-source';
      sourceDiv.textContent = item.sourceText;

      const targetDiv = document.createElement('div');
      targetDiv.className = 'history-item-target';
      targetDiv.textContent = item.targetText;

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'delete-history-item-btn';
      deleteBtn.setAttribute('aria-label', 'Delete item');
      deleteBtn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6"/>
        </svg>
      `;

      deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteHistoryItem(item.id);
      });

      li.appendChild(langsDiv);
      li.appendChild(sourceDiv);
      li.appendChild(targetDiv);
      li.appendChild(deleteBtn);
      historyItemsList.appendChild(li);
    });
  }

  function deleteHistoryItem(id) {
    translationHistory = translationHistory.filter(item => item.id !== id);
    localStorage.setItem('aether_translate_history', JSON.stringify(translationHistory));
    
    // Check if the currently displayed item was the deleted one and remove star
    const curSource = sourceTextArea.value.trim();
    const curTarget = targetTextArea.value.trim();
    checkStarredStatus(curSource, curTarget);

    renderHistory();
  }

  clearHistoryBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to clear all translation history?')) {
      translationHistory = [];
      localStorage.removeItem('aether_translate_history');
      starTranslationBtn.classList.remove('active');
      renderHistory();
    }
  });


  // --- Toast Notification Controller ---
  let toastTimeout;
  function showToast(message) {
    toastMessage.textContent = message;
    notificationToast.classList.add('show');
    
    // Auto clear after 6 seconds
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      notificationToast.classList.remove('show');
    }, 6000);
  }

  toastCloseBtn.addEventListener('click', () => {
    notificationToast.classList.remove('show');
  });
});
