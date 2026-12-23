import {
  extractPageExtrasFromDocument,
  extractProductFromDocument,
  extractStoreListingCardsFromDocument,
} from './marketplace-extractor';

const GLOBAL_GUARD = '__iadekalkanContentScriptLoaded';
const win = window as unknown as Record<string, boolean>;

/**
 * Salt-okunur Content Script (Trendyol, Hepsiburada, N11, Amazon TR ve Özel Siteler).
 * Satıcı tetiklemesiyle sayfa verisini okur; sayfa DOM'unu asla değiştirmez.
 */
if (!win[GLOBAL_GUARD]) {
  win[GLOBAL_GUARD] = true;

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === 'EXTRACT_PRODUCT_DATA') {
      try {
        const payload = extractProductFromDocument(document, window.location.href);
        const extras = extractPageExtrasFromDocument(document, window.location.href);
        sendResponse({ ok: true, data: payload, extras });
      } catch (err) {
        sendResponse({
          ok: false,
          error:
            err instanceof Error
              ? `Sayfa verisi okunurken beklenmedik bir hata oluştu: ${err.message}`
              : 'Sayfa verisi okunamadı.',
        });
      }
      return true;
    }

    if (message?.type === 'EXTRACT_PAGE_EXTRAS') {
      try {
        const extras = extractPageExtrasFromDocument(document, window.location.href);
        sendResponse({ ok: true, data: extras });
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : 'Sayfa ek verileri okunamadı.',
        });
      }
      return true;
    }

    if (message?.type === 'EXTRACT_STORE_CARDS') {
      try {
        const cards = extractStoreListingCardsFromDocument(document, window.location.href);
        sendResponse({
          ok: true,
          data: {
            pageUrl: window.location.href,
            cards,
          },
        });
      } catch (err) {
        sendResponse({
          ok: false,
          error:
            err instanceof Error
              ? `Mağaza ürünleri okunamadı: ${err.message}`
              : 'Mağaza ürünleri okunamadı.',
        });
      }
      return true;
    }

    return false;
  });
}
