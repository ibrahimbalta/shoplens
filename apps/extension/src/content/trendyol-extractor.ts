import {
  extractProductFromDocument,
  extractStoreListingCardsFromDocument,
  type StoreCardSummary,
} from './marketplace-extractor';

export type { StoreCardSummary };

export function extractTrendyolProductFromDocument(doc: Document, pageUrl: string) {
  return extractProductFromDocument(doc, pageUrl);
}

export function extractTrendyolStoreListingCards(doc: Document, pageUrl = 'https://www.trendyol.com/') {
  return extractStoreListingCardsFromDocument(doc, pageUrl);
}
