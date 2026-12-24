import type { ExtensionIngestInput } from '@shoplens/shared';

interface ExtensionSettings {
  apiUrl: string;
  apiKey: string;
}

const DEFAULT_API_URL = 'http://localhost:4000/api/v1';

chrome.action.onClicked.addListener(async (tab) => {
  if (tab.windowId !== undefined) {
    await chrome.sidePanel.open({ windowId: tab.windowId });
  }
});

async function getSettings(): Promise<ExtensionSettings> {
  const stored = await chrome.storage.local.get(['apiUrl', 'apiKey']);
  return {
    apiUrl: (stored.apiUrl as string) || DEFAULT_API_URL,
    apiKey: (stored.apiKey as string) || '',
  };
}

async function sendToActiveTab(
  messageType: 'EXTRACT_PRODUCT_DATA' | 'EXTRACT_STORE_CARDS' | 'EXTRACT_PAGE_EXTRAS',
) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url) {
    return { ok: false, error: 'Aktif sekme bulunamadı.' };
  }
  if (!/^https?:\/\//i.test(tab.url)) {
    return {
      ok: false,
      error:
        'Lütfen bir pazaryeri (Trendyol, Hepsiburada, N11, Amazon, Etsy) veya e-ticaret ürün sayfası açın.',
    };
  }

  try {
    return await chrome.tabs.sendMessage(tab.id, { type: messageType });
  } catch {
    // On custom e-commerce sites (Shopify, ikas, Ticimax, WooCommerce), inject content.js on-demand via activeTab
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js'],
      });
      return await chrome.tabs.sendMessage(tab.id, { type: messageType });
    } catch {
      return {
        ok: false,
        error:
          'Bu sayfaya erişim izni alınamadı. Sayfayı yenileyip eklenti ikonuna tekrar tıklayın.',
      };
    }
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'EXTRACT_ACTIVE_TAB') {
    sendToActiveTab('EXTRACT_PRODUCT_DATA').then(sendResponse);
    return true;
  }

  if (message?.type === 'SCAN_ACTIVE_STORE_TAB') {
    sendToActiveTab('EXTRACT_STORE_CARDS').then(sendResponse);
    return true;
  }

  if (message?.type === 'GET_ACTIVE_PAGE_EXTRAS') {
    sendToActiveTab('EXTRACT_PAGE_EXTRAS').then(sendResponse);
    return true;
  }

  if (message?.type === 'BATCH_AUDIT_URL') {
    (async () => {
      const targetUrl = String(message.url || '').trim();
      if (!/^https?:\/\//i.test(targetUrl)) {
        sendResponse({ ok: false, error: 'Geçersiz URL' });
        return;
      }
      let createdTabId: number | undefined;
      try {
        const tab = await chrome.tabs.create({ url: targetUrl, active: false });
        createdTabId = tab.id;
        if (!createdTabId) {
          sendResponse({ ok: false, error: 'Sekme açılamadı' });
          return;
        }
        // Wait until tab finishes loading (max 15s), handling already-complete cached tabs immediately
        await new Promise<void>((resolve) => {
          let done = false;
          const finish = () => {
            if (done) return;
            done = true;
            chrome.tabs.onUpdated.removeListener(onUpdated);
            clearTimeout(timer);
            resolve();
          };
          const onUpdated = (tabId: number, info: chrome.tabs.TabChangeInfo) => {
            if (tabId === createdTabId && info.status === 'complete') finish();
          };
          const timer = setTimeout(finish, 15000);
          chrome.tabs.onUpdated.addListener(onUpdated);
          chrome.tabs.get(createdTabId!, (current) => {
            if (current?.status === 'complete') finish();
          });
        });
        // Give SPA frameworks a brief settle window
        await new Promise((r) => setTimeout(r, 900));

        let res: unknown;
        try {
          res = await chrome.tabs.sendMessage(createdTabId, { type: 'EXTRACT_PRODUCT_DATA' });
        } catch {
          await chrome.scripting.executeScript({
            target: { tabId: createdTabId },
            files: ['content.js'],
          });
          res = await chrome.tabs.sendMessage(createdTabId, { type: 'EXTRACT_PRODUCT_DATA' });
        }
        sendResponse(res ?? { ok: false, error: 'Veri okunamadı' });
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : 'Toplu denetim hatası',
        });
      } finally {
        if (createdTabId !== undefined) {
          try {
            await chrome.tabs.remove(createdTabId);
          } catch {
            // ignore if user already closed it
          }
        }
      }
    })();
    return true;
  }

  if (message?.type === 'SEND_AUDIT_TO_API') {
    (async () => {
      try {
        const settings = await getSettings();
        if (!settings.apiKey) {
          sendResponse({ ok: false, code: 'NO_API_KEY' });
          return;
        }

        const payload = message.payload as ExtensionIngestInput;
        const res = await fetch(`${settings.apiUrl}/audits/extension-ingest`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': settings.apiKey,
          },
          body: JSON.stringify(payload),
        });

        const data = await res.json().catch(() => null);
        if (!res.ok) {
          sendResponse({
            ok: false,
            error: data?.message || `API hatası (HTTP ${res.status})`,
          });
          return;
        }

        sendResponse({ ok: true, data });
      } catch {
        sendResponse({
          ok: false,
          code: 'NETWORK_ERROR',
          error: 'Bulut API sunucusuna ulaşılamadı.',
        });
      }
    })();
    return true;
  }

  return false;
});
