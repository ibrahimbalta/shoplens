import { useEffect, useRef, useState } from 'react';
import {
  AUDIT_CATEGORY_LABELS,
  calculateQualityScore,
  generateCopyReadyFix,
  generateFaqParagraphFromQuestions,
  generateImprovedListingDraft,
  generateSeoSalesPackage,
  parseTrendyolUrl,
  runDeterministicAuditRules,
  type AuditFindingOutput,
  type ExtensionIngestInput,
  type ImprovedListingDraft,
  type MarketplaceType,
  type ReviewInsightSummary,
  type SeoSalesPackage,
} from '@shoplens/shared';
import { QualityScoreBadge, SeverityBadge } from '@shoplens/ui';
import {
  Calculator,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  GitCompare,
  History,
  Image as ImageIcon,
  KeyRound,
  Lock,
  MessageSquareText,
  ScanSearch,
  Settings,
  Sparkles,
  Store,
  Bookmark,
  BookmarkCheck,
  Package,
  Play,
  Square,
  Trash2,
} from 'lucide-react';
import type {
  ImageResolutionAudit,
  PageExtrasPayload,
  StoreCardSummary,
} from '../content/marketplace-extractor';
import {
  BYOK_MODELS,
  BYOK_PROVIDER_LABELS,
  getDefaultModel,
  runByokCompareAdvice,
  runByokCustomerReply,
  runByokExportTranslate,
  runByokProductAudit,
  runByokReviewFaq,
  runByokVisionImageAudit,
  sanitizeApiKey,
  testByokConnection,
  type AiMode,
  type ByokProvider,
  type ExportTranslationResult,
  type VisionAuditResult,
} from './byok-ai';
import { downloadCsvFile, slugifyFilename } from './csv-export';
import {
  DAILY_USAGE_STORAGE_KEY,
  FREE_DAILY_AUDIT_LIMIT,
  LICENSE_STORAGE_KEY,
  SHOPLENS_PRICING_URL,
  activateLicense,
  getEffectiveDailyCount,
  getOrCreateDeviceId,
  getPlanDisplayLabel,
  getTodayKey,
  hasProAccess,
  isLicenseCacheStale,
  saveStoredLicense,
  verifyLicense,
  type DailyAuditUsage,
  type StoredLicenseState,
} from './license';
import {
  generateAmazonListingKit,
  generateEtsyTags,
} from './marketplace-growth';
import { analyzeEtsySeoDeep, isEtsyUrl } from './etsy-seo-guard';
import { openBrandedPdfReport } from './pdf-report';
import {
  computePriceDelta,
  loadPriceHistory,
  normalizeProductUrlKey,
  recordPriceSnapshot,
  savePriceHistory,
  type PriceDelta,
} from './price-tracker';
import {
  CARRIER_PRESETS,
  calculateDesiShipping,
  generatePackageInsertCard,
  getWatchlistChangePct,
  loadWatchlist,
  openPrintableInsertCard,
  parseBatchUrls,
  removeWatchlistItem,
  saveWatchlist,
  upsertWatchlistItem,
  type CarrierPresetId,
  type WatchlistItem,
} from './v16-tools';
import {
  analyzeSearchOpportunity,
  buildImageShotChecklist,
  calculateCampaignDiscount,
  generateCustomerReplyLocal,
  loadCostProfiles,
  removeCostProfile,
  saveCostProfiles,
  upsertCostProfile,
  type SavedCostProfile,
} from './v17-tools';
import {
  buildComplaintPareto,
  calculateAdMetrics,
  calculateCashflowWorkingCapital,
  calculateStockReorder,
  checkRestrictedHealthClaims,
  comparePriceTiers,
} from './v18-tools';
import {
  tr,
  translateAuditCategory,
  translateCheckupStatus,
  translateImageNote,
  translateModeNote,
  translatePlanBadge,
  translateSectorLabel,
} from './i18n';

const MARKETPLACE_DISPLAY_LABELS: Record<MarketplaceType, string> = {
  TRENDYOL: 'Trendyol',
  HEPSIBURADA: 'Hepsiburada',
  N11: 'N11',
  AMAZON_TR: 'Amazon',
  ETSY: 'Etsy',
  CUSTOM: 'Özel Mağaza',
};

function formatCurrencyLabel(code?: string): string {
  const norm = (code || 'TRY').toUpperCase();
  if (norm === 'TRY') return 'TL';
  if (norm === 'USD') return '$';
  if (norm === 'EUR') return '€';
  if (norm === 'GBP') return '£';
  return norm;
}

interface LocalHistoryItem {
  id: string;
  title: string;
  score: number;
  seoScore: number;
  findingCount: number;
  auditedAt: string;
  mode: 'LOCAL' | 'BYOK' | 'CLOUD';
}

interface CompareSnapshot {
  title: string;
  marketplace: MarketplaceType;
  qualityScore: number;
  seoScore: number;
  priceTry: number | null;
  currency?: string;
  imageCount: number;
  imageUrls?: string[];
  sector?: string;
  descLength: number;
  findingCount: number;
}

type MainTab = 'audit' | 'profit' | 'reviews' | 'store' | 'compare' | 'history' | 'settings';

export function App() {
  const [tab, setTab] = useState<MainTab>('audit');
  const [apiUrl, setApiUrl] = useState('http://localhost:4000/api/v1');
  const [apiKey, setApiKey] = useState('');
  const [aiMode, setAiMode] = useState<AiMode>('local');
  const [byokProvider, setByokProvider] = useState<ByokProvider>('gemini');
  const [byokApiKey, setByokApiKey] = useState('');
  const [byokModel, setByokModel] = useState<string>(getDefaultModel('gemini'));
  const [showByokKey, setShowByokKey] = useState(false);
  const [testingByok, setTestingByok] = useState(false);
  const [byokTestResult, setByokTestResult] = useState<{ ok: boolean; message: string } | null>(
    null,
  );
  const [savedNotice, setSavedNotice] = useState(false);

  // License & Free daily limit state
  const [license, setLicense] = useState<StoredLicenseState | null>(null);
  const [licenseCodeInput, setLicenseCodeInput] = useState('');
  const [licenseBusy, setLicenseBusy] = useState(false);
  const [licenseNotice, setLicenseNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const [dailyUsage, setDailyUsage] = useState<DailyAuditUsage>({
    date: getTodayKey(),
    count: 0,
  });

  const isPro = hasProAccess(license);
  const planBadgeLabel = getPlanDisplayLabel(license);
  const usedToday = getEffectiveDailyCount(dailyUsage);
  const remainingFreeAudits = Math.max(0, FREE_DAILY_AUDIT_LIMIT - usedToday);

  // Single product audit state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modeNote, setModeNote] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [extracted, setExtracted] = useState<ExtensionIngestInput | null>(null);
  const [pageExtras, setPageExtras] = useState<PageExtrasPayload | null>(null);
  const [manualTitle, setManualTitle] = useState('');
  const [manualDesc, setManualDesc] = useState('');
  const [score, setScore] = useState<number | null>(null);
  const [disclaimer, setDisclaimer] = useState<string | null>(null);
  const [findings, setFindings] = useState<
    (AuditFindingOutput & { copyText: string; isAi?: boolean })[]
  >([]);
  const [improvedDraft, setImprovedDraft] = useState<ImprovedListingDraft | null>(null);
  const [seoPkg, setSeoPkg] = useState<SeoSalesPackage | null>(null);
  const [auditSubTab, setAuditSubTab] = useState<'checkup' | 'risk' | 'seo' | 'images' | 'market'>('checkup');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Module 1: Profit & Return Cost Calculator
  const [salePrice, setSalePrice] = useState<number>(699);
  const [unitCost, setUnitCost] = useState<number>(280);
  const [commissionPct, setCommissionPct] = useState<number>(21);
  const [shippingCost, setShippingCost] = useState<number>(65);
  const [returnCost, setReturnCost] = useState<number>(115);
  const [vatPct, setVatPct] = useState<number>(20);
  const [returnRatePct, setReturnRatePct] = useState<number>(12);
  const [adSpendPct, setAdSpendPct] = useState<number>(8);
  const [serviceFeeTry, setServiceFeeTry] = useState<number>(8.99);
  const [withholdingPct, setWithholdingPct] = useState<number>(1);
  const [targetMarginPct, setTargetMarginPct] = useState<number>(25);
  const [usdTryRate, setUsdTryRate] = useState<number>(38);
  const [eurTryRate, setEurTryRate] = useState<number>(41);

  // Growth v1.5: Language (TR/EN), White-Label Agency Name, Local Price History Delta
  const [lang, setLang] = useState<'tr' | 'en'>('tr');
  const [agencyName, setAgencyName] = useState<string>('');
  const [priceDelta, setPriceDelta] = useState<PriceDelta | null>(null);

  // Module 3: Vision AI Image Audit
  const [visionLoading, setVisionLoading] = useState(false);
  const [visionResult, setVisionResult] = useState<VisionAuditResult | null>(null);
  const [visionError, setVisionError] = useState<string | null>(null);

  // Module 2: Reviews & Q&A Miner
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewsInput, setReviewsInput] = useState('');
  const [extractedReviewCount, setExtractedReviewCount] = useState<number | null>(null);
  const [faqResult, setFaqResult] = useState<{
    detectedTopics: string[];
    faqParagraph: string;
    insights?: ReviewInsightSummary;
  } | null>(null);

  // Store page scan state
  const [storeScanning, setStoreScanning] = useState(false);
  const [storeUrlInfo, setStoreUrlInfo] = useState<string | null>(null);
  const [storeCurrency, setStoreCurrency] = useState<string>('TRY');
  const [storeCards, setStoreCards] = useState<
    (StoreCardSummary & { quickScore: number; issue: string | null })[]
  >([]);

  // Module 4: Competitor Compare
  const [compareA, setCompareA] = useState<CompareSnapshot | null>(null);
  const [compareB, setCompareB] = useState<CompareSnapshot | null>(null);
  const [compareAiLoading, setCompareAiLoading] = useState(false);
  const [compareAdvice, setCompareAdvice] = useState<{
    headline: string;
    actions: string[];
    usedModel: string;
  } | null>(null);

  // Local history state
  const [history, setHistory] = useState<LocalHistoryItem[]>([]);

  // v1.6 Desi & Shipping estimator
  const [desiL, setDesiL] = useState(25);
  const [desiW, setDesiW] = useState(20);
  const [desiH, setDesiH] = useState(10);
  const [desiKg, setDesiKg] = useState(0.5);
  const [desiCarrier, setDesiCarrier] = useState<CarrierPresetId>('trendyol_express');

  // v1.6 Competitor Watchlist
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);

  // v1.6 Agency / Team Batch URL Audit Queue
  const [batchInput, setBatchInput] = useState('');
  const [batchRunning, setBatchRunning] = useState(false);
  const batchCancelRef = useRef(false);
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number; current: string } | null>(null);
  const [etsySafeSkip, setEtsySafeSkip] = useState(true);

  // v1.7 Campaign Discount Simulator & Saved Cost Profiles
  const [campaignPct, setCampaignPct] = useState(15);
  const [costProfiles, setCostProfiles] = useState<SavedCostProfile[]>([]);
  const [profileNameInput, setProfileNameInput] = useState('');

  // v1.7 Export Translator (TR -> EN Etsy/Amazon)
  const [exportAiLoading, setExportAiLoading] = useState(false);
  const [exportResult, setExportResult] = useState<ExportTranslationResult | null>(null);

  // v1.7 Single Customer Question Reply Generator
  const [singleQuestion, setSingleQuestion] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyModel, setReplyModel] = useState<string | null>(null);

  // v1.8 Mission-Critical Seller Protection States
  const [convRatePct, setConvRatePct] = useState(2.5);
  const [tierPriceB, setTierPriceB] = useState(549);
  const [tierShippingB, setTierShippingB] = useState(85);
  const [monthlyUnits, setMonthlyUnits] = useState(200);
  const [payoutDays, setPayoutDays] = useState(21);
  const [currentStock, setCurrentStock] = useState(120);
  const [dailySales, setDailySales] = useState(6);
  const [leadTimeDays, setLeadTimeDays] = useState(10);
  const [batchResults, setBatchResults] = useState<
    { url: string; title: string; qualityScore: number | null; seoScore: number | null; findingCount: number; error?: string }[]
  >([]);

  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      chrome.storage.local.get(
        [
          'apiUrl',
          'apiKey',
          'aiMode',
          'byokProvider',
          'byokApiKey',
          'byokModel',
          'auditHistory',
          'compareA',
          'compareB',
          LICENSE_STORAGE_KEY,
          DAILY_USAGE_STORAGE_KEY,
          'shoplensLang',
          'shoplensAgencyName',
          'shoplensUsdTryRate',
          'shoplensEurTryRate',
        ],
        (res) => {
          if (typeof res.apiUrl === 'string') setApiUrl(res.apiUrl);
          if (res.shoplensLang === 'tr' || res.shoplensLang === 'en') setLang(res.shoplensLang);
          if (typeof res.shoplensAgencyName === 'string') setAgencyName(res.shoplensAgencyName);
          if (typeof res.shoplensUsdTryRate === 'number' && res.shoplensUsdTryRate > 0) {
            setUsdTryRate(res.shoplensUsdTryRate);
          }
          if (typeof res.shoplensEurTryRate === 'number' && res.shoplensEurTryRate > 0) {
            setEurTryRate(res.shoplensEurTryRate);
          }
          if (typeof res.apiKey === 'string') setApiKey(res.apiKey);
          if (res.aiMode === 'local' || res.aiMode === 'byok' || res.aiMode === 'cloud') {
            setAiMode(res.aiMode);
          } else if (typeof res.apiKey === 'string' && res.apiKey.trim()) {
            setAiMode('cloud');
          }
          if (res.byokProvider === 'gemini' || res.byokProvider === 'openai') {
            setByokProvider(res.byokProvider);
          }
          if (typeof res.byokApiKey === 'string') setByokApiKey(res.byokApiKey);
          if (typeof res.byokModel === 'string' && res.byokModel.trim()) {
            setByokModel(res.byokModel);
          }
          if (Array.isArray(res.auditHistory)) {
            setHistory(res.auditHistory as LocalHistoryItem[]);
          }
          void loadWatchlist().then((wl) => setWatchlist(wl));
          void loadCostProfiles().then((cp) => setCostProfiles(cp));
          if (res.compareA) setCompareA(res.compareA as CompareSnapshot);
          if (res.compareB) setCompareB(res.compareB as CompareSnapshot);
          if (res[DAILY_USAGE_STORAGE_KEY]) {
            const rawUsage = res[DAILY_USAGE_STORAGE_KEY] as DailyAuditUsage;
            setDailyUsage({
              date: getTodayKey(),
              count: getEffectiveDailyCount(rawUsage),
            });
          }
          if (res[LICENSE_STORAGE_KEY]) {
            const stored = res[LICENSE_STORAGE_KEY] as StoredLicenseState;
            setLicense(stored);
            if (stored.code) setLicenseCodeInput(stored.code);
            // Re-verify silently ONLY once every 7 days to keep Netlify credit usage near zero
            if (isLicenseCacheStale(stored)) {
              void (async () => {
                const deviceId = await getOrCreateDeviceId();
                const verified = await verifyLicense(stored, deviceId);
                if (verified.ok) {
                  setLicense(verified.license);
                  await saveStoredLicense(verified.license);
                } else if (verified.invalidated) {
                  setLicense(null);
                  await saveStoredLicense(null);
                  setLicenseNotice({ ok: false, message: verified.error });
                }
              })();
            }
          }
        },
      );
    }
  }, []);

  function recordFreeAuditUse() {
    if (isPro) return;
    const today = getTodayKey();
    const next: DailyAuditUsage = {
      date: today,
      count: getEffectiveDailyCount(dailyUsage, today) + 1,
    };
    setDailyUsage(next);
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      chrome.storage.local.set({ [DAILY_USAGE_STORAGE_KEY]: next });
    }
  }

  async function handleActivateLicense(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setLicenseBusy(true);
    setLicenseNotice(null);
    try {
      const deviceId = await getOrCreateDeviceId();
      const res = await activateLicense(licenseCodeInput, deviceId);
      if (res.ok) {
        setLicense(res.license);
        setLicenseCodeInput(res.license.code);
        await saveStoredLicense(res.license);
        setLicenseNotice({
          ok: true,
          message: `ShopLens ${res.license.plan === 'TEAM' ? 'Ekip' : 'Pro'} aktif! (${res.license.activeDevices}/${res.license.maxDevices} cihaz)`,
        });
        setError(null);
      } else {
        setLicenseNotice({ ok: false, message: res.error });
      }
    } finally {
      setLicenseBusy(false);
    }
  }

  async function handleVerifyLicenseNow() {
    if (!license) return;
    setLicenseBusy(true);
    setLicenseNotice(null);
    try {
      const deviceId = await getOrCreateDeviceId();
      const res = await verifyLicense(license, deviceId);
      if (res.ok) {
        setLicense(res.license);
        await saveStoredLicense(res.license);
        setLicenseNotice({
          ok: true,
          message: `Lisans doğrulandı (${res.license.activeDevices}/${res.license.maxDevices} cihaz).`,
        });
      } else if (res.invalidated) {
        setLicense(null);
        await saveStoredLicense(null);
        setLicenseNotice({ ok: false, message: res.error });
      } else {
        setLicenseNotice({ ok: false, message: res.error });
      }
    } finally {
      setLicenseBusy(false);
    }
  }

  async function handleRemoveLicense() {
    setLicense(null);
    setLicenseCodeInput('');
    await saveStoredLicense(null);
    setLicenseNotice({
      ok: true,
      message: 'Lisans bu tarayıcıdan kaldırıldı. Ücretsiz moda geçildi.',
    });
  }

  function requirePro(featureLabel: string): boolean {
    if (isPro) return true;
    setError(`${featureLabel} özelliği ShopLens Pro / Ekip paketinde aktiftir.`);
    setTab('settings');
    return false;
  }

  function copyWithFeedback(text: string, key: string) {
    navigator.clipboard.writeText(text).catch(() => undefined);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  }

  function pushHistory(item: LocalHistoryItem) {
    const next = [item, ...history].slice(0, 20);
    setHistory(next);
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      chrome.storage.local.set({ auditHistory: next });
    }
  }

  function clearHistory() {
    setHistory([]);
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      chrome.storage.local.set({ auditHistory: [] });
    }
  }

  function persistAiSettings(
    overrides: Partial<{
      apiUrl: string;
      apiKey: string;
      aiMode: AiMode;
      byokProvider: ByokProvider;
      byokApiKey: string;
      byokModel: string;
    }> = {},
    showNotice = false,
  ) {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
    const next = {
      apiUrl: (overrides.apiUrl ?? apiUrl).trim(),
      apiKey: (overrides.apiKey ?? apiKey).trim(),
      aiMode: overrides.aiMode ?? aiMode,
      byokProvider: overrides.byokProvider ?? byokProvider,
      byokApiKey: sanitizeApiKey(overrides.byokApiKey ?? byokApiKey),
      byokModel: overrides.byokModel ?? byokModel,
    };
    chrome.storage.local.set(next, () => {
      if (showNotice) {
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 2000);
      }
    });
  }

  function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    persistAiSettings({}, true);
  }

  async function handleTestByok() {
    setTestingByok(true);
    setByokTestResult(null);
    const cleanedKey = sanitizeApiKey(byokApiKey);
    if (cleanedKey !== byokApiKey) setByokApiKey(cleanedKey);
    try {
      const res = await testByokConnection({
        provider: byokProvider,
        apiKey: cleanedKey,
        model: byokModel,
      });
      if (res.ok) {
        persistAiSettings({ aiMode: 'byok', byokApiKey: cleanedKey }, true);
        setByokTestResult({
          ok: true,
          message: `${res.message} (Otomatik kaydedildi ✓)`,
        });
      } else {
        setByokTestResult(res);
      }
    } finally {
      setTestingByok(false);
    }
  }

  async function runAuditOnPayload(payload: ExtensionIngestInput, extras?: PageExtrasPayload) {
    setExtracted(payload);
    if (extras) {
      setPageExtras(extras);
      if (extras.priceTry && extras.priceTry > 0) {
        const curr = (extras.currency || 'TRY').toUpperCase();
        if (curr === 'USD' && usdTryRate > 0) {
          setSalePrice(Number((extras.priceTry * usdTryRate).toFixed(2)));
        } else if (curr === 'EUR' && eurTryRate > 0) {
          setSalePrice(Number((extras.priceTry * eurTryRate).toFixed(2)));
        } else {
          setSalePrice(extras.priceTry);
        }
      }
      // Local Price History Tracker (zero server cost!)
      const hist = await loadPriceHistory();
      const delta = computePriceDelta(hist, payload.pageUrl, extras.priceTry, extras.currency);
      setPriceDelta(delta);
      const updatedHist = recordPriceSnapshot(
        hist,
        payload.pageUrl,
        payload.product.title,
        extras.priceTry,
        extras.currency,
      );
      await savePriceHistory(updatedHist);
      if (extras.priceTry && extras.priceTry > 0) {
        const key = normalizeProductUrlKey(payload.pageUrl);
        setWatchlist((prev) => {
          if (!prev.some((it) => it.urlKey === key)) return prev;
          const next = upsertWatchlistItem(prev, {
            url: payload.pageUrl,
            title: payload.product.title,
            marketplace: payload.marketplace,
            price: extras.priceTry!,
            currency: extras.currency,
          });
          void saveWatchlist(next);
          return next;
        });
      }
    } else {
      setPriceDelta(null);
    }
    setManualTitle(payload.product.title);
    setManualDesc(payload.product.description);
    setWarnings(payload.extractionWarnings);

    const computedSeo = generateSeoSalesPackage(payload.product);
    setSeoPkg(computedSeo);

    // Mode 1: Bring Your Own AI Key (Google Gemini / OpenAI) directly from browser — Pro/Team only
    if (isPro && aiMode === 'byok' && byokApiKey.trim()) {
      const localBaseline = runDeterministicAuditRules(payload.product);
      const aiRes = await runByokProductAudit(
        { provider: byokProvider, apiKey: byokApiKey, model: byokModel },
        payload.product,
      );

      if (aiRes.ok) {
        const seen = new Set(localBaseline.map((f) => f.name.trim().toLowerCase()));
        const uniqueAi = aiRes.data.findings.filter(
          (f) => !seen.has(f.name.trim().toLowerCase()),
        );
        const merged = [
          ...localBaseline.map((f) => ({
            ...f,
            copyText: generateCopyReadyFix(payload.product, f),
            isAi: false,
          })),
          ...uniqueAi.map((f) => ({
            ...f,
            copyText: f.recommendedText || generateCopyReadyFix(payload.product, f),
            isAi: true,
          })),
        ];
        const mergedScore = calculateQualityScore(merged);
        setScore(mergedScore.score);
        setDisclaimer(mergedScore.disclaimer);
        setFindings(merged);
        setImprovedDraft(generateImprovedListingDraft(payload.product, merged));

        const enhancedSeo: SeoSalesPackage = {
          ...computedSeo,
          suggestedTitles: aiRes.data.suggestedTitles ?? computedSeo.suggestedTitles,
          salesDescription: aiRes.data.salesDescription ?? computedSeo.salesDescription,
          keywords: aiRes.data.keywords ?? computedSeo.keywords,
        };
        setSeoPkg(enhancedSeo);

        const usedModel = aiRes.data.usedModel || byokModel;
        const fallbackInfo = usedModel !== byokModel ? ' — yoğunluk nedeniyle yedek model' : '';
        setModeNote(
          `${BYOK_PROVIDER_LABELS[byokProvider]} (${usedModel}${fallbackInfo}) ile AI denetimi ve SEO önerisi tamamlandı.`,
        );
        pushHistory({
          id: `h_${Date.now()}`,
          title: payload.product.title,
          score: mergedScore.score,
          seoScore: enhancedSeo.seoScore,
          findingCount: merged.length,
          auditedAt: new Date().toISOString(),
          mode: 'BYOK',
        });
        return;
      }

      const fallbackFindings = localBaseline.map((f) => ({
        ...f,
        copyText: generateCopyReadyFix(payload.product, f),
      }));
      const fallbackScore = calculateQualityScore(fallbackFindings);
      setScore(fallbackScore.score);
      setDisclaimer(fallbackScore.disclaimer);
      setFindings(fallbackFindings);
      setImprovedDraft(generateImprovedListingDraft(payload.product, fallbackFindings));
      setModeNote(`Yerel modda tamamlandı (AI atlandı: ${aiRes.error})`);
      pushHistory({
        id: `h_${Date.now()}`,
        title: payload.product.title,
        score: fallbackScore.score,
        seoScore: computedSeo.seoScore,
        findingCount: fallbackFindings.length,
        auditedAt: new Date().toISOString(),
        mode: 'LOCAL',
      });
      return;
    }

    // Mode 2: Optional ShopLens Cloud SaaS Backend
    if (aiMode === 'cloud' && apiKey.trim()) {
      const apiRes = (await chrome.runtime.sendMessage({
        type: 'SEND_AUDIT_TO_API',
        payload,
      })) as {
        ok: boolean;
        code?: string;
        error?: string;
        data?: {
          qualityScore: number;
          disclaimer: string;
          findings: AuditFindingOutput[];
        };
      };

      if (apiRes?.ok && apiRes.data) {
        const mapped = apiRes.data.findings.map((f) => ({
          ...f,
          copyText: generateCopyReadyFix(payload.product, f),
        }));
        setScore(apiRes.data.qualityScore);
        setDisclaimer(apiRes.data.disclaimer);
        setFindings(mapped);
        setImprovedDraft(generateImprovedListingDraft(payload.product, mapped));
        setModeNote('ShopLens Bulut AI Engine ile denetlendi ve kaydedildi.');
        pushHistory({
          id: `h_${Date.now()}`,
          title: payload.product.title,
          score: apiRes.data.qualityScore,
          seoScore: computedSeo.seoScore,
          findingCount: mapped.length,
          auditedAt: new Date().toISOString(),
          mode: 'CLOUD',
        });
        return;
      }
    }

    // Mode 3: Default Instant Local Deterministic Mode
    const localFindings = runDeterministicAuditRules(payload.product).map((f) => ({
      ...f,
      copyText: generateCopyReadyFix(payload.product, f),
    }));
    const localScore = calculateQualityScore(localFindings);
    setScore(localScore.score);
    setDisclaimer(localScore.disclaimer);
    setFindings(localFindings);
    setImprovedDraft(generateImprovedListingDraft(payload.product, localFindings));
    setModeNote('Anlık Yerel Denetim Modu (sunucu gerekmeden çalışır).');
    pushHistory({
      id: `h_${Date.now()}`,
      title: payload.product.title,
      score: localScore.score,
      seoScore: computedSeo.seoScore,
      findingCount: localFindings.length,
      auditedAt: new Date().toISOString(),
      mode: 'LOCAL',
    });
  }

  async function ensureOriginPermissionForUrls(urls: string[]): Promise<void> {
    if (typeof chrome === 'undefined' || !chrome.permissions?.request) return;
    const origins = new Set<string>();
    for (const raw of urls) {
      try {
        const u = new URL(raw);
        if (u.protocol === 'https:') {
          origins.add(`${u.origin}/*`);
        }
      } catch {
        // Ignore invalid URL
      }
    }
    if (origins.size === 0) return;
    try {
      const originList = Array.from(origins);
      const already = await chrome.permissions.contains({ origins: originList });
      if (!already) {
        await chrome.permissions.request({ origins: originList });
      }
    } catch {
      // Fall back gracefully — activeTab or existing host_permissions may still allow access
    }
  }

  async function ensureActiveTabPermission(): Promise<void> {
    if (typeof chrome !== 'undefined' && chrome.tabs?.query) {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.url && /^https:\/\//i.test(tab.url)) {
        await ensureOriginPermissionForUrls([tab.url]);
      }
    }
  }

  async function handleAuditPage() {
    if (!isPro && remainingFreeAudits <= 0) {
      setError(
        tr(
          lang,
          `Ücretsiz günlük ${FREE_DAILY_AUDIT_LIMIT} ürün denetim hakkınız doldu. Sınırsız denetim için ShopLens Pro lisansınızı aktif edin.`,
          `Daily free quota (${FREE_DAILY_AUDIT_LIMIT} audits) reached. Activate ShopLens Pro for unlimited audits.`,
        ),
      );
      setTab('settings');
      return;
    }

    setLoading(true);
    setError(null);
    setModeNote(null);
    setWarnings([]);
    setPageExtras(null);
    setVisionResult(null);
    setVisionError(null);
    setExportResult(null);

    try {
      await ensureActiveTabPermission();

      const extractRes = (await chrome.runtime.sendMessage({
        type: 'EXTRACT_ACTIVE_TAB',
      })) as {
        ok: boolean;
        data?: ExtensionIngestInput;
        extras?: PageExtrasPayload;
        error?: string;
      };

      if (!extractRes?.ok || !extractRes.data) {
        setError(extractRes?.error ?? tr(lang, 'Ürün verisi okunamadı.', 'Could not read product data from page.'));
        setLoading(false);
        return;
      }

      await runAuditOnPayload(extractRes.data, extractRes.extras);
      recordFreeAuditUse();
    } catch {
      setError(tr(lang, 'Denetim sırasında beklenmedik bir hata oluştu.', 'Unexpected error occurred during audit.'));
    } finally {
      setLoading(false);
    }
  }

  async function handleManualReaudit() {
    if (!extracted) return;
    setLoading(true);
    try {
      await runAuditOnPayload({
        ...extracted,
        product: {
          ...extracted.product,
          title: manualTitle.trim() || extracted.product.title,
          description: manualDesc.trim(),
        },
      });
    } finally {
      setLoading(false);
    }
  }

  async function handlePullPriceFromPage() {
    setError(null);
    try {
      await ensureActiveTabPermission();
      const res = (await chrome.runtime.sendMessage({
        type: 'GET_ACTIVE_PAGE_EXTRAS',
      })) as { ok: boolean; data?: PageExtrasPayload; error?: string };
      if (res?.ok && res.data?.priceTry) {
        setPageExtras(res.data);
        const curr = (res.data.currency || 'TRY').toUpperCase();
        if (curr === 'USD' && usdTryRate > 0) {
          const converted = Number((res.data.priceTry * usdTryRate).toFixed(2));
          setSalePrice(converted);
          setModeNote(
            tr(
              lang,
              `Fiyat $${res.data.priceTry} × ${usdTryRate} = ${converted.toLocaleString('tr-TR')} TL olarak çekildi.`,
              `Price pulled as $${res.data.priceTry} × ${usdTryRate} = ${converted.toLocaleString('tr-TR')} TL.`,
            ),
          );
        } else if (curr === 'EUR' && eurTryRate > 0) {
          const converted = Number((res.data.priceTry * eurTryRate).toFixed(2));
          setSalePrice(converted);
          setModeNote(
            tr(
              lang,
              `Fiyat €${res.data.priceTry} × ${eurTryRate} = ${converted.toLocaleString('tr-TR')} TL olarak çekildi.`,
              `Price pulled as €${res.data.priceTry} × ${eurTryRate} = ${converted.toLocaleString('tr-TR')} TL.`,
            ),
          );
        } else if (curr === 'TRY') {
          setSalePrice(res.data.priceTry);
        } else {
          setSalePrice(res.data.priceTry);
          setModeNote(
            tr(
              lang,
              `Fiyat ${res.data.priceTry} ${formatCurrencyLabel(curr)} olarak çekildi — kâr hesabı TL bazlıdır, gerekirse kur çevirip güncelleyin.`,
              `Pulled ${res.data.priceTry} ${formatCurrencyLabel(curr)} — profit calculator uses TRY, adjust to TRY if needed.`,
            ),
          );
        }
      } else {
        setError(
          tr(
            lang,
            'Sayfadan otomatik fiyat okunamadı; satış fiyatını elle girebilirsiniz.',
            'Could not read price from page; enter the sale price manually.',
          ),
        );
      }
    } catch {
      setError(tr(lang, 'Sayfa fiyatına erişilemedi.', 'Could not access page price.'));
    }
  }

  async function generateFaqForLines(lines: string[]) {
    const localSummary = generateFaqParagraphFromQuestions(lines);
    if (isPro && aiMode === 'byok' && byokApiKey.trim()) {
      const aiRes = await runByokReviewFaq(
        { provider: byokProvider, apiKey: byokApiKey, model: byokModel },
        lines,
      );
      if (aiRes.ok) {
        setFaqResult({ ...aiRes.data, insights: localSummary.insights });
        return;
      }
      setError(tr(lang, `Yerel özet üretildi (AI atlandı: ${aiRes.error})`, `Local summary generated (AI skipped: ${aiRes.error})`));
    }
    setFaqResult(localSummary);
  }

  async function handleMineReviewsFromPage() {
    setReviewLoading(true);
    setError(null);
    try {
      await ensureActiveTabPermission();
      const res = (await chrome.runtime.sendMessage({
        type: 'GET_ACTIVE_PAGE_EXTRAS',
      })) as { ok: boolean; data?: PageExtrasPayload; error?: string };

      if (!res?.ok || !res.data) {
        setError(res?.error ?? tr(lang, 'Sayfadaki yorumlar okunamadı.', 'Could not read reviews from page.'));
        return;
      }
      const list = res.data.reviewsAndQuestions;
      setExtractedReviewCount(list.length);
      if (list.length > 0) {
        setReviewsInput(list.join('\n'));
        await generateFaqForLines(list);
      } else {
        setError(
          tr(
            lang,
            'Bu sayfada açık yorum/soru tespit edilemedi. Pazaryerinde "Değerlendirmeler / Yorumlar" veya "Sorular" sekmesine tıklayıp sayfayı biraz aşağı kaydırdıktan sonra tekrar deneyin ya da yorumları aşağıya yapıştırın.',
            'No visible reviews/questions found on this page. Open the Reviews or Q&A tab, scroll slightly, and retry — or paste them below.',
          ),
        );
      }
    } catch {
      setError(tr(lang, 'Yorum taraması sırasında hata oluştu.', 'Unexpected error while scanning reviews.'));
    } finally {
      setReviewLoading(false);
    }
  }

  async function handleGenerateFaqManual() {
    const lines = reviewsInput
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    setReviewLoading(true);
    setError(null);
    try {
      await generateFaqForLines(lines);
    } finally {
      setReviewLoading(false);
    }
  }

  async function handleScanStorePage() {
    if (!requirePro(tr(lang, 'Toplu Mağaza Tarama', 'Bulk Store Scan'))) return;
    setStoreScanning(true);
    setError(null);
    setStoreCards([]);
    try {
      await ensureActiveTabPermission();
      const res = (await chrome.runtime.sendMessage({
        type: 'SCAN_ACTIVE_STORE_TAB',
      })) as {
        ok: boolean;
        error?: string;
        data?: { pageUrl: string; cards: StoreCardSummary[] };
      };

      if (!res?.ok || !res.data) {
        setError(res?.error ?? tr(lang, 'Mağaza sayfası okunamadı.', 'Could not read store page.'));
        return;
      }

      const lowerUrl = res.data.pageUrl.toLowerCase();
      setStoreCurrency(
        lowerUrl.includes('amazon.co.uk')
          ? 'GBP'
          : /amazon\.(de|fr|it|es|nl)/.test(lowerUrl)
            ? 'EUR'
            : lowerUrl.includes('amazon.com/') && !lowerUrl.includes('amazon.com.tr')
              ? 'USD'
              : 'TRY',
      );

      const parsed = parseTrendyolUrl(res.data.pageUrl);
      setStoreUrlInfo(
        parsed.storeSlug
          ? `${parsed.storeSlug} (ID: ${parsed.merchantId ?? '—'})`
          : res.data.pageUrl,
      );

      const evaluated = res.data.cards
        .map((card) => {
          let quickScore = 100;
          const issues: string[] = [];

          const isDigitalOrTemplate =
            /\b(printable|digital\s*download|instant\s*download|editable|template|canva|svg|png|pdf|clipart|preset|wallpaper|dijital|şablon|yazdırılabilir|indirilebilir|gift\s*tags?|treat\s*tags?|favor\s*tags?|labels?|invitations?|davetiye)\b/i.test(
              card.title,
            );

          const hasSpecOrPack =
            /(\d+([.,]\d+)?\s*['’]?(?:cm|mm|m|mt|metre|kg|gr|g|ml|lt|l|w|watt|mah|gb|adet|li|lı|lu|lü|set|parça|hız|mod|ay|yaş|oz|fl\s?oz|inch|inches|in|lb|lbs|ft|pc|pcs|pack|ct|count|pages?|sheets?)\b|\b\d+\s*[x×]\s*\d+\b|\bset\s+of\s+\d+\b|\bbundle\b|yenidoğan|%\s*\d+)/i.test(
              card.title,
            );

          if (card.title.length < 22) {
            quickScore -= 18;
            issues.push(
              tr(lang, 'Başlık çok kısa / açıklayıcı değil', 'Title too short / not descriptive'),
            );
          }
          if (
            /(kesinlikle\s+(bozulmaz|kırılmaz)|her\s+bedene\s+uyar|tüm\s+cihazlarla\s+uyumlu)/i.test(
              card.title,
            )
          ) {
            quickScore -= 15;
            issues.push(
              tr(
                lang,
                'Başlıkta yanıltıcı mutlak ifade var',
                'Title contains misleading absolute claim',
              ),
            );
          }
          if (!isDigitalOrTemplate && !hasSpecOrPack) {
            quickScore -= 10;
            issues.push(
              tr(
                lang,
                'Başlıkta ölçü, adet veya ayırt edici detay yok',
                'No size, count, or key spec in title',
              ),
            );
          }
          if (card.rating !== undefined && card.rating < 4.2) {
            quickScore -= card.rating < 3.8 ? 25 : 14;
            issues.push(
              tr(
                lang,
                `Düşük ürün puanı (${card.rating}★) — yorumları inceleyin`,
                `Low rating (${card.rating}★) — inspect reviews`,
              ),
            );
          }
          if (!card.imageUrl) {
            quickScore -= 15;
            issues.push(tr(lang, 'Görsel önizlemesi okunamadı', 'Image preview unreadable'));
          }

          return {
            ...card,
            quickScore: Math.max(0, quickScore),
            issue: issues.length > 0 ? issues.join(' • ') : null,
          };
        })
        .sort((a, b) => a.quickScore - b.quickScore);

      setStoreCards(evaluated);
      if (evaluated.length === 0) {
        setError(
          tr(
            lang,
            'Bu sayfada mağaza ürün kartı bulunamadı. Görsel vitrin (banner) sekmesindeyseniz mağazadaki "Tüm Ürünler" sekmesine tıklayıp tekrar tarayın.',
            'No product cards found on this page. If you are on a banner/showcase tab, switch to the store "All Items" tab and scan again.',
          ),
        );
      }
    } catch {
      setError(
        tr(
          lang,
          'Mağaza taraması sırasında beklenmedik bir hata oluştu.',
          'Unexpected error while scanning store page.',
        ),
      );
    } finally {
      setStoreScanning(false);
    }
  }

  function pinForCompare(slot: 'A' | 'B') {
    if (!extracted || score === null || !seoPkg) {
      setError(
        tr(
          lang,
          'Karşılaştırmaya sabitlemek için önce "Ürün" sekmesinden bir ürünü denetleyin.',
          'Audit a product in the "Product" tab first before pinning for comparison.',
        ),
      );
      return;
    }
    const snap: CompareSnapshot = {
      title: extracted.product.title,
      marketplace: extracted.marketplace,
      qualityScore: score,
      seoScore: seoPkg.seoScore,
      priceTry: pageExtras?.priceTry ?? null,
      currency: pageExtras?.currency ?? 'TRY',
      imageCount: extracted.product.images.length,
      imageUrls: extracted.product.images.slice(0, 6).map((im) => im.url),
      sector: seoPkg.sector,
      descLength: extracted.product.description.length,
      findingCount: findings.length,
    };
    if (slot === 'A') {
      setCompareA(snap);
      chrome.storage?.local?.set({ compareA: snap });
    } else {
      setCompareB(snap);
      chrome.storage?.local?.set({ compareB: snap });
    }
    setTab('compare');
  }

  async function handleCompareAiAdvice() {
    if (!compareA || !compareB) return;
    if (!requirePro('AI Rakip Stratejisi')) return;
    if (aiMode !== 'byok' || !byokApiKey.trim()) {
      setTab('settings');
      setError(tr(lang, 'AI rakip stratejisi için Ayarlar sekmesinden Gemini veya OpenAI anahtarınızı kaydedin.', 'Save your Gemini or OpenAI API key in Settings for AI competitor advice.'));
      return;
    }
    setCompareAiLoading(true);
    setError(null);
    try {
      const res = await runByokCompareAdvice(
        { provider: byokProvider, apiKey: byokApiKey, model: byokModel },
        compareA,
        compareB,
      );
      if (res.ok) {
        setCompareAdvice(res.data);
      } else {
        setError(res.error);
      }
    } finally {
      setCompareAiLoading(false);
    }
  }

  // Live Profit & Return Impact Math (incl. Ad Spend, Service Fee & E-Commerce Withholding Tax)
  const commissionTry = (salePrice * commissionPct) / 100;
  const adSpendTry = (salePrice * adSpendPct) / 100;
  const withholdingTry = (salePrice * withholdingPct) / 100;
  const vatDiffTry = ((salePrice - unitCost) * vatPct) / (100 + vatPct);
  const netProfitPerSale =
    salePrice -
    unitCost -
    commissionTry -
    adSpendTry -
    withholdingTry -
    serviceFeeTry -
    shippingCost -
    Math.max(0, vatDiffTry);
  const profitMarginPct = salePrice > 0 ? (netProfitPerSale / salePrice) * 100 : 0;
  const effectiveProfitAfterReturns =
    netProfitPerSale * (1 - returnRatePct / 100) - returnCost * (returnRatePct / 100);
  const salesWipedByOneReturn =
    netProfitPerSale > 0 ? Number((returnCost / netProfitPerSale).toFixed(1)) : null;
  const denom = 1 - (commissionPct + adSpendPct + withholdingPct) / 100 - vatPct / (100 + vatPct);
  const breakEvenPrice =
    denom > 0
      ? Math.ceil(
          (unitCost * (1 - vatPct / (100 + vatPct)) + shippingCost + serviceFeeTry) / denom,
        )
      : 0;
  const targetDenom = denom - targetMarginPct / 100;
  const recommendedSalePrice =
    targetDenom > 0
      ? Math.ceil(
          (unitCost * (1 - vatPct / (100 + vatPct)) + shippingCost + serviceFeeTry) / targetDenom,
        )
      : null;

  function applyProfitPreset(preset: {
    commissionPct: number;
    serviceFeeTry: number;
    withholdingPct: number;
    adSpendPct: number;
    vatPct: number;
  }) {
    setCommissionPct(preset.commissionPct);
    setServiceFeeTry(preset.serviceFeeTry);
    setWithholdingPct(preset.withholdingPct);
    setAdSpendPct(preset.adSpendPct);
    setVatPct(preset.vatPct);
  }

  function handleToggleLang() {
    const next = lang === 'tr' ? 'en' : 'tr';
    setLang(next);
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      chrome.storage.local.set({ shoplensLang: next });
    }
  }

  function handleSaveAgencyName(val: string) {
    setAgencyName(val);
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      chrome.storage.local.set({ shoplensAgencyName: val });
    }
  }

  function handleUpdateRate(field: 'usd' | 'eur', val: number) {
    if (!Number.isFinite(val) || val <= 0) return;
    if (field === 'usd') {
      setUsdTryRate(val);
      chrome.storage?.local?.set({ shoplensUsdTryRate: val });
    } else {
      setEurTryRate(val);
      chrome.storage?.local?.set({ shoplensEurTryRate: val });
    }
  }

  function handleExportPdfReport() {
    if (!requirePro('Markalı PDF Müşteri Raporu')) return;
    if (!extracted || score === null) return;
    const opened = openBrandedPdfReport({
      agencyName,
      extracted,
      pageExtras,
      qualityScore: score,
      checkupScore,
      checkupItems,
      findings,
      seoPkg,
      etsyTags,
      amazonKit,
      imageAudits,
      marketSummary:
        marketMin !== null && marketMax !== null && marketAvg !== null
          ? { min: marketMin, avg: marketAvg, max: marketMax, count: marketPrices.length }
          : null,
      currencyLabel: formatCurrencyLabel(pageExtras?.currency),
    });
    if (!opened) {
      setError(tr(lang, 'Tarayıcı açılır pencereyi engelledi. PDF raporu için açılır pencereye izin verin.', 'Browser blocked the popup window. Allow popups to export the PDF report.'));
    }
  }

  async function handleRunVisionAudit() {
    if (!extracted) return;
    if (!requirePro('Vision AI Görsel Kontrolü')) return;
    if (aiMode !== 'byok' || !byokApiKey.trim()) {
      setTab('settings');
      setError(tr(lang, 'Görsel AI kontrolü için Ayarlar → Kendi AI sekmesinden Gemini veya OpenAI anahtarınızı kaydedin.', 'Save your Gemini or OpenAI API key in Settings → BYOK AI for Vision inspection.'));
      return;
    }
    const urls = imageAudits.map((i) => i.url);
    if (urls.length === 0) return;
    setVisionLoading(true);
    setVisionError(null);
    setVisionResult(null);
    try {
      await ensureOriginPermissionForUrls(urls.slice(0, 3));
      const res = await runByokVisionImageAudit(
        { provider: byokProvider, apiKey: byokApiKey, model: byokModel },
        extracted.product,
        urls,
      );
      if (res.ok) setVisionResult(res.data);
      else setVisionError(res.error);
    } finally {
      setVisionLoading(false);
    }
  }

  function handleExportStoreCsv() {
    if (!requirePro('Excel (CSV) Dışa Aktarma')) return;
    if (storeCards.length === 0) return;
    const slug = slugifyFilename(storeUrlInfo || 'magaza-tarama');
    downloadCsvFile(
      `shoplens-magaza-${slug}.csv`,
      ['Marka', 'Ürün Adı', `Fiyat (${formatCurrencyLabel(storeCurrency)})`, 'Yıldız', 'Ön Kontrol Puanı', 'Uyarı', 'URL'],
      storeCards.map((c) => [
        c.brand ?? '',
        c.title,
        c.priceTry ?? '',
        c.rating ?? '',
        c.quickScore,
        c.issue ?? 'Temiz',
        c.productUrl ?? '',
      ]),
    );
  }

  function handleExportMarketCsv() {
    if (!requirePro('Excel (CSV) Dışa Aktarma')) return;
    if (otherSellers.length === 0 && similarProducts.length === 0) return;
    const slug = slugifyFilename(extracted?.product.title || 'piyasa-fiyatlari');
    downloadCsvFile(
      `shoplens-piyasa-${slug}.csv`,
      ['Tür', 'Mağaza / Marka', 'Ürün / Teklif', `Fiyat (${formatCurrencyLabel(pageExtras?.currency)})`, 'Puan', 'URL'],
      [
        ...otherSellers.map((s) => [
          'Diğer Satıcı',
          s.sellerName,
          extracted?.product.title ?? '',
          s.priceTry,
          s.rating ?? '',
          s.url ?? '',
        ]),
        ...similarProducts.map((p) => [
          'Benzer Ürün',
          p.brand ?? '',
          p.title,
          p.priceTry,
          '',
          p.url ?? '',
        ]),
      ],
    );
  }

  function handleExportCheckupCsv() {
    if (!requirePro('Excel (CSV) Dışa Aktarma')) return;
    if (!extracted) return;
    const slug = slugifyFilename(extracted.product.title, 'urun-checkup');
    downloadCsvFile(
      `shoplens-checkup-${slug}.csv`,
      ['Bölüm', 'Kontrol', 'Durum', 'Detay'],
      [
        ['Genel', 'Platform', pageExtras?.platformLabel ?? '', extracted.pageUrl],
        ['Genel', 'Başlık', '', extracted.product.title],
        ['Genel', 'Marka', '', extracted.product.brand ?? ''],
        ['Genel', 'Fiyat', '', pageExtras?.priceTry ?? ''],
        ['Genel', 'Kalite Puanı', `${score ?? 0}/100`, `Check-Up %${checkupScore}`],
        ...checkupItems.map((it) => [
          'Check-Up',
          it.label,
          it.status === 'ok' ? 'TAMAM' : it.status === 'warn' ? 'GELİŞTİR' : 'EKSİK',
          it.detail,
        ]),
        ...findings.map((f) => ['Bulgu', f.name, f.severity, f.description]),
      ],
    );
  }

  const isTeam = license?.plan === 'TEAM';
  const desiResult = calculateDesiShipping({
    lengthCm: desiL,
    widthCm: desiW,
    heightCm: desiH,
    actualWeightKg: desiKg,
    carrierId: desiCarrier,
  });

  const currentUrlKey = extracted ? normalizeProductUrlKey(extracted.pageUrl) : '';
  const isCurrentTracked = Boolean(currentUrlKey && watchlist.some((w) => w.urlKey === currentUrlKey));

  function handleToggleWatchlistCurrent() {
    if (!extracted || !pageExtras?.priceTry) {
      setError(tr(lang, 'Takibe almak için fiyatı okunmuş bir ürün denetleyin.', 'Audit a product with a readable price first.'));
      return;
    }
    if (isCurrentTracked) {
      const next = removeWatchlistItem(watchlist, currentUrlKey);
      setWatchlist(next);
      void saveWatchlist(next);
      return;
    }
    const next = upsertWatchlistItem(watchlist, {
      url: extracted.pageUrl,
      title: extracted.product.title,
      marketplace: extracted.marketplace,
      price: pageExtras.priceTry,
      currency: pageExtras.currency || 'TRY',
    });
    setWatchlist(next);
    void saveWatchlist(next);
    setModeNote(tr(lang, 'Ürün Rakip Takip Listesine eklendi (Kıyas sekmesinde görebilirsiniz).', 'Added to Watchlist (view in Compare tab).'));
  }

  function handleRemoveWatchlist(urlKey: string) {
    const next = removeWatchlistItem(watchlist, urlKey);
    setWatchlist(next);
    void saveWatchlist(next);
  }

  function handleApplyDesiToProfit() {
    setShippingCost(desiResult.estimatedOutboundTry);
    setReturnCost(desiResult.estimatedReturnRoundTripTry);
    setModeNote(
      tr(
        lang,
        `Desi ${desiResult.chargeableDesi} uygulandı: Gidiş ${desiResult.estimatedOutboundTry} TL • İade Gidiş-Dönüş ${desiResult.estimatedReturnRoundTripTry} TL.`,
        `Applied ${desiResult.chargeableDesi} desi: Outbound ${desiResult.estimatedOutboundTry} TL • Return Round-Trip ${desiResult.estimatedReturnRoundTripTry} TL.`,
      ),
    );
  }

  function handleOpenInsertCard() {
    if (!extracted || !seoPkg) return;
    const card = generatePackageInsertCard(extracted.product, seoPkg.sector, agencyName || extracted.product.brand || '', lang);
    const opened = openPrintableInsertCard(card, agencyName || extracted.product.brand || 'ShopLens', lang);
    if (!opened) {
      setError(tr(lang, 'Açılır pencere engellendi. A6 kart için izin verin.', 'Popup blocked. Allow popups to print the A6 insert card.'));
    }
  }

  async function handleRunBatchAudit() {
    if (!isTeam) {
      setTab('settings');
      setError(tr(lang, 'URL Listesi Toplu Denetim yalnızca Ajans & Ekip (1.299 TL) paketinde açıktır.', 'Batch URL Audit requires the Agency & Team plan (1,299 TL).'));
      return;
    }
    const rawUrls = parseBatchUrls(batchInput);
    const urls = etsySafeSkip ? rawUrls.filter((u) => !isEtsyUrl(u)) : rawUrls;
    const skippedEtsyCount = rawUrls.length - urls.length;
    if (urls.length === 0) {
      setError(
        skippedEtsyCount > 0
          ? tr(
              lang,
              `Etsy Güvenli Mod aktif olduğu için ${skippedEtsyCount} Etsy linki atlandı. Etsy ürünlerini tek tek açıp denetlemeniz önerilir.`,
              `Skipped ${skippedEtsyCount} Etsy URL(s) in Etsy Safe Mode. Audit Etsy listings one by one to avoid verification prompts.`,
            )
          : tr(lang, 'Geçerli en az 1 ürün URL’si (http/https) yapıştırın.', 'Paste at least 1 valid product URL (http/https).'),
      );
      return;
    }
    if (skippedEtsyCount > 0) {
      setModeNote(
        tr(
          lang,
          `Etsy Güvenli Mod: ${skippedEtsyCount} Etsy linki otomatik atlandı.`,
          `Etsy Safe Mode: ${skippedEtsyCount} Etsy URL(s) skipped.`,
        ),
      );
    }
    setBatchRunning(true);
    batchCancelRef.current = false;
    setBatchResults([]);
    setError(null);

    await ensureOriginPermissionForUrls(urls);

    const collected: typeof batchResults = [];
    for (let i = 0; i < urls.length; i++) {
      if (batchCancelRef.current) break;
      const targetUrl = urls[i]!;
      setBatchProgress({ done: i, total: urls.length, current: targetUrl });
      try {
        const res = (await chrome.runtime.sendMessage({
          type: 'BATCH_AUDIT_URL',
          url: targetUrl,
        })) as { ok: boolean; data?: ExtensionIngestInput; error?: string };

        if (res?.ok && res.data) {
          const lf = runDeterministicAuditRules(res.data.product);
          const ls = calculateQualityScore(lf);
          const seo = generateSeoSalesPackage(res.data.product);
          collected.push({
            url: targetUrl,
            title: res.data.product.title,
            qualityScore: ls.score,
            seoScore: seo.seoScore,
            findingCount: lf.length,
          });
        } else {
          collected.push({
            url: targetUrl,
            title: targetUrl,
            qualityScore: null,
            seoScore: null,
            findingCount: 0,
            error: res?.error ?? tr(lang, 'Okunamadı', 'Failed'),
          });
        }
      } catch {
        collected.push({
          url: targetUrl,
          title: targetUrl,
          qualityScore: null,
          seoScore: null,
          findingCount: 0,
          error: tr(lang, 'Bağlantı hatası', 'Error'),
        });
      }
      setBatchResults([...collected]);
      if (!etsySafeSkip && isEtsyUrl(targetUrl) && i < urls.length - 1 && !batchCancelRef.current) {
        await new Promise((r) => setTimeout(r, 3500));
      }
    }
    setBatchProgress({ done: collected.length, total: urls.length, current: '' });
    setBatchRunning(false);
  }

  function handleExportBatchCsv() {
    if (batchResults.length === 0) return;
    downloadCsvFile(
      `shoplens-toplu-denetim-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Ürün Başlığı', 'Kalite Puanı', 'SEO Puanı', 'Bulgu Sayısı', 'Durum / Hata', 'URL'],
      batchResults.map((r) => [
        r.title,
        r.qualityScore ?? '',
        r.seoScore ?? '',
        r.findingCount,
        r.error ?? 'Tamam',
        r.url,
      ]),
    );
  }

  const searchOpp = storeCards.length > 0 ? analyzeSearchOpportunity(storeCards) : null;
  const campaignResult = calculateCampaignDiscount({
    salePrice,
    discountPct: campaignPct,
    unitCost,
    commissionPct,
    adSpendPct,
    withholdingPct,
    serviceFeeTry,
    shippingCost,
    vatPct,
    baselineNetProfit: netProfitPerSale,
  });

  function handleSaveCostProfile() {
    const name = profileNameInput.trim() || extracted?.product.title.slice(0, 36) || '';
    if (!name) {
      setError(tr(lang, 'Önce bir profil adı girin veya ürün denetleyin.', 'Enter a profile name or audit a product first.'));
      return;
    }
    const next = upsertCostProfile(costProfiles, {
      name,
      unitCost,
      commissionPct,
      shippingCost,
      returnCost,
      returnRatePct,
      adSpendPct,
      serviceFeeTry,
      withholdingPct,
      vatPct,
      desiL,
      desiW,
      desiH,
      desiKg,
    });
    setCostProfiles(next);
    setProfileNameInput('');
    void saveCostProfiles(next);
    setModeNote(tr(lang, `“${name}” maliyet profili kaydedildi.`, `Saved cost profile “${name}”.`));
  }

  function handleApplyCostProfile(cp: SavedCostProfile) {
    setUnitCost(cp.unitCost);
    setCommissionPct(cp.commissionPct);
    setShippingCost(cp.shippingCost);
    setReturnCost(cp.returnCost);
    setReturnRatePct(cp.returnRatePct);
    setAdSpendPct(cp.adSpendPct);
    setServiceFeeTry(cp.serviceFeeTry);
    setWithholdingPct(cp.withholdingPct);
    setVatPct(cp.vatPct);
    setDesiL(cp.desiL);
    setDesiW(cp.desiW);
    setDesiH(cp.desiH);
    setDesiKg(cp.desiKg);
    setModeNote(tr(lang, `“${cp.name}” profili uygulandı.`, `Applied profile “${cp.name}”.`));
  }

  function handleDeleteCostProfile(id: string) {
    const next = removeCostProfile(costProfiles, id);
    setCostProfiles(next);
    void saveCostProfiles(next);
  }

  async function handleRunExportTranslate() {
    if (!extracted) return;
    if (!requirePro(tr(lang, 'İhracat AI Çevirici (TR → EN)', 'Export AI Translator (TR → EN)'))) return;
    if (aiMode !== 'byok' || !byokApiKey.trim()) {
      setTab('settings');
      setError(tr(lang, 'İngilizce ihracat çevirisi için Ayarlar → Kendi AI sekmesinden Gemini veya OpenAI anahtarınızı kaydedin.', 'Save your Gemini or OpenAI API key in Settings → BYOK AI for English export translation.'));
      return;
    }
    setExportAiLoading(true);
    setError(null);
    try {
      const res = await runByokExportTranslate(
        { provider: byokProvider, apiKey: byokApiKey, model: byokModel },
        extracted.product,
      );
      if (res.ok) setExportResult(res.data);
      else setError(res.error);
    } finally {
      setExportAiLoading(false);
    }
  }

  async function handleGenerateSingleReply() {
    const q = singleQuestion.trim();
    if (!q) return;
    setReplyLoading(true);
    setError(null);
    const prodTitle = extracted?.product.title || '';
    try {
      if (isPro && aiMode === 'byok' && byokApiKey.trim() && extracted) {
        const res = await runByokCustomerReply(
          { provider: byokProvider, apiKey: byokApiKey, model: byokModel },
          q,
          extracted.product,
          lang,
        );
        if (res.ok) {
          setReplyText(res.data.reply);
          setReplyModel(res.data.usedModel);
          return;
        }
      }
      setReplyText(generateCustomerReplyLocal(q, prodTitle, lang));
      setReplyModel(tr(lang, 'Yerel Şablon', 'Local Template'));
    } finally {
      setReplyLoading(false);
    }
  }

  const adMetrics = calculateAdMetrics({
    salePrice,
    unitCost,
    commissionPct,
    withholdingPct,
    serviceFeeTry,
    shippingCost,
    vatPct,
    currentAdSpendPct: adSpendPct,
    conversionRatePct: convRatePct,
  });
  const tierCompare = comparePriceTiers({
    priceA: salePrice,
    shippingA: shippingCost,
    priceB: tierPriceB,
    shippingB: tierShippingB,
    unitCost,
    commissionPct,
    adSpendPct,
    withholdingPct,
    serviceFeeTry,
    vatPct,
  });
  const cashflow = calculateCashflowWorkingCapital({
    monthlyUnits,
    payoutDays,
    unitCost,
    shippingCost,
    salePrice,
    netProfitPerSale,
  });
  const stockReorder = calculateStockReorder({
    currentStock,
    dailySales,
    leadTimeDays,
  });
  const restrictedClaims = extracted
    ? checkRestrictedHealthClaims(`${extracted.product.title} ${extracted.product.description.slice(0, 2000)}`)
    : [];
  const complaintPareto = faqResult?.insights?.complaintWarnings?.length
    ? buildComplaintPareto(faqResult.insights.complaintWarnings)
    : [];

  const imageAudits: ImageResolutionAudit[] = pageExtras?.imageAudits ?? [];
  const otherSellers = pageExtras?.otherSellers ?? [];
  const similarProducts = pageExtras?.similarProducts ?? [];

  const marketPrices = [
    ...otherSellers.map((s) => s.priceTry),
    ...similarProducts.map((p) => p.priceTry),
  ].filter((p) => Number.isFinite(p) && p > 0);
  const marketMin = marketPrices.length > 0 ? Math.min(...marketPrices) : null;
  const marketMax = marketPrices.length > 0 ? Math.max(...marketPrices) : null;
  const marketAvg =
    marketPrices.length > 0
      ? marketPrices.reduce((sum, p) => sum + p, 0) / marketPrices.length
      : null;

  const storePrices = storeCards
    .map((c) => c.priceTry)
    .filter((p): p is number => typeof p === 'number' && Number.isFinite(p) && p > 0);
  const storeMin = storePrices.length > 0 ? Math.min(...storePrices) : null;
  const storeMax = storePrices.length > 0 ? Math.max(...storePrices) : null;
  const storeAvg =
    storePrices.length > 0
      ? storePrices.reduce((sum, p) => sum + p, 0) / storePrices.length
      : null;

  const searchQueryText = extracted
    ? [extracted.product.brand, extracted.product.title]
        .filter(Boolean)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 75)
    : '';
  const encodedQuery = encodeURIComponent(searchQueryText);
  const etsyTags = extracted ? generateEtsyTags(extracted.product) : [];
  const amazonKit = extracted ? generateAmazonListingKit(extracted.product) : null;
  const etsyDeepReport = extracted
    ? analyzeEtsySeoDeep(extracted.product, etsyTags, {
        hasShippingInfo: pageExtras?.hasShippingInfo,
        rating: pageExtras?.rating,
      })
    : null;

  // Real Product Check-Up Scorecard (100% derived from verified extracted page data — never fabricated)
  const checkupItems: {
    label: string;
    detail: string;
    status: 'ok' | 'warn' | 'fail';
  }[] = extracted
    ? (() => {
        const attrCount = Object.keys(extracted.product.attributes).length;
        const imgCount = extracted.product.images.length;
        const hdCount = imageAudits.filter((i) => i.status === 'HD').length;
        const lowResCount = imageAudits.filter((i) => i.status === 'LOW_RES').length;
        const descLen = extracted.product.description.length;
        const titleLen = extracted.product.title.length;
        const criticalCount = findings.filter((f) => f.severity === 'CRITICAL').length;
        const highCount = findings.filter((f) => f.severity === 'HIGH').length;
        const hasDims = Object.keys(extracted.product.dimensions).length > 0;

        return [
          {
            label: tr(lang, 'Başlık & Marka', 'Title & Brand'),
            detail:
              titleLen >= 25 && extracted.product.brand
                ? `${titleLen} ${tr(lang, 'krk', 'chars')} • ${extracted.product.brand}`
                : !extracted.product.brand
                  ? tr(lang, 'Marka bilgisi eksik', 'Brand missing')
                  : tr(
                      lang,
                      `Başlık kısa (${titleLen} krk — öneri 40–90 krk)`,
                      `Short title (${titleLen} chars — aim for 40–90)`,
                    ),
            status: titleLen >= 25 && extracted.product.brand ? 'ok' : titleLen < 12 ? 'fail' : 'warn',
          },
          {
            label: tr(lang, 'Açıklama Derinliği', 'Description Depth'),
            detail:
              descLen >= 200
                ? tr(lang, `${descLen} karakter — bilgilendirici`, `${descLen} chars — informative`)
                : descLen >= 60
                  ? tr(
                      lang,
                      `${descLen} karakter — daha fazla detay ekleyin`,
                      `${descLen} chars — add more detail`,
                    )
                  : tr(
                      lang,
                      `${descLen} karakter — çok kısa / okunamadı`,
                      `${descLen} chars — too short / unreadable`,
                    ),
            status: descLen >= 200 ? 'ok' : descLen >= 60 ? 'warn' : 'fail',
          },
          {
            label: tr(lang, 'Teknik Özellik Tablosu', 'Specifications Table'),
            detail:
              attrCount >= 3
                ? tr(
                    lang,
                    `${attrCount} özellik${hasDims ? ' (ölçü/kapasite dahil)' : ''}`,
                    `${attrCount} specs${hasDims ? ' (dimensions included)' : ''}`,
                  )
                : attrCount > 0
                  ? tr(
                      lang,
                      `Sadece ${attrCount} özellik — tablo genişletilmeli`,
                      `Only ${attrCount} specs — expand table`,
                    )
                  : tr(lang, 'Özellik tablosu okunamadı', 'No specifications table found'),
            status: attrCount >= 3 ? 'ok' : attrCount > 0 ? 'warn' : 'fail',
          },
          {
            label: tr(lang, 'Çelişki & İade Riski', 'Consistency & Return Risk'),
            detail:
              criticalCount > 0
                ? tr(
                    lang,
                    `${criticalCount} kritik, ${highCount} yüksek bulgu`,
                    `${criticalCount} critical, ${highCount} high findings`,
                  )
                : highCount > 0
                  ? tr(
                      lang,
                      `${highCount} yüksek öncelikli uyarı`,
                      `${highCount} high-priority warnings`,
                    )
                  : findings.length > 0
                    ? tr(
                        lang,
                        `${findings.length} küçük iyileştirme önerisi`,
                        `${findings.length} minor improvements`,
                      )
                    : tr(lang, 'Kritik çelişki yok', 'No critical conflicts'),
            status: criticalCount > 0 ? 'fail' : highCount > 0 ? 'warn' : 'ok',
          },
          {
            label: tr(lang, 'Görsel Adedi & Kalitesi', 'Image Count & Quality'),
            detail:
              imgCount === 0
                ? tr(lang, 'Ürün görseli okunamadı', 'No product images found')
                : lowResCount > 0
                  ? tr(
                      lang,
                      `${imgCount} görsel (${lowResCount} düşük çözünürlük)`,
                      `${imgCount} images (${lowResCount} low resolution)`,
                    )
                  : imgCount >= 4
                    ? tr(
                        lang,
                        `${imgCount} görsel${hdCount > 0 ? ` (${hdCount} HD)` : ''}`,
                        `${imgCount} images${hdCount > 0 ? ` (${hdCount} HD)` : ''}`,
                      )
                    : tr(
                        lang,
                        `${imgCount} görsel (en az 4–6 önerilir)`,
                        `${imgCount} images (4–6+ recommended)`,
                      ),
            status: imgCount === 0 || lowResCount > 0 ? 'warn' : imgCount >= 4 ? 'ok' : 'warn',
          },
          {
            label: tr(lang, 'Fiyat & Stok Bilgisi', 'Price & Stock Status'),
            detail: [
              pageExtras?.priceTry
                ? `${pageExtras.priceTry.toLocaleString('tr-TR')} ${formatCurrencyLabel(pageExtras.currency)}`
                : tr(lang, 'Fiyat okunamadı', 'Price unreadable'),
              pageExtras?.inStock === true
                ? tr(lang, 'Stokta', 'In Stock')
                : pageExtras?.inStock === false
                  ? tr(lang, 'Stok Tükendi', 'Out of Stock')
                  : null,
            ]
              .filter(Boolean)
              .join(' • '),
            status:
              pageExtras?.inStock === false
                ? 'fail'
                : pageExtras?.priceTry
                  ? 'ok'
                  : 'warn',
          },
          {
            label: tr(lang, 'Güven Sinyalleri (İade / Kargo)', 'Trust Signals (Returns / Shipping)'),
            detail:
              pageExtras?.hasReturnPolicy && pageExtras?.hasShippingInfo
                ? tr(lang, 'İade ve kargo bilgisi sayfada mevcut', 'Return & shipping info visible')
                : pageExtras?.hasShippingInfo
                  ? tr(
                      lang,
                      'Kargo var, iade/garanti vurgusu eksik',
                      'Shipping visible, return/warranty missing',
                    )
                  : pageExtras?.hasReturnPolicy
                    ? tr(
                        lang,
                        'İade var, kargo/teslimat vurgusu eksik',
                        'Returns visible, shipping info missing',
                      )
                    : tr(
                        lang,
                        'İade ve kargo bilgisi belirgin değil',
                        'Return & shipping info not clear',
                      ),
            status:
              pageExtras?.hasReturnPolicy && pageExtras?.hasShippingInfo
                ? 'ok'
                : pageExtras?.hasReturnPolicy || pageExtras?.hasShippingInfo
                  ? 'warn'
                  : 'fail',
          },
          ...(pageExtras?.rating !== undefined
            ? [
                {
                  label: tr(lang, 'Müşteri Puanı', 'Customer Rating'),
                  detail: `★ ${pageExtras.rating.toFixed(1)}${
                    pageExtras.reviewCount
                      ? ` (${pageExtras.reviewCount} ${tr(lang, 'yorum', 'reviews')})`
                      : ''
                  }`,
                  status: (pageExtras.rating >= 4.2 ? 'ok' : pageExtras.rating >= 3.8 ? 'warn' : 'fail') as
                    | 'ok'
                    | 'warn'
                    | 'fail',
                },
              ]
            : []),
        ];
      })()
    : [];

  const checkupScore =
    checkupItems.length > 0
      ? Math.round(
          (checkupItems.reduce(
            (sum, item) => sum + (item.status === 'ok' ? 1 : item.status === 'warn' ? 0.5 : 0),
            0,
          ) /
            checkupItems.length) *
            100,
        )
      : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F5] text-zinc-900">
      {/* Clean 2-Row Header — Zero Overlap on Narrow Side Panels */}
      <header className="sticky top-0 z-20 bg-[#0B3B36] text-white shadow-xs">
        <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/10">
          <div className="flex items-center gap-2">
            <ScanSearch className="h-4 w-4 text-emerald-300 shrink-0" />
            <span className="font-bold text-sm tracking-tight">ShopLens</span>
            <span className="rounded bg-emerald-400/20 px-1.5 py-0.5 font-mono text-[9px] text-emerald-200">
              v1.8
            </span>
            <button
              type="button"
              onClick={handleToggleLang}
              className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-100 hover:bg-white/20"
              title="Dil / Language"
            >
              {lang === 'tr' ? 'TR' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => setTab('settings')}
              className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold transition-colors ${
                isPro
                  ? 'bg-emerald-300 text-[#0B3B36]'
                  : 'bg-white/15 text-emerald-100 hover:bg-white/25'
              }`}
              title={tr(lang, 'Lisans ve Paket Durumu', 'License & Plan Status')}
            >
              {translatePlanBadge(lang, planBadgeLabel)}
            </button>
            {isPro && aiMode === 'byok' && byokApiKey.trim() && (
              <span className="inline-flex items-center gap-0.5 rounded bg-amber-400/25 border border-amber-300/40 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-200">
                <Sparkles className="h-2.5 w-2.5" />
                AI
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`rounded-md p-1.5 ${
                tab === 'history' ? 'bg-white text-[#0B3B36]' : 'text-emerald-100 hover:bg-white/10'
              }`}
              title={tr(lang, 'Denetim Geçmişi', 'Audit History')}
            >
              <History className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setTab('settings')}
              className={`rounded-md p-1.5 ${
                tab === 'settings' ? 'bg-white text-[#0B3B36]' : 'text-emerald-100 hover:bg-white/10'
              }`}
              title={tr(lang, 'Ayarlar', 'Settings')}
            >
              <Settings className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <nav className="grid grid-cols-5 gap-1 px-2 py-1.5 bg-[#082E2A]">
          {(
            [
              { id: 'audit', label: lang === 'en' ? 'Product' : 'Ürün', icon: ScanSearch },
              { id: 'profit', label: lang === 'en' ? 'Profit' : 'Kâr', icon: Calculator },
              { id: 'reviews', label: lang === 'en' ? 'Reviews' : 'Yorum', icon: MessageSquareText },
              { id: 'store', label: lang === 'en' ? 'Store' : 'Mağaza', icon: Store },
              { id: 'compare', label: lang === 'en' ? 'Compare' : 'Kıyas', icon: GitCompare },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-semibold transition-colors ${
                  active ? 'bg-white text-[#0B3B36]' : 'text-emerald-100/85 hover:bg-white/10'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 p-3.5 space-y-3.5">
        {error && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            {error}
          </div>
        )}

        {/* MODULE 1: PROFIT, COMMISSION & RETURN LOSS CALCULATOR */}
        {tab === 'profit' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-zinc-900">
                {lang === 'en'
                  ? 'Profit, Commission & Return Calculator'
                  : 'Kâr, Komisyon & İade Zararı Hesaplayıcı'}
              </h2>
              <button
                type="button"
                onClick={handlePullPriceFromPage}
                className="rounded-lg bg-[#0B3B36] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#082c28]"
              >
                {lang === 'en' ? 'Pull Price' : 'Fiyatı Sayfadan Çek'}
              </button>
            </div>

            {/* Ready-made marketplace commission presets */}
            <div className="flex flex-wrap gap-1">
              {[
                { label: 'Trendyol Tekstil %21', commissionPct: 21, serviceFeeTry: 8.99, withholdingPct: 1, adSpendPct: 8, vatPct: 10 },
                { label: 'TY Elektronik %14', commissionPct: 14, serviceFeeTry: 8.99, withholdingPct: 1, adSpendPct: 6, vatPct: 20 },
                { label: 'Hepsiburada %19', commissionPct: 19, serviceFeeTry: 7.99, withholdingPct: 1, adSpendPct: 7, vatPct: 20 },
                { label: 'Amazon %15', commissionPct: 15, serviceFeeTry: 0, withholdingPct: 1, adSpendPct: 10, vatPct: 20 },
                { label: 'Etsy ~%12.5', commissionPct: 12.5, serviceFeeTry: 0, withholdingPct: 0, adSpendPct: 8, vatPct: 0 },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => applyProfitPreset(p)}
                  className="rounded-full border border-zinc-200 bg-white px-2 py-0.5 text-[9.5px] font-semibold text-zinc-700 hover:border-[#0B3B36] hover:bg-emerald-50 hover:text-[#0B3B36] transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-3.5 grid grid-cols-2 gap-2.5 text-xs">
              <label className="space-y-1">
                <span className="text-[10px] font-semibold text-zinc-500">
                  {tr(lang, 'Satış Fiyatı (TL)', 'Sale Price (TL)')}
                </span>
                <input
                  type="number"
                  value={salePrice}
                  onChange={(e) => setSalePrice(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 font-mono text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-semibold text-zinc-500">
                  {tr(lang, 'Alış Maliyeti (TL)', 'Unit Cost (TL)')}
                </span>
                <input
                  type="number"
                  value={unitCost}
                  onChange={(e) => setUnitCost(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 font-mono text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-semibold text-zinc-500">
                  {tr(lang, 'Komisyon (%)', 'Commission (%)')}
                </span>
                <input
                  type="number"
                  value={commissionPct}
                  onChange={(e) => setCommissionPct(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 font-mono text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-semibold text-zinc-500">
                  {tr(lang, 'Gidiş Kargo (TL)', 'Shipping Cost (TL)')}
                </span>
                <input
                  type="number"
                  value={shippingCost}
                  onChange={(e) => setShippingCost(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 font-mono text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-semibold text-zinc-500">
                  {tr(lang, 'İade Kargo+Paket (TL)', 'Return Shipping (TL)')}
                </span>
                <input
                  type="number"
                  value={returnCost}
                  onChange={(e) => setReturnCost(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 font-mono text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-semibold text-zinc-500">
                  {tr(lang, 'Tahmini İade (%)', 'Est. Return Rate (%)')}
                </span>
                <input
                  type="number"
                  value={returnRatePct}
                  onChange={(e) => setReturnRatePct(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 font-mono text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-semibold text-zinc-500">
                  {tr(lang, 'Reklam (%)', 'Ad Spend (%)')}
                </span>
                <input
                  type="number"
                  value={adSpendPct}
                  onChange={(e) => setAdSpendPct(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 font-mono text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-semibold text-zinc-500">
                  {tr(lang, 'Hizmet Bedeli (TL)', 'Service Fee (TL)')}
                </span>
                <input
                  type="number"
                  step="0.01"
                  value={serviceFeeTry}
                  onChange={(e) => setServiceFeeTry(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 font-mono text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-semibold text-zinc-500">
                  {tr(lang, 'Stopaj (%)', 'Withholding Tax (%)')}
                </span>
                <input
                  type="number"
                  step="0.1"
                  value={withholdingPct}
                  onChange={(e) => setWithholdingPct(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 font-mono text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-semibold text-zinc-500">
                  {tr(lang, 'KDV Oranı (%)', 'VAT Rate (%)')}
                </span>
                <select
                  value={vatPct}
                  onChange={(e) => setVatPct(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                >
                  <option value={20}>%20</option>
                  <option value={10}>%10</option>
                  <option value={1}>%1</option>
                  <option value={0}>{tr(lang, '%0 (Muaf)', '0% (Exempt)')}</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div
                className={`rounded-xl border p-3 ${
                  netProfitPerSale >= 0
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : 'border-rose-200 bg-rose-50'
                }`}
              >
                <div className="text-[10px] font-semibold text-zinc-600">
                  {tr(lang, 'Sipariş Başı Net Kâr', 'Net Profit per Order')}
                </div>
                <div
                  className={`mt-1 font-mono text-lg font-extrabold ${
                    netProfitPerSale >= 0 ? 'text-emerald-800' : 'text-rose-700'
                  }`}
                >
                  {netProfitPerSale.toFixed(2)} TL
                </div>
                <div className="text-[10px] text-zinc-500">
                  {tr(lang, 'Marj', 'Margin')}: %{profitMarginPct.toFixed(1)}
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-white p-3">
                <div className="text-[10px] font-semibold text-zinc-600">
                  {tr(lang, 'İade Dahil Net Kâr', 'Profit After Returns')}
                </div>
                <div
                  className={`mt-1 font-mono text-lg font-extrabold ${
                    effectiveProfitAfterReturns >= 0 ? 'text-[#0B3B36]' : 'text-rose-700'
                  }`}
                >
                  {effectiveProfitAfterReturns.toFixed(2)} TL
                </div>
                <div className="text-[10px] text-zinc-500">
                  {tr(lang, 'Başabaş', 'Break-even')}: {breakEvenPrice} TL
                </div>
              </div>
            </div>

            {salesWipedByOneReturn !== null && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                {lang === 'en' ? (
                  <>
                    <strong>Return Impact:</strong> <strong>1 unnecessary return</strong> wipes out
                    the profit of ~<strong>{salesWipedByOneReturn} successful orders</strong>!
                  </>
                ) : (
                  <>
                    <strong>İade Etkisi:</strong> Bu üründe yaşanacak <strong>1 gereksiz iade</strong>,
                    yaklaşık <strong>{salesWipedByOneReturn} başarılı siparişin</strong> net kârını
                    siler!
                  </>
                )}
              </div>
            )}

            {/* v1.8 Break-Even ROAS / ACOS / Max CPC Card */}
            <div className={`rounded-xl border p-3.5 space-y-2 text-xs ${
              adMetrics.isBurningAdBudget ? 'border-rose-300 bg-rose-50/70' : 'border-emerald-200 bg-white'
            }`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#0B3B36]">
                  {tr(lang, 'Başabaş ROAS / ACOS & Maks. CPC', 'Break-Even ROAS / ACOS & Max CPC')}
                </span>
                {adMetrics.isBurningAdBudget && (
                  <span className="rounded bg-rose-200 px-1.5 py-0.5 text-[9px] font-bold text-rose-950">
                    {tr(lang, 'ZARARLI REKLAM', 'BURNING BUDGET')}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-center text-[10.5px]">
                <div className="rounded-lg bg-white border border-zinc-200 py-1.5 px-1">
                  <div className="text-[9px] text-zinc-500">{tr(lang, 'Başabaş ACOS', 'BE ACOS')}</div>
                  <div className="font-mono font-extrabold text-[#0B3B36]">%{adMetrics.breakEvenAcosPct}</div>
                </div>
                <div className="rounded-lg bg-white border border-zinc-200 py-1.5 px-1">
                  <div className="text-[9px] text-zinc-500">{tr(lang, 'Başabaş ROAS', 'BE ROAS')}</div>
                  <div className="font-mono font-extrabold text-[#0B3B36]">
                    {adMetrics.breakEvenRoas !== null ? `${adMetrics.breakEvenRoas}x` : '—'}
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-zinc-200 py-1.5 px-1">
                  <div className="text-[9px] text-zinc-500">{tr(lang, 'Maks. CPC', 'Max CPC')}</div>
                  <div className="font-mono font-extrabold text-amber-800">
                    {adMetrics.maxCpcTry !== null ? `${adMetrics.maxCpcTry} TL` : '—'}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 text-[10px] text-zinc-600">
                <span>{tr(lang, 'Tahmini Dönüşüm Oranı (%):', 'Est. Conversion Rate (%):')}</span>
                <input
                  type="number"
                  step="0.1"
                  value={convRatePct}
                  onChange={(e) => setConvRatePct(Number(e.target.value))}
                  className="w-16 rounded border border-zinc-300 bg-white px-1.5 py-0.5 font-mono text-[10.5px] text-right"
                />
              </div>
            </div>

            {/* v1.8 Shipping Tier (Barem) 2-Price Compare */}
            <details className="rounded-xl border border-zinc-200 bg-white p-3.5 text-xs">
              <summary className="cursor-pointer font-bold text-[#0B3B36] flex items-center justify-between gap-2">
                <span>{tr(lang, 'Barem / 2 Fiyat Karşılaştırması', 'Shipping Tier / 2-Price Compare')}</span>
                <span className="font-mono text-[10px] text-zinc-500">
                  {salePrice} vs {tierPriceB} TL
                </span>
              </summary>
              <div className="mt-2.5 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-0.5">
                    <span className="text-[9.5px] text-zinc-500">{tr(lang, 'Alternatif Fiyat B (TL)', 'Alt Price B (TL)')}</span>
                    <input type="number" value={tierPriceB} onChange={(e) => setTierPriceB(Number(e.target.value))} className="w-full rounded border border-zinc-300 px-2 py-1 font-mono text-[11px]" />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[9.5px] text-zinc-500">{tr(lang, 'B Kargo Baremi (TL)', 'Tier B Shipping (TL)')}</span>
                    <input type="number" value={tierShippingB} onChange={(e) => setTierShippingB(Number(e.target.value))} className="w-full rounded border border-zinc-300 px-2 py-1 font-mono text-[11px]" />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2 text-center text-[10.5px]">
                  <div className={`rounded-lg border py-1.5 ${tierCompare.betterOption === 'A' ? 'border-emerald-300 bg-emerald-50 font-bold' : 'border-zinc-200 bg-zinc-50'}`}>
                    <div className="text-[9px] text-zinc-500">A: {salePrice} TL</div>
                    <div className="font-mono">{tierCompare.profitA} TL</div>
                  </div>
                  <div className={`rounded-lg border py-1.5 ${tierCompare.betterOption === 'B' ? 'border-emerald-300 bg-emerald-50 font-bold' : 'border-zinc-200 bg-zinc-50'}`}>
                    <div className="text-[9px] text-zinc-500">B: {tierPriceB} TL</div>
                    <div className="font-mono">{tierCompare.profitB} TL</div>
                  </div>
                </div>
                <p className="text-[10px] text-zinc-600">
                  {tierCompare.betterOption === 'EQUAL'
                    ? tr(lang, 'İki fiyat seçeneği aynı net kârı bırakıyor.', 'Both price tiers yield identical profit.')
                    : tierCompare.betterOption === 'B'
                      ? tr(lang, `B fiyatı sipariş başı +${Math.abs(tierCompare.diffTry)} TL daha kârlı.`, `Tier B yields +${Math.abs(tierCompare.diffTry)} TL more per order.`)
                      : tr(lang, `Dikkat: B baremi yüzünden A fiyatı sipariş başı +${Math.abs(tierCompare.diffTry)} TL daha kârlı!`, `Warning: Tier A yields +${Math.abs(tierCompare.diffTry)} TL more due to shipping tier jump!`)}
                </p>
              </div>
            </details>

            {/* v1.8 Cashflow & Working Capital + Stock Reorder */}
            <details className="rounded-xl border border-zinc-200 bg-white p-3.5 text-xs">
              <summary className="cursor-pointer font-bold text-[#0B3B36] flex items-center justify-between gap-2">
                <span>{tr(lang, 'Nakit Akışı & Stok Tükenme Hesabı', 'Cashflow & Stockout Planner')}</span>
                <span className="font-mono text-[10px] text-zinc-500">{payoutDays} {tr(lang, 'gün vade', 'd payout')}</span>
              </summary>
              <div className="mt-2.5 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-0.5">
                    <span className="text-[9.5px] text-zinc-500">{tr(lang, 'Aylık Hedef Adet', 'Monthly Units')}</span>
                    <input type="number" value={monthlyUnits} onChange={(e) => setMonthlyUnits(Number(e.target.value))} className="w-full rounded border border-zinc-300 px-2 py-1 font-mono text-[11px]" />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[9.5px] text-zinc-500">{tr(lang, 'Ödeme Vadesi (Gün)', 'Payout Days')}</span>
                    <select value={payoutDays} onChange={(e) => setPayoutDays(Number(e.target.value))} className="w-full rounded border border-zinc-300 bg-white px-2 py-1 font-mono text-[11px]">
                      {[7, 14, 21, 28, 35, 45].map((d) => <option key={d} value={d}>{d} {tr(lang, 'gün', 'days')}</option>)}
                    </select>
                  </label>
                </div>
                <div className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-2 text-[10.5px] space-y-0.5">
                  <div>{tr(lang, 'İçeride kilitlenen sermaye:', 'Locked working capital:')} <strong className="font-mono text-amber-950">{cashflow.capitalLockedTry.toLocaleString('tr-TR')} TL</strong></div>
                  <div className="text-zinc-600">{tr(lang, 'Aylık ciro:', 'Rev:')} {cashflow.monthlyRevenueTry.toLocaleString('tr-TR')} TL • {tr(lang, 'Net kâr:', 'Net:')} {cashflow.monthlyNetProfitTry.toLocaleString('tr-TR')} TL</div>
                </div>
                <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-zinc-100">
                  <label className="space-y-0.5">
                    <span className="text-[9px] text-zinc-500">{tr(lang, 'Stok', 'Stock')}</span>
                    <input type="number" value={currentStock} onChange={(e) => setCurrentStock(Number(e.target.value))} className="w-full rounded border border-zinc-300 px-1.5 py-1 font-mono text-[10.5px]" />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[9px] text-zinc-500">{tr(lang, 'Günlük Sat.', 'Daily Sales')}</span>
                    <input type="number" value={dailySales} onChange={(e) => setDailySales(Number(e.target.value))} className="w-full rounded border border-zinc-300 px-1.5 py-1 font-mono text-[10.5px]" />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[9px] text-zinc-500">{tr(lang, 'Tedarik (gün)', 'Lead (d)')}</span>
                    <input type="number" value={leadTimeDays} onChange={(e) => setLeadTimeDays(Number(e.target.value))} className="w-full rounded border border-zinc-300 px-1.5 py-1 font-mono text-[10.5px]" />
                  </label>
                </div>
                {stockReorder.daysUntilStockout !== null && (
                  <div className={`rounded-lg border px-2.5 py-1.5 text-[10.5px] ${
                    stockReorder.urgency === 'CRITICAL'
                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                      : stockReorder.urgency === 'WARN'
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  }`}>
                    <strong>{stockReorder.daysUntilStockout} {tr(lang, 'gün sonra stok biter!', 'days left!')}</strong>{' '}
                    {stockReorder.urgency === 'CRITICAL'
                      ? tr(lang, `Hemen sipariş verin (öneri: ${stockReorder.suggestedOrderQty} adet).`, `Reorder NOW (suggested: ${stockReorder.suggestedOrderQty} units).`)
                      : tr(lang, `${stockReorder.reorderInDays} gün içinde ${stockReorder.suggestedOrderQty} adet sipariş önerilir.`, `Reorder ${stockReorder.suggestedOrderQty} units within ${stockReorder.reorderInDays} days.`)}
                  </div>
                )}
              </div>
            </details>

            {/* v1.7 Campaign / Discount Profit Simulator */}
            <div className="rounded-xl border border-amber-200 bg-white p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-amber-950">
                  {tr(lang, 'Kampanya / İndirim Simülatörü', 'Campaign / Discount Simulator')}
                </span>
                <span className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${
                  campaignResult.status === 'SAFE'
                    ? 'bg-emerald-100 text-emerald-900'
                    : campaignResult.status === 'BREAK_EVEN'
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-rose-100 text-rose-900'
                }`}>
                  {campaignResult.status === 'SAFE'
                    ? tr(lang, 'GİRİLİR', 'PROFITABLE')
                    : campaignResult.status === 'BREAK_EVEN'
                      ? tr(lang, 'BAŞABAŞ', 'BREAK-EVEN')
                      : tr(lang, 'ZARAR', 'LOSS')}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {[5, 10, 15, 20, 30].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setCampaignPct(pct)}
                    className={`rounded-lg py-1 font-mono text-[10.5px] font-bold border transition-colors ${
                      campaignPct === pct
                        ? 'bg-[#0B3B36] border-[#0B3B36] text-white'
                        : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-emerald-50'
                    }`}
                  >
                    -%{pct}
                  </button>
                ))}
              </div>
              <div className="rounded-lg bg-zinc-50 border border-zinc-200 px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
                <div>
                  <div className="text-zinc-500 text-[10px]">
                    {tr(lang, 'İndirimli Fiyat:', 'Discounted:')} <strong>{campaignResult.discountedPrice.toLocaleString('tr-TR')} TL</strong>
                  </div>
                  <div className={`font-mono font-extrabold ${campaignResult.newNetProfit >= 0 ? 'text-[#0B3B36]' : 'text-rose-700'}`}>
                    {campaignResult.newNetProfit.toFixed(2)} TL (%{campaignResult.newMarginPct})
                  </div>
                </div>
                {campaignResult.requiredVolumeMultiplier !== null && (
                  <div className="text-right text-[10px] text-zinc-600 leading-tight">
                    <div>{tr(lang, 'Aynı kâr için:', 'Same total profit:')}</div>
                    <strong className="font-mono text-amber-900">{campaignResult.requiredVolumeMultiplier}× {tr(lang, 'satış', 'sales')}</strong>
                  </div>
                )}
              </div>
            </div>

            {/* v1.7 Saved "My Products" Cost Profiles */}
            <details className="rounded-xl border border-zinc-200 bg-white p-3.5 text-xs">
              <summary className="cursor-pointer font-bold text-[#0B3B36] flex items-center justify-between gap-2">
                <span>{tr(lang, 'Kayıtlı Maliyet Profillerim', 'Saved Cost Profiles')} ({costProfiles.length})</span>
                <span className="text-[9.5px] font-normal text-zinc-400">{tr(lang, 'Tek tık yükle', '1-click load')}</span>
              </summary>
              <div className="mt-2.5 space-y-2">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={profileNameInput}
                    onChange={(e) => setProfileNameInput(e.target.value)}
                    placeholder={extracted?.product.title.slice(0, 26) || tr(lang, 'Profil adı (ör. Termos 500ml)', 'Profile name')}
                    className="flex-1 rounded-lg border border-zinc-300 px-2 py-1 text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={handleSaveCostProfile}
                    className="shrink-0 rounded-lg bg-[#0B3B36] px-2.5 py-1 text-[10.5px] font-bold text-white hover:bg-[#082c28]"
                  >
                    {tr(lang, 'Kaydet', 'Save')}
                  </button>
                </div>
                {costProfiles.length === 0 ? (
                  <p className="text-[10px] text-zinc-500">
                    {tr(lang, 'Maliyet, desi ve komisyon ayarınızı bir kez kaydedip tekrar kullanabilirsiniz.', 'Save your unit cost, desi, and fees once to reuse anytime.')}
                  </p>
                ) : (
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {costProfiles.map((cp) => (
                      <div key={cp.id} className="rounded-lg border border-zinc-100 bg-[#FAFAF9] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10.5px]">
                        <button
                          type="button"
                          onClick={() => handleApplyCostProfile(cp)}
                          className="min-w-0 text-left flex-1 hover:text-[#0B3B36]"
                        >
                          <div className="font-bold truncate">{cp.name}</div>
                          <div className="font-mono text-[9.5px] text-zinc-500">
                            {tr(lang, 'Alış:', 'Cost:')} {cp.unitCost} TL • {tr(lang, 'Kom:', 'Fee:')} %{cp.commissionPct} • {tr(lang, 'Kargo:', 'Ship:')} {cp.shippingCost} TL
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCostProfile(cp.id)}
                          className="text-zinc-400 hover:text-rose-600 shrink-0"
                          title={tr(lang, 'Sil', 'Delete')}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </details>

            {/* v1.6 Desi & Estimated Shipping Cost Calculator */}
            <details className="rounded-xl border border-zinc-200 bg-white p-3.5 text-xs">
              <summary className="cursor-pointer font-bold text-[#0B3B36] flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5">
                  <Package className="h-3.5 w-3.5 text-emerald-700" />
                  {tr(lang, 'Desi & Kargo Maliyeti Hesabı', 'Desi & Shipping Estimator')}
                </span>
                <span className="font-mono text-[10px] rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-emerald-900">
                  {desiResult.chargeableDesi} desi ≈ {desiResult.estimatedOutboundTry} TL
                </span>
              </summary>
              <div className="mt-3 space-y-2.5">
                <div className="grid grid-cols-4 gap-1.5">
                  <label className="space-y-0.5">
                    <span className="text-[9px] font-semibold text-zinc-500">{tr(lang, 'En (cm)', 'L (cm)')}</span>
                    <input type="number" value={desiL} onChange={(e) => setDesiL(Number(e.target.value))} className="w-full rounded border border-zinc-300 px-1.5 py-1 font-mono text-[11px]" />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[9px] font-semibold text-zinc-500">{tr(lang, 'Boy (cm)', 'W (cm)')}</span>
                    <input type="number" value={desiW} onChange={(e) => setDesiW(Number(e.target.value))} className="w-full rounded border border-zinc-300 px-1.5 py-1 font-mono text-[11px]" />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[9px] font-semibold text-zinc-500">{tr(lang, 'Yük. (cm)', 'H (cm)')}</span>
                    <input type="number" value={desiH} onChange={(e) => setDesiH(Number(e.target.value))} className="w-full rounded border border-zinc-300 px-1.5 py-1 font-mono text-[11px]" />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[9px] font-semibold text-zinc-500">kg</span>
                    <input type="number" step="0.1" value={desiKg} onChange={(e) => setDesiKg(Number(e.target.value))} className="w-full rounded border border-zinc-300 px-1.5 py-1 font-mono text-[11px]" />
                  </label>
                </div>
                <select
                  value={desiCarrier}
                  onChange={(e) => setDesiCarrier(e.target.value as CarrierPresetId)}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-[11px]"
                >
                  {CARRIER_PRESETS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'en' ? c.labelEn : c.labelTr}
                    </option>
                  ))}
                </select>
                <div className="rounded-lg bg-zinc-50 border border-zinc-200 px-2.5 py-2 flex items-center justify-between gap-2 text-[10.5px]">
                  <div>
                    <div>
                      <strong>{desiResult.chargeableDesi} desi</strong>{' '}
                      <span className="text-zinc-500">({tr(lang, 'hacim', 'vol')}: {desiResult.volumetricDesi})</span>
                    </div>
                    <div className="text-zinc-600">
                      {tr(lang, 'Gidiş:', 'Out:')} <strong>{desiResult.estimatedOutboundTry} TL</strong> •{' '}
                      {tr(lang, 'İade (gidiş-dönüş+paket):', 'Return:')} <strong>{desiResult.estimatedReturnRoundTripTry} TL</strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyDesiToProfit}
                    className="shrink-0 rounded-lg bg-[#0B3B36] px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-[#082c28]"
                  >
                    {tr(lang, 'Kargoya Uygula', 'Apply')}
                  </button>
                </div>
                <p className="text-[9.5px] text-zinc-400">
                  {tr(lang, 'Tahmini anlaşmalı tarifelerdir; kendi bareminizi yukarıdaki kargo kutularından güncelleyebilirsiniz.', 'Estimated contracted tiers; adjust exact rates above if needed.')}
                </p>
              </div>
            </details>

            {/* Reverse Profit Calculator: Target Margin -> Recommended Sale Price + FX */}
            <div className="rounded-xl border border-emerald-200 bg-white p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#0B3B36]">
                  {lang === 'en' ? 'Reverse Pricing (Target Margin)' : 'Ters Hesap (Hedef Marj → Fiyat)'}
                </span>
                <span className="font-mono text-[11px] font-bold text-emerald-800">
                  %{targetMarginPct}
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={60}
                step={1}
                value={targetMarginPct}
                onChange={(e) => setTargetMarginPct(Number(e.target.value))}
                className="w-full accent-[#0B3B36]"
              />
              {recommendedSalePrice !== null ? (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] text-emerald-800 font-semibold">
                      {lang === 'en' ? 'Recommended Sale Price' : 'Önerilen Satış Fiyatı'}
                    </div>
                    <div className="font-mono text-base font-extrabold text-[#0B3B36]">
                      {recommendedSalePrice.toLocaleString('tr-TR')} TL
                    </div>
                  </div>
                  <div className="text-right font-mono text-[10px] text-emerald-900 space-y-0.5">
                    <div>${(recommendedSalePrice / usdTryRate).toFixed(2)} USD</div>
                    <div>€{(recommendedSalePrice / eurTryRate).toFixed(2)} EUR</div>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-[11px] text-rose-800">
                  {tr(lang, `Bu kesinti oranlarıyla %${targetMarginPct} net marja ulaşılamıyor; hedef marjı veya reklam/komisyon oranını düşürün.`, `Cannot reach ${targetMarginPct}% net margin with current deductions; lower target margin, ad spend, or commission.`)}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <label className="space-y-0.5">
                  <span className="text-[9.5px] font-semibold text-zinc-500">{tr(lang, 'USD / TL Kuru', 'USD / TRY Rate')}</span>
                  <input
                    type="number"
                    step="0.1"
                    value={usdTryRate}
                    onChange={(e) => handleUpdateRate('usd', Number(e.target.value))}
                    className="w-full rounded-lg border border-zinc-200 px-2 py-1 font-mono text-[11px]"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[9.5px] font-semibold text-zinc-500">{tr(lang, 'EUR / TL Kuru', 'EUR / TRY Rate')}</span>
                  <input
                    type="number"
                    step="0.1"
                    value={eurTryRate}
                    onChange={(e) => handleUpdateRate('eur', Number(e.target.value))}
                    className="w-full rounded-lg border border-zinc-200 px-2 py-1 font-mono text-[11px]"
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {/* MODULE 2: CUSTOMER REVIEW & Q&A MINER */}
        {tab === 'reviews' && (
          <div className="space-y-3">
            <div className="rounded-xl border border-zinc-200 bg-white p-3">
              <div className="text-xs font-bold text-zinc-900">
                {tr(lang, 'Yorum & Soru Analizi', 'Review & Q&A Analysis')}
              </div>
              <p className="text-[11px] text-zinc-500 mt-0.5 leading-relaxed">
                {lang === 'en' ? (
                  <>
                    Reads customer reviews on the page to surface <strong>what buyers love</strong>,{' '}
                    <strong>recurring complaints</strong>, and a ready-to-paste FAQ block.
                  </>
                ) : (
                  <>
                    Sayfadaki müşteri yorumlarını okuyup <strong>neyin sevildiğini</strong>,{' '}
                    <strong>hangi şikâyetlerin çıktığını</strong> ve ilana ekleyebileceğiniz hazır notu
                    çıkarır.
                  </>
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={handleMineReviewsFromPage}
              disabled={reviewLoading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0B3B36] py-2.5 text-xs font-semibold text-white hover:bg-[#082c28] disabled:opacity-60"
            >
              <MessageSquareText className="h-4 w-4" />
              <span>
                {reviewLoading
                  ? tr(lang, 'Yorum ve Sorular Analiz Ediliyor...', 'Analyzing Reviews & Q&A...')
                  : tr(lang, 'Sayfadaki Yorum & Soruları Tara', 'Scan Reviews & Q&A on Page')}
              </span>
            </button>

            {faqResult?.insights && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 py-2 px-1">
                    <div className="font-mono text-base font-extrabold text-emerald-900">
                      {faqResult.insights.positiveCount}
                    </div>
                    <div className="text-[10px] font-semibold text-emerald-800">
                      {tr(lang, 'Olumlu', 'Positive')}
                    </div>
                  </div>
                  <div className="rounded-xl border border-rose-200 bg-rose-50 py-2 px-1">
                    <div className="font-mono text-base font-extrabold text-rose-900">
                      {faqResult.insights.complaintCount}
                    </div>
                    <div className="text-[10px] font-semibold text-rose-800">
                      {tr(lang, 'Şikâyet', 'Complaints')}
                    </div>
                  </div>
                  <div className="rounded-xl border border-sky-200 bg-sky-50 py-2 px-1">
                    <div className="font-mono text-base font-extrabold text-sky-900">
                      {faqResult.insights.questionCount}
                    </div>
                    <div className="text-[10px] font-semibold text-sky-800">
                      {tr(lang, 'Soru', 'Questions')}
                    </div>
                  </div>
                </div>

                {/* v1.8 Complaint Pareto Top Return Drivers (%) */}
                {complaintPareto.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-white p-3 space-y-2">
                    <div className="text-[11px] font-bold text-amber-950">
                      {tr(lang, 'En Büyük İade Sebepleri (Pareto %)', 'Top Return Drivers (Pareto %)')}
                    </div>
                    <div className="space-y-1.5">
                      {complaintPareto.map((b) => (
                        <div key={b.id} className="space-y-0.5 text-[10px]">
                          <div className="flex justify-between font-semibold text-zinc-700">
                            <span>{lang === 'en' ? b.labelEn : b.labelTr}</span>
                            <span className="font-mono text-rose-800">%{b.pct} ({b.count})</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
                            <div className="h-full bg-rose-500 rounded-full" style={{ width: `${b.pct}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {faqResult.insights.complaintWarnings.length > 0 && (
                  <div className="rounded-xl border border-rose-200 bg-white p-3 space-y-1.5">
                    <div className="text-[11px] font-bold text-rose-800">
                      {tr(lang, 'Şikâyet & İade Riski Görülen Yorumlar', 'Complaints & Return Risks')}
                    </div>
                    <ul className="space-y-1.5">
                      {faqResult.insights.complaintWarnings.map((q, i) => (
                        <li
                          key={i}
                          className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-950 leading-snug"
                        >
                          “{q}”
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {faqResult.insights.customerQuestions.length > 0 && (
                  <div className="rounded-xl border border-sky-200 bg-white p-3 space-y-1.5">
                    <div className="text-[11px] font-bold text-sky-900">
                      {tr(lang, 'Müşterilerin Sorduğu Sorular', 'Customer Questions')}
                    </div>
                    <ul className="space-y-1.5">
                      {faqResult.insights.customerQuestions.map((q, i) => (
                        <li
                          key={i}
                          className="rounded-lg bg-sky-50 px-2.5 py-1.5 text-[11px] text-sky-950 leading-snug"
                        >
                          “{q}”
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {faqResult.insights.positiveHighlights.length > 0 && (
                  <div className="rounded-xl border border-emerald-200 bg-white p-3 space-y-1.5">
                    <div className="text-[11px] font-bold text-emerald-900">
                      {tr(lang, 'Müşterilerin En Sevdiği Yönler', 'What Buyers Love')}
                    </div>
                    <ul className="space-y-1.5">
                      {faqResult.insights.positiveHighlights.map((q, i) => (
                        <li
                          key={i}
                          className="rounded-lg bg-emerald-50/80 px-2.5 py-1.5 text-[11px] text-emerald-950 leading-snug"
                        >
                          “{q}”
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {faqResult && (
              <div className="rounded-xl bg-[#0B3B36] text-white p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-emerald-300">
                    {tr(lang, 'İlana Yapıştırılacak Hazır Metin', 'Ready-to-Paste Listing FAQ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyWithFeedback(faqResult.faqParagraph, 'faq')}
                    className="inline-flex items-center gap-1 rounded bg-white px-2.5 py-1 text-[10px] font-bold text-[#0B3B36] shrink-0"
                  >
                    {copiedKey === 'faq' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>
                      {copiedKey === 'faq' ? tr(lang, 'Kopyalandı', 'Copied') : tr(lang, 'Kopyala', 'Copy')}
                    </span>
                  </button>
                </div>
                {faqResult.detectedTopics.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {faqResult.detectedTopics.map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] text-emerald-100"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                <pre className="whitespace-pre-wrap font-sans text-[11px] text-emerald-50 leading-relaxed">
                  {faqResult.faqParagraph}
                </pre>
              </div>
            )}

            {/* v1.7 Single Customer Question Ready-to-Send Reply */}
            <div className="rounded-xl border border-emerald-200 bg-white p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#0B3B36]">
                  {tr(lang, 'Hazır Müşteri Sorusu Yanıtlayıcı', 'Instant Buyer Question Reply')}
                </span>
                {replyModel && (
                  <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-800">
                    {replyModel}
                  </span>
                )}
              </div>
              <textarea
                rows={2}
                value={singleQuestion}
                onChange={(e) => setSingleQuestion(e.target.value)}
                placeholder={tr(lang, 'Müşterinin sorusunu yapıştırın (ör. Kalıbı dar mı?)...', 'Paste a customer question (e.g., Does it run small?)...')}
                className="w-full rounded-lg border border-zinc-300 p-2 text-[11px]"
              />
              <button
                type="button"
                onClick={() => void handleGenerateSingleReply()}
                disabled={replyLoading || !singleQuestion.trim()}
                className="w-full rounded-lg bg-[#0B3B36] py-1.5 text-[11px] font-bold text-white hover:bg-[#082c28] disabled:opacity-50"
              >
                {replyLoading
                  ? tr(lang, 'Yanıt Hazırlanıyor...', 'Generating Reply...')
                  : tr(lang, 'Nazik & İade Önleyici Yanıt Üret', 'Generate Polite Reply')}
              </button>
              {replyText && (
                <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-2.5 space-y-1.5">
                  <p className="text-[11px] text-emerald-950 leading-relaxed">{replyText}</p>
                  <button
                    type="button"
                    onClick={() => copyWithFeedback(replyText, 'single-reply')}
                    className="inline-flex items-center gap-1 rounded bg-white border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-900 hover:bg-emerald-100"
                  >
                    {copiedKey === 'single-reply' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedKey === 'single-reply' ? tr(lang, 'Kopyalandı', 'Copied') : tr(lang, 'Yanıtı Kopyala', 'Copy Reply')}</span>
                  </button>
                </div>
              )}
            </div>

            <details
              open={!faqResult}
              className="rounded-xl border border-zinc-200 bg-white p-3 space-y-2"
            >
              <summary className="cursor-pointer text-[11px] font-bold text-zinc-700">
                {extractedReviewCount && extractedReviewCount > 0
                  ? tr(
                      lang,
                      `Okunan ham yorumları gör / düzenle (${extractedReviewCount})`,
                      `View / edit extracted reviews (${extractedReviewCount})`,
                    )
                  : tr(lang, 'Elle yorum veya soru yapıştır', 'Paste reviews or questions manually')}
              </summary>
              <div className="pt-2 space-y-2">
                <textarea
                  rows={4}
                  value={reviewsInput}
                  onChange={(e) => setReviewsInput(e.target.value)}
                  placeholder={tr(
                    lang,
                    'Her satıra bir müşteri yorumu veya sorusu...',
                    'One customer review or question per line...',
                  )}
                  className="w-full rounded-lg border border-zinc-300 p-2 text-xs"
                />
                <button
                  type="button"
                  onClick={handleGenerateFaqManual}
                  className="w-full rounded-lg bg-zinc-900 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                >
                  {tr(lang, 'Bu Yorumları Analiz Et', 'Analyze These Reviews')}
                </button>
              </div>
            </details>
          </div>
        )}

        {/* MODULE 4: COMPETITOR COMPARE */}
        {tab === 'compare' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => pinForCompare('A')}
                className="rounded-xl border border-emerald-300 bg-emerald-50 py-2 text-[11px] font-bold text-[#0B3B36] hover:bg-emerald-100"
              >
                {tr(lang, '+ Ürün A Olarak Sabitle', '+ Pin as Product A')}
              </button>
              <button
                type="button"
                onClick={() => pinForCompare('B')}
                className="rounded-xl border border-sky-300 bg-sky-50 py-2 text-[11px] font-bold text-sky-900 hover:bg-sky-100"
              >
                {tr(lang, '+ Rakip B Olarak Sabitle', '+ Pin as Competitor B')}
              </button>
            </div>

            {!compareA && !compareB ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-5 text-center text-xs text-zinc-500">
                {lang === 'en' ? (
                  <>
                    Audit your product in <strong>Product</strong> and pin it as <strong>A</strong>;
                    then audit a competitor and pin it as <strong>B</strong> to compare side by side.
                  </>
                ) : (
                  <>
                    Önce <strong>Ürün</strong> sekmesinden kendi ürününüzü denetleyip <strong>A</strong>{' '}
                    olarak sabitleyin; ardından rakip ürüne geçip denetleyerek <strong>B</strong> olarak
                    sabitleyin. İki ilan yan yana kıyaslanır.
                  </>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden text-xs">
                <div className="grid grid-cols-3 bg-zinc-50 border-b border-zinc-200 font-bold text-[10px] uppercase text-zinc-500">
                  <div className="p-2.5">{tr(lang, 'Metrik', 'Metric')}</div>
                  <div className="p-2.5 text-emerald-800 truncate">
                    A: {compareA?.title.slice(0, 16) ?? tr(lang, 'Boş', 'Empty')}
                  </div>
                  <div className="p-2.5 text-sky-800 truncate">
                    B: {compareB?.title.slice(0, 16) ?? tr(lang, 'Boş', 'Empty')}
                  </div>
                </div>
                {[
                  {
                    label: tr(lang, 'Kalite Puanı', 'Quality Score'),
                    a: compareA ? `${compareA.qualityScore}/100` : '—',
                    b: compareB ? `${compareB.qualityScore}/100` : '—',
                  },
                  {
                    label: tr(lang, 'SEO & Satış', 'SEO & Sales'),
                    a: compareA ? `${compareA.seoScore}/100` : '—',
                    b: compareB ? `${compareB.seoScore}/100` : '—',
                  },
                  {
                    label: tr(lang, 'Fiyat', 'Price'),
                    a: compareA?.priceTry ? `${compareA.priceTry.toLocaleString('tr-TR')} ${formatCurrencyLabel(compareA.currency)}` : '—',
                    b: compareB?.priceTry ? `${compareB.priceTry.toLocaleString('tr-TR')} ${formatCurrencyLabel(compareB.currency)}` : '—',
                  },
                  {
                    label: tr(lang, 'Görsel Sayısı', 'Image Count'),
                    a: compareA ? `${compareA.imageCount} ${tr(lang, 'adet', 'pcs')}` : '—',
                    b: compareB ? `${compareB.imageCount} ${tr(lang, 'adet', 'pcs')}` : '—',
                  },
                  {
                    label: tr(lang, 'Açıklama', 'Description'),
                    a: compareA ? `${compareA.descLength} ${tr(lang, 'krk', 'chars')}` : '—',
                    b: compareB ? `${compareB.descLength} ${tr(lang, 'krk', 'chars')}` : '—',
                  },
                  {
                    label: tr(lang, 'Açık Hata', 'Open Issues'),
                    a: compareA ? `${compareA.findingCount}` : '—',
                    b: compareB ? `${compareB.findingCount}` : '—',
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-3 border-b border-zinc-100 last:border-0 text-[11px]"
                  >
                    <div className="p-2.5 font-medium text-zinc-600">{row.label}</div>
                    <div className="p-2.5 font-mono font-semibold text-zinc-900">{row.a}</div>
                    <div className="p-2.5 font-mono font-semibold text-zinc-900">{row.b}</div>
                  </div>
                ))}
              </div>
            )}

            {/* v1.7 Visual Gallery Compare & Shot-List Checklist */}
            {(compareA || compareB) && (() => {
              const target = compareA || compareB!;
              const checklist = buildImageShotChecklist(
                compareA?.imageCount ?? 0,
                compareB ? compareB.imageCount : null,
                target.sector as any,
                lang,
              );
              return (
                <div className="rounded-xl border border-sky-200 bg-white p-3.5 space-y-2.5">
                  <div className="text-xs font-bold text-sky-950">
                    {tr(lang, 'Görsel Kıyası & Eksik Çekim Listesi', 'Gallery Compare & Shot List')}
                  </div>
                  {(compareA?.imageUrls?.length || compareB?.imageUrls?.length) ? (
                    <div className="space-y-2">
                      {compareA?.imageUrls?.length ? (
                        <div>
                          <div className="text-[9.5px] font-bold text-emerald-800 mb-1">A ({compareA.imageCount})</div>
                          <div className="flex gap-1 overflow-x-auto">
                            {compareA.imageUrls.map((u, idx) => (
                              <img key={idx} src={u} alt="" className="h-10 w-10 rounded object-cover border border-emerald-200 shrink-0" />
                            ))}
                          </div>
                        </div>
                      ) : null}
                      {compareB?.imageUrls?.length ? (
                        <div>
                          <div className="text-[9.5px] font-bold text-sky-800 mb-1">B ({compareB.imageCount})</div>
                          <div className="flex gap-1 overflow-x-auto">
                            {compareB.imageUrls.map((u, idx) => (
                              <img key={idx} src={u} alt="" className="h-10 w-10 rounded object-cover border border-sky-200 shrink-0" />
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                  <p className="text-[10.5px] text-zinc-700 leading-snug">{checklist.gapNote}</p>
                  <ul className="space-y-1 text-[10px] text-sky-950">
                    {checklist.shotIdeas.map((idea, idx) => (
                      <li key={idx} className="rounded bg-sky-50 border border-sky-100 px-2 py-1">
                        • {idea}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })()}

            {/* v1.6 Competitor Watchlist */}
            <div className="rounded-xl border border-zinc-200 bg-white p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-900 inline-flex items-center gap-1.5">
                  <BookmarkCheck className="h-3.5 w-3.5 text-[#0B3B36]" />
                  {tr(lang, 'Rakip Fiyat Takip Listesi', 'Price Watchlist')} ({watchlist.length})
                </span>
                <span className="text-[9.5px] text-zinc-400">
                  {tr(lang, 'Cihazda saklanır', 'Stored locally')}
                </span>
              </div>
              {watchlist.length === 0 ? (
                <p className="text-[11px] text-zinc-500 leading-relaxed">
                  {tr(
                    lang,
                    'Ürün sekmesinde fiyatı okunan herhangi bir üründe “Takibe Al” butonuna basın; tekrar ziyaret ettiğinizde fiyat değişimi burada otomatik güncellenir.',
                    'Click “Watch” on any audited product to track its price changes automatically here when revisited.',
                  )}
                </p>
              ) : (
                <div className="space-y-1.5 max-h-60 overflow-y-auto">
                  {watchlist.map((item) => {
                    const pct = getWatchlistChangePct(item);
                    const currLbl = formatCurrencyLabel(item.currency);
                    return (
                      <div
                        key={item.urlKey}
                        className="rounded-lg border border-zinc-100 bg-[#FAFAF9] px-2.5 py-2 flex items-center justify-between gap-2 text-[11px]"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-zinc-900 truncate">{item.title}</div>
                          <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-500 mt-0.5">
                            <span>{item.lastPrice.toLocaleString('tr-TR')} {currLbl}</span>
                            {pct !== 0 ? (
                              <span className={`rounded px-1 font-bold ${pct > 0 ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'}`}>
                                {pct > 0 ? '+' : ''}%{pct}
                              </span>
                            ) : (
                              <span className="text-zinc-400">{tr(lang, 'sabit', 'flat')}</span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#0B3B36] hover:underline font-bold text-[10px]"
                            title={tr(lang, 'Ürünü aç', 'Open product')}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => handleRemoveWatchlist(item.urlKey)}
                            className="text-zinc-400 hover:text-rose-600"
                            title={tr(lang, 'Takipten çıkar', 'Remove')}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {compareA && compareB && (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleCompareAiAdvice}
                  disabled={compareAiLoading}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0B3B36] py-2.5 text-xs font-semibold text-white hover:bg-[#082c28] disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  <span>
                    {compareAiLoading
                      ? tr(lang, 'AI Strateji Hazırlıyor...', 'Generating AI Strategy...')
                      : tr(lang, 'Rakibi Nasıl Geçerim? (AI Öneri)', 'How to Beat Competitor? (AI Advice)')}
                  </span>
                </button>

                {compareAdvice && (
                  <div className="rounded-xl border border-emerald-200 bg-white p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0B3B36]">
                        {tr(lang, 'AI Rekabet Özeti', 'AI Strategy Summary')}
                      </span>
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-900">
                        {compareAdvice.usedModel}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-zinc-800 leading-relaxed">
                      {compareAdvice.headline}
                    </p>
                    <ul className="space-y-1.5">
                      {compareAdvice.actions.map((act, i) => (
                        <li
                          key={i}
                          className="rounded-lg bg-emerald-50/70 border border-emerald-100 px-2.5 py-1.5 text-[11px] text-emerald-950 leading-snug"
                        >
                          {i + 1}. {act}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* SETTINGS */}
        {tab === 'settings' && (
          <div className="space-y-3">
            {/* LICENSE & PLAN CARD */}
            <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B3B36] text-emerald-300 shrink-0">
                    <KeyRound className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-zinc-900">
                      {tr(lang, 'Lisans & Paket', 'License & Plan')}
                    </h2>
                    <p className="text-[10px] text-zinc-500">
                      {isPro
                        ? `${license?.plan === 'TEAM' ? tr(lang, 'Ajans & Ekip', 'Agency & Team') : 'ShopLens Pro'} • ${license?.activeDevices ?? 1}/${license?.maxDevices ?? 1} ${tr(lang, 'cihaz aktif', 'devices active')}`
                        : tr(
                            lang,
                            `Ücretsiz Paket • Bugün ${usedToday}/${FREE_DAILY_AUDIT_LIMIT} denetim`,
                            `Free Plan • ${usedToday}/${FREE_DAILY_AUDIT_LIMIT} audits today`,
                          )}
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                    isPro
                      ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                      : 'bg-zinc-100 text-zinc-600 border border-zinc-200'
                  }`}
                >
                  {translatePlanBadge(lang, planBadgeLabel)}
                </span>
              </div>

              {license && isPro ? (
                <div className="space-y-2.5">
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] text-emerald-950 space-y-0.5">
                    <div className="font-mono font-bold">{license.code}</div>
                    <div className="text-[10px] text-emerald-800">
                      {tr(lang, 'Son doğrulama:', 'Last verified:')}{' '}
                      {new Date(license.verifiedAt).toLocaleDateString(lang === 'en' ? 'en-US' : 'tr-TR')}{' '}
                      {tr(lang, '(7 günde bir otomatik kontrol edilir)', '(auto-checked every 7 days)')}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => void handleVerifyLicenseNow()}
                      disabled={licenseBusy}
                      className="rounded-lg border border-[#0B3B36] bg-white py-1.5 text-[11px] font-semibold text-[#0B3B36] hover:bg-emerald-50 disabled:opacity-50"
                    >
                      {licenseBusy
                        ? tr(lang, 'Kontrol...', 'Checking...')
                        : tr(lang, 'Şimdi Doğrula', 'Verify Now')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRemoveLicense()}
                      disabled={licenseBusy}
                      className="rounded-lg border border-rose-200 bg-rose-50 py-1.5 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-50"
                    >
                      {tr(lang, 'Lisansı Kaldır', 'Remove License')}
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={(e) => void handleActivateLicense(e)} className="space-y-2.5">
                  <input
                    type="text"
                    value={licenseCodeInput}
                    onChange={(e) => setLicenseCodeInput(e.target.value.toUpperCase())}
                    placeholder="SL-PRO-XXXX-XXXX"
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-xs tracking-wide uppercase"
                  />
                  <button
                    type="submit"
                    disabled={licenseBusy || !licenseCodeInput.trim()}
                    className="w-full rounded-lg bg-[#0B3B36] py-2 text-xs font-semibold text-white hover:bg-[#082c28] disabled:opacity-50"
                  >
                    {licenseBusy
                      ? tr(lang, 'Doğrulanıyor...', 'Verifying...')
                      : tr(lang, 'Lisansı Aktif Et', 'Activate License')}
                  </button>
                  <div className="flex items-center justify-between text-[10px] text-zinc-500">
                    <span>
                      {tr(
                        lang,
                        'Sınırsız denetim, Piyasa, Mağaza, Excel & AI',
                        'Unlimited audits, Market, Store, CSV & AI',
                      )}
                    </span>
                    <a
                      href={SHOPLENS_PRICING_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 font-bold text-[#0B3B36] hover:underline shrink-0"
                    >
                      {tr(lang, 'Satın Al', 'Buy')} <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  </div>
                </form>
              )}

              {licenseNotice && (
                <div
                  className={`rounded-lg border px-2.5 py-2 text-[11px] leading-relaxed ${
                    licenseNotice.ok
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-rose-200 bg-rose-50 text-rose-800'
                  }`}
                >
                  {licenseNotice.message}
                </div>
              )}
            </div>

            {/* WHITE-LABEL AGENCY PDF BRANDING */}
            <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-2">
              <div className="text-xs font-bold text-zinc-900">
                {tr(lang, 'Ajans / Markalı PDF Rapor Adı (Opsiyonel)', 'Agency / Branded PDF Name (Optional)')}
              </div>
              <p className="text-[10.5px] text-zinc-500">
                {tr(
                  lang,
                  'Rapor → Markalı PDF Rapor çıktısında üst başlıkta görünür.',
                  'Shown in the header of Report → Branded PDF Report exports.',
                )}
              </p>
              <input
                type="text"
                value={agencyName}
                onChange={(e) => handleSaveAgencyName(e.target.value)}
                placeholder={tr(lang, 'Örn: Kuzey E-Ticaret Danışmanlık', 'e.g., North E-Commerce Agency')}
                className="w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-xs"
              />
            </div>

            <form onSubmit={saveSettings} className="space-y-3">
            <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-3">
              <div>
                <h2 className="text-sm font-bold text-zinc-900">
                  {tr(lang, 'Yapay Zekâ & Çalışma Modu', 'AI & Working Mode')}
                </h2>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  {tr(
                    lang,
                    'ShopLens anahtarsız anında çalışır. İsterseniz kendi Google Gemini veya OpenAI API anahtarınızı girerek AI destekli analiz, SEO ve SSS özetini açabilirsiniz.',
                    'ShopLens works instantly without a key. Optionally add your own Google Gemini or OpenAI API key to unlock AI audits, SEO, and FAQ summaries.',
                  )}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-1 rounded-lg bg-zinc-100 p-1 text-[10px] font-bold">
                {(
                  [
                    { id: 'local', label: tr(lang, 'Yerel', 'Local') },
                    { id: 'byok', label: tr(lang, 'Kendi AI', 'BYOK AI') },
                    { id: 'cloud', label: tr(lang, 'Bulut API', 'Cloud API') },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setAiMode(m.id);
                      setByokTestResult(null);
                      persistAiSettings({ aiMode: m.id });
                    }}
                    className={`rounded-md py-1.5 transition-colors ${
                      aiMode === m.id
                        ? 'bg-[#0B3B36] text-white shadow-2xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {aiMode === 'local' && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-[11px] text-emerald-900 leading-relaxed">
                  {lang === 'en' ? (
                    <><strong>Free Local Mode is active.</strong> 12 category rules, SEO drafts, profit calculator, review miner, and store scan run directly in your browser without any API key or server.</>
                  ) : (
                    <><strong>Ücretsiz Yerel Mod aktif.</strong> Hiçbir API anahtarı veya sunucu gerekmeden 12 kategori kuralı, SEO taslağı, kâr hesabı, yorum analizi ve mağaza taraması doğrudan tarayıcınızda çalışır.</>
                  )}
                </div>
              )}

              {aiMode === 'byok' && (
                <div className="space-y-3 pt-1">
                  {!isPro && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 flex items-start gap-2 text-[11px] text-amber-950">
                      <Lock className="h-3.5 w-3.5 text-amber-700 shrink-0 mt-0.5" />
                      <span>
                        {lang === 'en' ? (
                          <><strong>Pro Feature:</strong> Activate your license above to use your own Gemini/OpenAI key. You can test your key right now.</>
                        ) : (
                          <><strong>Pro Özelliği:</strong> Kendi Gemini/OpenAI anahtarınızı kullanmak için yukarıdan lisansınızı aktif edin. Anahtarınızı şimdiden test edebilirsiniz.</>
                        )}
                      </span>
                    </div>
                  )}
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                      {tr(lang, 'AI Sağlayıcısı', 'AI Provider')}
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['gemini', 'openai'] as const).map((prov) => (
                        <button
                          key={prov}
                          type="button"
                          onClick={() => {
                            const nextModel = getDefaultModel(prov);
                            setByokProvider(prov);
                            setByokModel(nextModel);
                            setByokTestResult(null);
                            persistAiSettings({ byokProvider: prov, byokModel: nextModel });
                          }}
                          className={`rounded-lg border py-2 text-[11px] font-bold transition-colors ${
                            byokProvider === prov
                              ? 'border-[#0B3B36] bg-emerald-50 text-[#0B3B36]'
                              : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
                          }`}
                        >
                          {BYOK_PROVIDER_LABELS[prov]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-700">Model</label>
                    <select
                      value={byokModel}
                      onChange={(e) => {
                        const nextModel = e.target.value;
                        setByokModel(nextModel);
                        setByokTestResult(null);
                        persistAiSettings({ byokModel: nextModel });
                      }}
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs"
                    >
                      {BYOK_MODELS[byokProvider].map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-700">
                      {BYOK_PROVIDER_LABELS[byokProvider]} API Anahtarı
                    </label>
                    <div className="relative mt-1">
                      <input
                        type={showByokKey ? 'text' : 'password'}
                        value={byokApiKey}
                        onChange={(e) => {
                          const val = e.target.value;
                          setByokApiKey(val);
                          setByokTestResult(null);
                          persistAiSettings({ byokApiKey: val });
                        }}
                        placeholder={byokProvider === 'gemini' ? 'AIza...' : 'sk-...'}
                        className="w-full rounded-lg border border-zinc-300 pl-3 pr-9 py-1.5 text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowByokKey((prev) => !prev)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                        title={showByokKey ? tr(lang, 'Gizle', 'Hide') : tr(lang, 'Göster', 'Show')}
                      >
                        {showByokKey ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                    <div className="mt-1 text-[10px] text-zinc-500">
                      {byokProvider === 'gemini' ? (
                        <>
                          {tr(lang, 'Anahtar:', 'Key:')}{' '}
                          <a
                            href="https://aistudio.google.com/apikey"
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#0B3B36] underline font-medium"
                          >
                            aistudio.google.com/apikey
                          </a>{' '}
                          {tr(lang, '(ücretsiz oluşturabilirsiniz)', '(create a free key)')}
                        </>
                      ) : (
                        <>
                          {tr(lang, 'Anahtar:', 'Key:')}{' '}
                          <a
                            href="https://platform.openai.com/api-keys"
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#0B3B36] underline font-medium"
                          >
                            platform.openai.com/api-keys
                          </a>
                        </>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleTestByok}
                    disabled={testingByok || !byokApiKey.trim()}
                    className="w-full rounded-lg border border-[#0B3B36] bg-white py-1.5 text-xs font-semibold text-[#0B3B36] hover:bg-emerald-50 disabled:opacity-50"
                  >
                    {testingByok ? tr(lang, 'Test Ediliyor...', 'Testing...') : tr(lang, 'Bağlantıyı Test Et', 'Test Connection')}
                  </button>

                  {byokTestResult && (
                    <div
                      className={`rounded-lg border px-2.5 py-2 text-[11px] leading-relaxed break-words ${
                        byokTestResult.ok
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                          : 'border-rose-200 bg-rose-50 text-rose-800'
                      }`}
                    >
                      {byokTestResult.message}
                    </div>
                  )}

                  <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-[10px] text-amber-900 leading-relaxed">
                    <strong>{tr(lang, 'Güvenlik Notu:', 'Security Note:')}</strong>{' '}
                    {tr(
                      lang,
                      `API anahtarınız yalnızca bu tarayıcıda (chrome.storage.local) saklanır ve doğrudan ${BYOK_PROVIDER_LABELS[byokProvider]} servisine gönderilir.`,
                      `Your API key is stored only in this browser (chrome.storage.local) and sent directly to ${BYOK_PROVIDER_LABELS[byokProvider]}.`,
                    )}
                  </div>
                </div>
              )}

              {aiMode === 'cloud' && (
                <div className="space-y-3 pt-1">
                  <p className="text-[11px] text-zinc-500">
                    {tr(
                      lang,
                      'İsteğe bağlı kendi Bulut API adresinizi ve anahtarınızı bağlayın.',
                      'Connect your optional Cloud API endpoint and key.',
                    )}
                  </p>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-700">
                      {tr(lang, 'API Adresi', 'API URL')}
                    </label>
                    <input
                      type="url"
                      value={apiUrl}
                      onChange={(e) => setApiUrl(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-700">
                      {tr(lang, 'ShopLens API Anahtarı (X-API-Key)', 'ShopLens API Key (X-API-Key)')}
                    </label>
                    <input
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="ik_live_..."
                      className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-mono"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full rounded-lg bg-[#0B3B36] py-2 text-xs font-semibold text-white hover:bg-[#082c28]"
              >
                {tr(lang, 'Ayarları Kaydet', 'Save Settings')}
              </button>
              {savedNotice && (
                <p className="text-xs text-emerald-700 font-semibold text-center">
                  {tr(lang, '✓ Ayarlar kaydedildi.', '✓ Settings saved.')}
                </p>
              )}
            </div>
            </form>
          </div>
        )}

        {/* HISTORY */}
        {tab === 'history' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-zinc-700 uppercase tracking-wider">
                {tr(lang, `Son Denetimler (${history.length})`, `Recent Audits (${history.length})`)}
              </h2>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={clearHistory}
                  className="inline-flex items-center gap-1 text-[11px] text-rose-600 hover:underline"
                >
                  <Trash2 className="h-3 w-3" /> {tr(lang, 'Temizle', 'Clear')}
                </button>
              )}
            </div>
            {history.length === 0 ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-6 text-center text-xs text-zinc-500">
                {tr(lang, 'Henüz denetim geçmişi yok.', 'No audit history yet.')}
              </div>
            ) : (
              history.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-zinc-200 bg-white p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-900 truncate">{h.title}</div>
                    <div className="text-[10px] text-zinc-400 mt-0.5">
                      {new Date(h.auditedAt).toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR')} • SEO {h.seoScore}/100 •{' '}
                      {h.findingCount} {tr(lang, 'bulgu', 'issues')}
                    </div>
                  </div>
                  <QualityScoreBadge score={h.score} showLabel={false} />
                </div>
              ))
            )}
          </div>
        )}

        {/* STORE SCAN */}
        {tab === 'store' && (
          <div className="space-y-3">
            {!isPro ? (
              <div className="rounded-xl border border-emerald-200 bg-white p-5 text-center space-y-3">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B3B36] text-emerald-300">
                  <Lock className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-zinc-900">
                    {tr(lang, 'Mağaza Toplu Tarama — Pro Özelliği', 'Bulk Store Scan — Pro Feature')}
                  </h2>
                      <p className="text-[11px] text-zinc-500 leading-relaxed">
                        {tr(
                          lang,
                          'Tek tıkla 60+ ürün kartının puan, fiyat ve başlık risklerini tarayıp Excel (CSV) olarak indirmek için ShopLens Pro veya Ekip lisansınızı aktif edin. 499 TL tek seferlik — sadece 2–3 iadeyi önleseniz kendini amorti eder.',
                          'Activate ShopLens Pro or Team to scan 60+ product cards for score, price, and title risks and export to Excel (CSV). One-time license — pays for itself in 2–3 prevented returns.',
                        )}
                      </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('settings')}
                    className="rounded-xl bg-[#0B3B36] py-2 text-xs font-semibold text-white hover:bg-[#082c28]"
                  >
                    {tr(lang, 'Lisans Gir', 'Enter License')}
                  </button>
                  <a
                    href={SHOPLENS_PRICING_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#0B3B36] py-2 text-xs font-semibold text-[#0B3B36] hover:bg-emerald-50"
                  >
                    <span>{tr(lang, 'Pro Al (499 TL)', 'Get Pro')}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ) : (
            <>
            <button
              type="button"
              onClick={handleScanStorePage}
              disabled={storeScanning}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0B3B36] py-2.5 text-xs font-semibold text-white hover:bg-[#082c28] disabled:opacity-60"
            >
              <Store className="h-4 w-4" />
              <span>
                {storeScanning
                  ? tr(lang, 'Mağaza Ürünleri Okunuyor...', 'Scanning Store Products...')
                  : tr(lang, 'Sayfadaki Mağaza Ürünlerini Tara', 'Scan Store Products on Page')}
              </span>
            </button>

            {storeUrlInfo && (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] text-emerald-900">
                <span className="truncate">
                  {tr(lang, 'Taranan:', 'Scanned:')} <strong>{storeUrlInfo}</strong> ({storeCards.length}{' '}
                  {tr(lang, 'ürün', 'items')})
                </span>
                {storeCards.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportStoreCsv}
                    className="shrink-0 inline-flex items-center gap-1 rounded-md bg-[#0B3B36] px-2 py-1 text-[10px] font-bold text-white hover:bg-[#082c28]"
                  >
                    <Download className="h-3 w-3" />
                    Excel
                  </button>
                )}
              </div>
            )}

            {/* v1.7 Search Page Opportunity & Top Keywords Analyzer */}
            {searchOpp && searchOpp.totalListings >= 2 && (
              <div className="rounded-xl border border-emerald-200 bg-white p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0B3B36]">
                    {tr(lang, 'Arama Fırsat & Kelime Analizi', 'Search Opportunity & Keywords')}
                  </span>
                  <span className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                    searchOpp.opportunityScore >= 65
                      ? 'bg-emerald-100 text-emerald-900'
                      : 'bg-amber-100 text-amber-900'
                  }`}>
                    {tr(lang, 'Fırsat', 'Score')}: {searchOpp.opportunityScore}/100
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                  <div className="rounded-lg bg-zinc-50 border border-zinc-200 py-1.5 px-1">
                    <div className="text-zinc-500">{tr(lang, 'Medyan Fiyat', 'Median')}</div>
                    <div className="font-mono font-extrabold text-zinc-900">
                      {searchOpp.medianPrice !== null
                        ? `${searchOpp.medianPrice.toLocaleString('tr-TR', { maximumFractionDigits: 0 })} ${formatCurrencyLabel(storeCurrency)}`
                        : '—'}
                    </div>
                  </div>
                  <div className="rounded-lg bg-zinc-50 border border-zinc-200 py-1.5 px-1">
                    <div className="text-zinc-500">{tr(lang, 'Ort. Puan', 'Avg Rating')}</div>
                    <div className="font-mono font-extrabold text-amber-700">
                      {searchOpp.avgRating !== null ? `★ ${searchOpp.avgRating}` : '—'}
                    </div>
                  </div>
                  <div className="rounded-lg bg-rose-50 border border-rose-200 py-1.5 px-1">
                    <div className="text-rose-700">{tr(lang, '< 4.2★ Rakip', 'Weak (<4.2★)')}</div>
                    <div className="font-mono font-extrabold text-rose-900">{searchOpp.lowRatingCount}</div>
                  </div>
                </div>
                <p className="text-[10.5px] text-zinc-700 leading-snug">
                  {lang === 'en' ? searchOpp.gapSummaryEn : searchOpp.gapSummaryTr}
                </p>
                {searchOpp.topKeywords.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold text-zinc-500 uppercase">
                      {tr(lang, 'En Çok Kullanılan Kelimeler', 'Top Repeating Keywords')}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {searchOpp.topKeywords.map((kw) => (
                        <button
                          key={kw.word}
                          type="button"
                          onClick={() => copyWithFeedback(kw.word, `kw-${kw.word}`)}
                          className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-950 hover:bg-emerald-100"
                        >
                          {kw.word} <span className="font-mono opacity-60">×{kw.count}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {storeMin !== null && storeMax !== null && storeAvg !== null && (
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 py-2 px-1">
                  <div className="text-[9px] font-semibold text-emerald-800 uppercase">
                    {tr(lang, 'En Düşük', 'Lowest')}
                  </div>
                  <div className="font-mono text-xs font-extrabold text-emerald-950 mt-0.5">
                    {storeMin.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} {formatCurrencyLabel(storeCurrency)}
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white py-2 px-1">
                  <div className="text-[9px] font-semibold text-zinc-500 uppercase">
                    {tr(lang, 'Ortalama', 'Average')}
                  </div>
                  <div className="font-mono text-xs font-extrabold text-zinc-900 mt-0.5">
                    {storeAvg.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} {formatCurrencyLabel(storeCurrency)}
                  </div>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 py-2 px-1">
                  <div className="text-[9px] font-semibold text-amber-800 uppercase">
                    {tr(lang, 'En Yüksek', 'Highest')}
                  </div>
                  <div className="font-mono text-xs font-extrabold text-amber-950 mt-0.5">
                    {storeMax.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} {formatCurrencyLabel(storeCurrency)}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {storeCards.map((card, i) => (
                <div
                  key={`${card.title}-${i}`}
                  className="rounded-xl border border-zinc-200 bg-white p-3 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {card.brand && (
                          <span className="text-[10px] font-bold text-emerald-800">
                            {card.brand}
                          </span>
                        )}
                        {card.priceTry !== undefined && (
                          <span className="rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                            {card.priceTry.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} {formatCurrencyLabel(storeCurrency)}
                          </span>
                        )}
                        {card.rating !== undefined && (
                          <span className="text-[10px] font-mono font-semibold text-amber-700">
                            ★ {card.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-semibold text-zinc-900 line-clamp-2">
                        {card.title}
                      </div>
                    </div>
                    <QualityScoreBadge score={card.quickScore} showLabel={false} />
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={card.issue ? 'text-amber-700 font-medium' : 'text-emerald-700'}>
                      {card.issue ?? tr(lang, 'Ön kontrol temiz — detay için ürünü açın', 'Quick check clean — open product for full audit')}
                    </span>
                    {card.productUrl && (
                      <a
                        href={card.productUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 text-[#0B3B36] font-semibold hover:underline shrink-0"
                      >
                        {tr(lang, 'Aç', 'Open')} <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* v1.6 Agency & Team: Sequential Batch URL Audit (up to 20 URLs) */}
            <div className="rounded-xl border border-emerald-200 bg-white p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0B3B36]">
                  {tr(lang, 'URL Listesi Toplu Denetim (Ajans & Ekip)', 'Batch URL Audit (Agency & Team)')}
                </span>
                <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-900">
                  TEAM
                </span>
              </div>
              {!isTeam ? (
                <div className="rounded-lg bg-zinc-50 border border-zinc-200 p-3 space-y-2 text-[11px] text-zinc-600">
                  <p>
                    {tr(
                      lang,
                      '20 adede kadar ürün linkini alt alta yapıştırın; ShopLens arka planda sırayla açıp Kalite, SEO ve bulgu sayısını tek Excel tablosunda toplasın.',
                      'Paste up to 20 product URLs to audit sequentially in background tabs and export one CSV summary.',
                    )}
                  </p>
                  <a
                    href={SHOPLENS_PRICING_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0B3B36] px-3 py-1.5 text-[10.5px] font-bold text-white hover:bg-[#082c28]"
                  >
                    <span>{tr(lang, 'Ekip Paketine Geç (1.299 TL)', 'Upgrade to Team (1,299 TL)')}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ) : (
                <div className="space-y-2">
                  <textarea
                    rows={3}
                    value={batchInput}
                    onChange={(e) => setBatchInput(e.target.value)}
                    placeholder={tr(lang, 'Her satıra 1 ürün URL’si (maks. 20)...', 'One product URL per line (max 20)...')}
                    className="w-full rounded-lg border border-zinc-300 p-2 font-mono text-[10px]"
                  />
                  {/etsy\.com/i.test(batchInput) && (
                    <label className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[10px] text-amber-950 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={etsySafeSkip}
                        onChange={(e) => setEtsySafeSkip(e.target.checked)}
                        className="mt-0.5 accent-[#0B3B36]"
                      />
                      <span>
                        <strong>{tr(lang, 'Etsy Güvenli Mod:', 'Etsy Safe Mode:')}</strong>{' '}
                        {tr(
                          lang,
                          'Etsy linklerini otomatik atla (önerilir). İşaret kaldırılırsa her link arasında 3.5 sn beklenir.',
                          'Skip Etsy URLs automatically (recommended). If unchecked, waits 3.5s between tabs.',
                        )}
                      </span>
                    </label>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void handleRunBatchAudit()}
                      disabled={batchRunning}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B3B36] py-2 text-[11px] font-bold text-white hover:bg-[#082c28] disabled:opacity-60"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>{batchRunning ? tr(lang, 'Taranıyor...', 'Auditing...') : tr(lang, 'Sıralı Denetle', 'Run Batch Audit')}</span>
                    </button>
                    {batchRunning ? (
                      <button
                        type="button"
                        onClick={() => {
                          batchCancelRef.current = true;
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-2 text-[11px] font-bold text-white hover:bg-rose-700"
                      >
                        <Square className="h-3 w-3" />
                        {tr(lang, 'Durdur', 'Stop')}
                      </button>
                    ) : batchResults.length > 0 && (
                      <button
                        type="button"
                        onClick={handleExportBatchCsv}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#0B3B36] px-3 py-2 text-[11px] font-bold text-[#0B3B36] hover:bg-emerald-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        CSV
                      </button>
                    )}
                  </div>
                  {batchProgress && (
                    <div className="space-y-1">
                      <div className="h-1.5 w-full rounded-full bg-zinc-200 overflow-hidden">
                        <div
                          className="h-full bg-[#0B3B36] transition-all"
                          style={{ width: `${batchProgress.total > 0 ? Math.round((batchProgress.done / batchProgress.total) * 100) : 0}%` }}
                        />
                      </div>
                      <div className="text-[10px] text-zinc-500 truncate">
                        {batchProgress.done}/{batchProgress.total} {batchProgress.current ? `• ${batchProgress.current}` : tr(lang, 'Tamamlandı', 'Completed')}
                      </div>
                    </div>
                  )}
                  {batchResults.length > 0 && (
                    <div className="space-y-1 max-h-48 overflow-y-auto">
                      {batchResults.map((r, idx) => (
                        <div key={`${r.url}-${idx}`} className="rounded border border-zinc-100 bg-[#FAFAF9] px-2 py-1.5 flex items-center justify-between gap-2 text-[10px]">
                          <span className="truncate font-medium text-zinc-800">{r.title}</span>
                          {r.error ? (
                            <span className="shrink-0 text-rose-700 font-semibold">{r.error}</span>
                          ) : (
                            <span className="shrink-0 font-mono font-bold text-[#0B3B36]">
                              K:{r.qualityScore} · SEO:{r.seoScore} · {r.findingCount} {tr(lang, 'hata', 'err')}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            </>
            )}
          </div>
        )}

        {/* MAIN PRODUCT AUDIT + SEO + IMAGE RESOLUTION AUDIT */}
        {tab === 'audit' && (
          <>
            <button
              type="button"
              onClick={handleAuditPage}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0B3B36] py-3 text-sm font-semibold text-white shadow-xs hover:bg-[#082c28] disabled:opacity-60"
            >
              <ScanSearch className="h-4 w-4" />
              <span>
                {loading
                  ? tr(lang, 'Sayfa Analiz Ediliyor...', 'Analyzing Page...')
                  : tr(lang, 'Bu Ürünü Denetle', 'Audit This Product')}
              </span>
            </button>

            {!isPro && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-[10px] text-zinc-600">
                <span>
                  {tr(lang, 'Ücretsiz günlük hak:', 'Free daily quota:')}{' '}
                  <strong className={remainingFreeAudits === 0 ? 'text-rose-700' : 'text-[#0B3B36]'}>
                    {remainingFreeAudits}/{FREE_DAILY_AUDIT_LIMIT} {tr(lang, 'kaldı', 'left')}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => setTab('settings')}
                  className="font-bold text-[#0B3B36] hover:underline"
                >
                  {tr(lang, 'Sınırsız Pro →', 'Unlimited Pro →')}
                </button>
              </div>
            )}

            {/* v1.8.1 Quick-Action Welcome Hub: 2x3 Grid + Live Summary Strip + Recent 3 Audits */}
            {!extracted && !loading && (
              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTab('profit')}
                    className="rounded-xl border border-zinc-200 bg-white p-3 text-left hover:border-[#0B3B36] transition-colors space-y-1"
                  >
                    <Calculator className="h-4 w-4 text-emerald-700" />
                    <div className="text-xs font-bold text-zinc-900">
                      {tr(lang, 'Kâr, Desi & ROAS', 'Profit, Desi & ROAS')}
                    </div>
                    <div className="text-[10px] text-zinc-500 leading-snug">
                      {tr(lang, 'Net kâr, barem & kampanya simülatörü', 'Net profit, tiers & campaign sim')}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('reviews')}
                    className="rounded-xl border border-zinc-200 bg-white p-3 text-left hover:border-[#0B3B36] transition-colors space-y-1"
                  >
                    <MessageSquareText className="h-4 w-4 text-sky-700" />
                    <div className="text-xs font-bold text-zinc-900">
                      {tr(lang, 'Yorum & Yanıt', 'Reviews & Reply')}
                    </div>
                    <div className="text-[10px] text-zinc-500 leading-snug">
                      {tr(lang, 'Şikâyet %, SSS & hazır müşteri yanıtı', 'Pareto %, FAQ & ready replies')}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('store')}
                    className="rounded-xl border border-zinc-200 bg-white p-3 text-left hover:border-[#0B3B36] transition-colors space-y-1"
                  >
                    <Store className="h-4 w-4 text-amber-700" />
                    <div className="text-xs font-bold text-zinc-900">
                      {tr(lang, 'Mağaza Tara', 'Store Scan')}
                    </div>
                    <div className="text-[10px] text-zinc-500 leading-snug">
                      {tr(lang, '60 ürüne kadar hızlı risk kontrolü', 'Quick risk check up to 60 items')}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('store')}
                    className="rounded-xl border border-zinc-200 bg-white p-3 text-left hover:border-[#0B3B36] transition-colors space-y-1"
                  >
                    <ScanSearch className="h-4 w-4 text-teal-700" />
                    <div className="text-xs font-bold text-zinc-900">
                      {tr(lang, 'Fırsat & Kelime', 'Keywords & Gaps')}
                    </div>
                    <div className="text-[10px] text-zinc-500 leading-snug">
                      {tr(lang, 'Medyan fiyat & en çok aranan kelimeler', 'Median price & top title keywords')}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('compare')}
                    className="rounded-xl border border-zinc-200 bg-white p-3 text-left hover:border-[#0B3B36] transition-colors space-y-1"
                  >
                    <GitCompare className="h-4 w-4 text-rose-700" />
                    <div className="text-xs font-bold text-zinc-900">
                      {tr(lang, 'Rakip Kıyasla', 'Compare Listings')}
                    </div>
                    <div className="text-[10px] text-zinc-500 leading-snug">
                      {tr(lang, '2 ilan + eksik görsel çekim listesi', '2 listings + missing shot list')}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('compare')}
                    className="rounded-xl border border-zinc-200 bg-white p-3 text-left hover:border-[#0B3B36] transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <BookmarkCheck className="h-4 w-4 text-[#0B3B36]" />
                      {watchlist.length > 0 && (
                        <span className="rounded-full bg-[#0B3B36] px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-200 leading-none">
                          {watchlist.length}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-zinc-900">
                      {tr(lang, 'Fiyat Takip', 'Price Watchlist')}
                    </div>
                    <div className="text-[10px] text-zinc-500 leading-snug">
                      {tr(lang, 'Kayıtlı rakipler & fiyat değişimi (%)', 'Tracked rivals & % price changes')}
                    </div>
                  </button>
                </div>

                {/* Clickable Compact Status Summary Strip */}
                <div className="grid grid-cols-3 divide-x divide-zinc-200 rounded-xl border border-zinc-200 bg-white text-center text-[10px]">
                  <button
                    type="button"
                    onClick={() => setTab('compare')}
                    className="py-2 px-1 text-zinc-600 hover:bg-emerald-50/60 hover:text-[#0B3B36] transition-colors rounded-l-xl"
                  >
                    {tr(lang, 'Takipte:', 'Watching:')} <strong className="font-mono text-zinc-900">{watchlist.length}</strong>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('profit')}
                    className="py-2 px-1 text-zinc-600 hover:bg-emerald-50/60 hover:text-[#0B3B36] transition-colors"
                  >
                    {tr(lang, 'Profil:', 'Profiles:')} <strong className="font-mono text-zinc-900">{costProfiles.length}</strong>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('history')}
                    className="py-2 px-1 text-zinc-600 hover:bg-emerald-50/60 hover:text-[#0B3B36] transition-colors rounded-r-xl"
                  >
                    {tr(lang, 'Geçmiş:', 'History:')} <strong className="font-mono text-zinc-900">{history.length}</strong>
                  </button>
                </div>

                {/* Compact Recent Audits Preview (shown only when history exists) */}
                {history.length > 0 && (
                  <div className="rounded-xl border border-zinc-200 bg-white p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        {tr(lang, 'Son Denetimler', 'Recent Audits')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setTab('history')}
                        className="text-[10px] font-bold text-[#0B3B36] hover:underline"
                      >
                        {tr(lang, 'Tümünü gör →', 'View all →')}
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {history.slice(0, 3).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setTab('history')}
                          className="w-full flex items-center justify-between gap-2 rounded-lg bg-[#FAFAF9] border border-zinc-100 px-2.5 py-1.5 text-left hover:border-emerald-200 transition-colors"
                        >
                          <span className="text-[11px] font-semibold text-zinc-800 truncate">
                            {item.title}
                          </span>
                          <span
                            className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${
                              item.score >= 85
                                ? 'bg-emerald-100 text-emerald-900'
                                : item.score >= 65
                                  ? 'bg-amber-100 text-amber-900'
                                  : 'bg-rose-100 text-rose-900'
                            }`}
                          >
                            {item.score}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {modeNote && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] text-emerald-900">
                {translateModeNote(lang, modeNote)}
              </div>
            )}

            {warnings.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-white p-3 space-y-2">
                <div className="text-xs font-bold text-amber-800">
                  {tr(lang, 'Bazı alanlar okunamadı — elle tamamlayıp yeniden denetleyebilirsiniz:', 'Some fields could not be read — complete them manually and re-audit:')}
                </div>
                <input
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder={tr(lang, 'Ürün başlığı', 'Product title')}
                  className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs"
                />
                <textarea
                  rows={3}
                  value={manualDesc}
                  onChange={(e) => setManualDesc(e.target.value)}
                  placeholder={tr(lang, 'Ürün açıklaması', 'Product description')}
                  className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={handleManualReaudit}
                  className="w-full rounded-lg bg-zinc-900 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800"
                >
                  {tr(lang, 'Elle Tamamlanan Bilgiyle Yeniden Denetle', 'Re-audit with Manual Info')}
                </button>
              </div>
            )}

            {extracted && score !== null && (
              <div className="space-y-3">
                <div className="rounded-xl border border-zinc-200 bg-white p-3.5 space-y-2.5">
                  <h2 className="text-xs font-bold text-zinc-900 line-clamp-2">
                    {extracted.product.title}
                  </h2>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-lg border border-zinc-200 bg-[#FAFAF9] p-2">
                      <div className="text-[10px] font-medium text-zinc-500">
                        {tr(lang, 'İade / Kalite', 'Return / Quality')}
                      </div>
                      <div className="mt-1">
                        <QualityScoreBadge score={score} showLabel={false} />
                      </div>
                    </div>
                    {seoPkg && (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-2">
                        <div className="text-[10px] font-medium text-emerald-800">
                          {tr(lang, 'SEO & Satış', 'SEO & Sales')}
                        </div>
                        <div className="mt-1 font-mono text-sm font-extrabold text-[#0B3B36]">
                          {seoPkg.seoScore}/100
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-zinc-500">
                    <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 font-semibold text-emerald-900">
                      {pageExtras?.platformLabel || MARKETPLACE_DISPLAY_LABELS[extracted.marketplace]}
                    </span>
                    {improvedDraft && (
                      <span className="rounded bg-sky-50 border border-sky-200 px-1.5 py-0.5 font-semibold text-sky-900">
                        {translateSectorLabel(lang, seoPkg?.sector, improvedDraft.sectorLabel)}
                      </span>
                    )}
                    {pageExtras?.priceTry && (
                      <span className="rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 font-mono font-semibold text-amber-900">
                        {pageExtras.priceTry.toLocaleString('tr-TR')}{' '}
                        {formatCurrencyLabel(pageExtras.currency)}
                      </span>
                    )}
                    {priceDelta && (
                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono font-bold ${
                          priceDelta.direction === 'UP'
                            ? 'bg-rose-50 border-rose-200 text-rose-800'
                            : priceDelta.direction === 'DOWN'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                        }`}
                        title={tr(lang, `Önceki kayıt: ${priceDelta.previousPrice} (${new Date(priceDelta.previousDate).toLocaleDateString('tr-TR')})`, `Previous price: ${priceDelta.previousPrice} (${new Date(priceDelta.previousDate).toLocaleDateString('en-US')})`)}
                      >
                        {priceDelta.direction === 'SAME'
                          ? tr(lang, 'Fiyat sabit', 'Price unchanged')
                          : `${priceDelta.diffAmount > 0 ? '+' : ''}${priceDelta.diffAmount} ${formatCurrencyLabel(priceDelta.currency)} (${priceDelta.diffPct > 0 ? '+' : ''}%${priceDelta.diffPct})`}
                      </span>
                    )}
                    {pageExtras?.rating !== undefined && (
                      <span className="rounded bg-zinc-100 border border-zinc-200 px-1.5 py-0.5 font-mono font-semibold text-zinc-800">
                        ★ {pageExtras.rating.toFixed(1)}
                        {pageExtras.reviewCount ? ` (${pageExtras.reviewCount})` : ''}
                      </span>
                    )}
                    {pageExtras?.inStock === false && (
                      <span className="rounded bg-rose-100 border border-rose-200 px-1.5 py-0.5 font-semibold text-rose-800">
                        {tr(lang, 'Tükendi', 'Out of Stock')}
                      </span>
                    )}
                    {pageExtras?.priceTry && (
                      <button
                        type="button"
                        onClick={handleToggleWatchlistCurrent}
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-semibold transition-colors ${
                          isCurrentTracked
                            ? 'bg-[#0B3B36] border-[#0B3B36] text-white'
                            : 'bg-white border-zinc-300 text-zinc-700 hover:border-[#0B3B36] hover:text-[#0B3B36]'
                        }`}
                      >
                        {isCurrentTracked ? <BookmarkCheck className="h-3 w-3" /> : <Bookmark className="h-3 w-3" />}
                        <span>{isCurrentTracked ? tr(lang, 'Takipte', 'Watching') : tr(lang, 'Takibe Al', 'Watch')}</span>
                      </button>
                    )}
                  </div>

                  {/* 5 Sub-tabs: Check-Up | Hata | SEO | Görsel | Piyasa */}
                  <div className="grid grid-cols-5 gap-1 rounded-lg bg-zinc-100 p-1">
                    <button
                      type="button"
                      onClick={() => setAuditSubTab('checkup')}
                      className={`rounded-md py-1.5 text-[9.5px] font-bold transition-colors ${
                        auditSubTab === 'checkup'
                          ? 'bg-[#0B3B36] text-white shadow-2xs'
                          : 'text-zinc-600'
                      }`}
                    >
                      {tr(lang, 'Rapor', 'Report')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuditSubTab('risk')}
                      className={`rounded-md py-1.5 text-[9.5px] font-bold transition-colors ${
                        auditSubTab === 'risk' ? 'bg-white text-zinc-900 shadow-2xs' : 'text-zinc-600'
                      }`}
                    >
                      {tr(lang, 'Hata', 'Issues')} ({findings.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuditSubTab('seo')}
                      className={`rounded-md py-1.5 text-[9.5px] font-bold transition-colors ${
                        auditSubTab === 'seo'
                          ? 'bg-emerald-700 text-white shadow-2xs'
                          : 'text-zinc-600'
                      }`}
                    >
                      SEO
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuditSubTab('images')}
                      className={`rounded-md py-1.5 text-[9.5px] font-bold transition-colors ${
                        auditSubTab === 'images'
                          ? 'bg-sky-700 text-white shadow-2xs'
                          : 'text-zinc-600'
                      }`}
                    >
                      {tr(lang, 'Görsel', 'Images')} ({imageAudits.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuditSubTab('market')}
                      className={`rounded-md py-1.5 text-[9.5px] font-bold transition-colors ${
                        auditSubTab === 'market'
                          ? 'bg-amber-600 text-white shadow-2xs'
                          : 'text-zinc-600'
                      }`}
                    >
                      {tr(lang, 'Piyasa', 'Market')}
                    </button>
                  </div>
                </div>

                {/* MARKET PRICES: Other Sellers + Similar Products + Cross-Marketplace Links */}
                {auditSubTab === 'market' && (
                  !isPro ? (
                    <div className="rounded-xl border border-amber-200 bg-white p-5 text-center space-y-3">
                      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B3B36] text-amber-300">
                        <Lock className="h-5 w-5" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-zinc-900">
                          {tr(lang, 'Piyasa Fiyatları & Rakip Satıcılar — Pro', 'Market Prices & Competitor Sellers — Pro')}
                        </h3>
                        {(otherSellers.length > 0 || similarProducts.length > 0) ? (
                          <p className="text-[11px] font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                            {lang === 'en' ? (
                              <>Found <strong>{otherSellers.length} competitor sellers</strong> and <strong>{similarProducts.length} similar product prices</strong> on this page! Enter your Pro license to unlock.</>
                            ) : (
                              <>Bu sayfada <strong>{otherSellers.length} rakip satıcı</strong> ve <strong>{similarProducts.length} benzer ürün fiyatı</strong> bulundu! Açmak için Pro lisansınızı girin.</>
                            )}
                          </p>
                        ) : (
                          <p className="text-[11px] text-zinc-500 leading-relaxed">
                            {tr(
                              lang,
                              'En düşük / ortalama / en yüksek fiyat aralığı, diğer mağaza teklifleri ve tek tıkla pazaryeri fiyat karşılaştırması için ShopLens Pro lisansınızı aktif edin. 499 TL tek seferlik — sadece 2–3 iadeyi önleseniz kendini çıkarır.',
                              'Activate ShopLens Pro for min / avg / max price ranges, competing store offers, and one-click marketplace price lookups. One-time license — pays for itself in 2–3 prevented returns.',
                            )}
                          </p>
                        )}
                      </div>
                      {(otherSellers.length > 0 || similarProducts.length > 0) && (
                        <div className="space-y-1.5 select-none pointer-events-none opacity-60 blur-[3px]" aria-hidden="true">
                          <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono">
                            <div className="rounded bg-emerald-100 py-1.5 text-emerald-900 font-bold">•••</div>
                            <div className="rounded bg-zinc-200 py-1.5 text-zinc-900 font-bold">•••</div>
                            <div className="rounded bg-amber-100 py-1.5 text-amber-900 font-bold">•••</div>
                          </div>
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setTab('settings')}
                          className="rounded-xl bg-[#0B3B36] py-2 text-xs font-semibold text-white hover:bg-[#082c28]"
                        >
                          {tr(lang, 'Lisans Gir', 'Enter License')}
                        </button>
                        <a
                          href={SHOPLENS_PRICING_URL}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#0B3B36] py-2 text-xs font-semibold text-[#0B3B36] hover:bg-emerald-50"
                        >
                          <span>{tr(lang, 'Pro Al (499 TL)', 'Get Pro')}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  ) : (
                  <div className="space-y-3">
                    {marketMin !== null && marketMax !== null && marketAvg !== null ? (
                      <div className="rounded-xl border border-zinc-200 bg-white p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-bold text-zinc-900">
                            {tr(lang, 'Piyasa Fiyat Aralığı', 'Market Price Range')} ({marketPrices.length}{' '}
                            {tr(lang, 'teklif', 'offers')})
                          </div>
                          <button
                            type="button"
                            onClick={handleExportMarketCsv}
                            className="shrink-0 inline-flex items-center gap-1 rounded-md bg-[#0B3B36] px-2 py-1 text-[10px] font-bold text-white hover:bg-[#082c28]"
                          >
                            <Download className="h-3 w-3" />
                            Excel
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="rounded-lg border border-emerald-200 bg-emerald-50 py-2 px-1">
                            <div className="text-[9px] font-semibold text-emerald-800 uppercase">
                              {tr(lang, 'En Düşük', 'Lowest')}
                            </div>
                            <div className="font-mono text-xs font-extrabold text-emerald-950 mt-0.5">
                              {marketMin.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}{' '}
                              {formatCurrencyLabel(pageExtras?.currency)}
                            </div>
                          </div>
                          <div className="rounded-lg border border-zinc-200 bg-zinc-50 py-2 px-1">
                            <div className="text-[9px] font-semibold text-zinc-500 uppercase">
                              {tr(lang, 'Ortalama', 'Average')}
                            </div>
                            <div className="font-mono text-xs font-extrabold text-zinc-900 mt-0.5">
                              {marketAvg.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}{' '}
                              {formatCurrencyLabel(pageExtras?.currency)}
                            </div>
                          </div>
                          <div className="rounded-lg border border-amber-200 bg-amber-50 py-2 px-1">
                            <div className="text-[9px] font-semibold text-amber-800 uppercase">
                              {tr(lang, 'En Yüksek', 'Highest')}
                            </div>
                            <div className="font-mono text-xs font-extrabold text-amber-950 mt-0.5">
                              {marketMax.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}{' '}
                              {formatCurrencyLabel(pageExtras?.currency)}
                            </div>
                          </div>
                        </div>
                        {/* v1.8 Buybox / Price War Guard */}
                        {(!pageExtras?.currency || pageExtras.currency.toUpperCase() === 'TRY') &&
                          breakEvenPrice > 0 &&
                          marketMin < breakEvenPrice && (
                            <div className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-2 text-[10.5px] font-semibold text-rose-900 leading-snug">
                              {tr(
                                lang,
                                `⚠️ Fiyat Savaşı Uyarısı: En düşük rakip (${marketMin.toLocaleString('tr-TR')} TL) sizin başabaş fiyatınızın (${breakEvenPrice.toLocaleString('tr-TR')} TL) altında — zararlı indirime girmeyin!`,
                                `⚠️ Price War Alert: Lowest competitor (${marketMin.toLocaleString('tr-TR')} TL) is below your break-even (${breakEvenPrice.toLocaleString('tr-TR')} TL) — avoid racing to a loss!`,
                              )}
                            </div>
                          )}

                        {pageExtras?.priceTry && (
                          <div className="rounded-lg bg-zinc-50 border border-zinc-200 px-2.5 py-1.5 text-[11px] text-zinc-700">
                            {tr(lang, 'Bu ürün', 'This item')} (
                            <strong>
                              {pageExtras.priceTry.toLocaleString('tr-TR')}{' '}
                              {formatCurrencyLabel(pageExtras.currency)}
                            </strong>
                            ):{' '}
                            {(() => {
                              const diffPct = Math.round(
                                ((pageExtras.priceTry - marketAvg) / marketAvg) * 100,
                              );
                              if (Math.abs(diffPct) < 2) {
                                return <strong className="text-zinc-900">{tr(lang, 'piyasa ortalamasında.', 'at market average.')}</strong>;
                              }
                              return diffPct > 0 ? (
                                <strong className="text-rose-700">
                                  {tr(lang, `ortalamanın %${diffPct} üzerinde.`, `${diffPct}% above average.`)}
                                </strong>
                              ) : (
                                <strong className="text-emerald-700">
                                  {tr(lang, `ortalamanın %${Math.abs(diffPct)} altında.`, `${Math.abs(diffPct)}% below average.`)}
                                </strong>
                              );
                            })()}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[11px] text-amber-900 leading-relaxed">
                        {lang === 'en' ? (
                          <>No visible competitor sellers or similar product prices were found on this product page. Open a marketplace search below and scan it in the <strong>Store</strong> tab for instant <strong>Min / Avg / Max</strong> prices.</>
                        ) : (
                          <>Bu ürün sayfasında görünür başka satıcı veya benzer ürün fiyatı okunamadı. Aşağıdaki pazaryeri butonlarından arama sayfasını açıp <strong>Mağaza</strong> sekmesinde tarayarak <strong>En Düşük / Ortalama / En Yüksek</strong> fiyatları anında çıkarabilirsiniz.</>
                        )}
                      </div>
                    )}

                    {otherSellers.length > 0 && (
                      <div className="rounded-xl border border-zinc-200 bg-white p-3 space-y-2">
                        <div className="text-xs font-bold text-[#0B3B36]">
                          {tr(lang, 'Aynı Ürünü Satan Diğer Mağazalar', 'Other Sellers')} ({otherSellers.length})
                        </div>
                        <div className="space-y-1.5">
                          {otherSellers.map((s, i) => (
                            <div
                              key={`${s.sellerName}-${i}`}
                              className="flex items-center justify-between gap-2 rounded-lg border border-zinc-100 bg-[#FAFAF9] px-2.5 py-2 text-[11px]"
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-zinc-900 truncate">
                                  {s.sellerName}
                                </div>
                                {s.rating !== undefined && (
                                  <div className="text-[10px] text-amber-700 font-mono">
                                    {tr(lang, 'Satıcı puanı:', 'Seller rating:')} {s.rating.toFixed(1)}
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="font-mono font-extrabold text-[#0B3B36]">
                                  {s.priceTry.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}{' '}
                                  {formatCurrencyLabel(pageExtras?.currency)}
                                </span>
                                {s.url && (
                                  <a
                                    href={s.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-zinc-500 hover:text-[#0B3B36]"
                                    title={tr(lang, 'Mağaza teklifini aç', 'Open store offer')}
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {similarProducts.length > 0 && (
                      <div className="rounded-xl border border-zinc-200 bg-white p-3 space-y-2">
                        <div className="text-xs font-bold text-zinc-900">
                          {tr(lang, 'Benzer Ürün Fiyatları', 'Similar Product Prices')} ({similarProducts.length})
                        </div>
                        <div className="space-y-1.5 max-h-60 overflow-y-auto">
                          {similarProducts.map((p, i) => (
                            <div
                              key={`${p.title}-${i}`}
                              className="flex items-center justify-between gap-2 rounded-lg border border-zinc-100 bg-[#FAFAF9] px-2.5 py-2 text-[11px]"
                            >
                              <div className="min-w-0">
                                {p.brand && (
                                  <div className="text-[9.5px] font-bold text-emerald-800 truncate">
                                    {p.brand}
                                  </div>
                                )}
                                <div className="font-medium text-zinc-900 line-clamp-1">
                                  {p.title}
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="font-mono font-bold text-zinc-900">
                                  {p.priceTry.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}{' '}
                                  {formatCurrencyLabel(pageExtras?.currency)}
                                </span>
                                {p.url && (
                                  <a
                                    href={p.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-zinc-500 hover:text-[#0B3B36]"
                                    title={tr(lang, 'Benzer ürünü aç', 'Open similar product')}
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {encodedQuery && (
                      <div className="rounded-xl border border-zinc-200 bg-white p-3 space-y-2">
                        <div className="text-[11px] font-bold text-zinc-900">
                          {tr(lang, 'Diğer Pazaryerlerinde Tek Tıkla Ara', 'Search Other Marketplaces')}
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 text-[10px] font-semibold">
                          {[
                            {
                              label: 'Trendyol',
                              url: `https://www.trendyol.com/sr?q=${encodedQuery}`,
                            },
                            {
                              label: 'Hepsiburada',
                              url: `https://www.hepsiburada.com/ara?q=${encodedQuery}`,
                            },
                            { label: 'N11', url: `https://www.n11.com/arama?q=${encodedQuery}` },
                            {
                              label: 'Amazon TR',
                              url: `https://www.amazon.com.tr/s?k=${encodedQuery}`,
                            },
                            {
                              label: 'Amazon US',
                              url: `https://www.amazon.com/s?k=${encodedQuery}`,
                            },
                            {
                              label: 'Etsy',
                              url: `https://www.etsy.com/search?q=${encodedQuery}`,
                            },
                            {
                              label: tr(lang, 'Akakçe (Fiyat Kıyas)', 'Akakçe (Price Compare)'),
                              url: `https://www.akakce.com/arama/?q=${encodedQuery}`,
                              full: true,
                            },
                          ].map((lnk) => (
                            <a
                              key={lnk.label}
                              href={lnk.url}
                              target="_blank"
                              rel="noreferrer"
                              className={`inline-flex items-center justify-between gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-zinc-800 hover:border-[#0B3B36] hover:bg-emerald-50 transition-colors ${
                                'full' in lnk && lnk.full ? 'col-span-2' : ''
                              }`}
                            >
                              <span>{lnk.label}</span>
                              <ExternalLink className="h-3 w-3 text-zinc-500" />
                            </a>
                          ))}
                        </div>
                        <p className="text-[9.5px] text-zinc-400">
                          {lang === 'en' ? (
                            <>Tip: On the search page that opens, use the <strong>Store</strong> tab to see min, avg, and max prices across all listings.</>
                          ) : (
                            <>İpucu: Açılan arama sayfasında <strong>Mağaza</strong> sekmesine basıp tüm ilanların en düşük, ortalama ve en yüksek fiyatını görün.</>
                          )}
                        </p>
                      </div>
                    )}
                  </div>
                  )
                )}

                {/* PRODUCT CHECK-UP SCORECARD & VERIFIED RAW DATA */}
                {auditSubTab === 'checkup' && (
                  <div className="space-y-2.5">
                    <div className="rounded-xl border border-zinc-200 bg-white p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-zinc-900">
                            {tr(lang, 'Ürün Sağlık Raporu (Check-Up)', 'Product Health Report (Check-Up)')}
                          </div>
                          <div className="text-[10px] text-zinc-500">
                            {tr(lang, 'Veri kaynağı:', 'Data source:')}{' '}
                            {pageExtras?.dataSources?.length
                              ? pageExtras.dataSources.join(' • ')
                              : 'DOM'}
                          </div>
                        </div>
                        <span
                          className={`rounded-lg px-2.5 py-1 font-mono text-xs font-extrabold ${
                            checkupScore >= 80
                              ? 'bg-emerald-100 text-emerald-900'
                              : checkupScore >= 55
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-rose-100 text-rose-900'
                          }`}
                        >
                          %{checkupScore}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {checkupItems.map((item) => (
                          <div
                            key={item.label}
                            className={`flex items-start justify-between gap-2 rounded-lg border px-2.5 py-2 text-[11px] ${
                              item.status === 'ok'
                                ? 'border-emerald-200/80 bg-emerald-50/40'
                                : item.status === 'warn'
                                  ? 'border-amber-200/80 bg-amber-50/50'
                                  : 'border-rose-200/80 bg-rose-50/50'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-zinc-900">{item.label}</div>
                              <div className="text-[10px] text-zinc-600 leading-snug">
                                {item.detail}
                              </div>
                            </div>
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                                item.status === 'ok'
                                  ? 'bg-emerald-200/80 text-emerald-950'
                                  : item.status === 'warn'
                                    ? 'bg-amber-200/80 text-amber-950'
                                    : 'bg-rose-200/80 text-rose-950'
                              }`}
                            >
                              {translateCheckupStatus(lang, item.status)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleExportCheckupCsv}
                        className="flex items-center justify-center gap-1 rounded-xl border border-[#0B3B36] bg-white py-2 text-[10.5px] font-bold text-[#0B3B36] hover:bg-emerald-50"
                      >
                        {isPro ? <Download className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                        <span>{isPro ? tr(lang, 'Excel / CSV İndir', 'Export Excel / CSV') : tr(lang, 'Excel (Pro)', 'CSV (Pro)')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleExportPdfReport}
                        className="flex items-center justify-center gap-1 rounded-xl bg-[#0B3B36] py-2 text-[10.5px] font-bold text-white hover:bg-[#082c28]"
                      >
                        {isPro ? <FileText className="h-3.5 w-3.5 text-emerald-300" /> : <Lock className="h-3.5 w-3.5 text-amber-300" />}
                        <span>{isPro ? tr(lang, 'Markalı PDF Rapor', 'Branded PDF Report') : tr(lang, 'PDF Rapor (Pro)', 'PDF Report (Pro)')}</span>
                      </button>
                    </div>

                    {/* v1.6 Anti-Return Package Insert / Care Card Generator */}
                    {seoPkg && (() => {
                      const insertCard = generatePackageInsertCard(
                        extracted.product,
                        seoPkg.sector,
                        agencyName || extracted.product.brand || '',
                        lang,
                      );
                      return (
                        <div className="rounded-xl border border-amber-200 bg-[#FFFDF7] p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-amber-950">
                              {tr(lang, 'Kutu İçi İade Önleyici Kart (A6)', 'Package Insert Care Card (A6)')}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => copyWithFeedback(insertCard.plainText, 'insert-card')}
                                className="inline-flex items-center gap-1 rounded bg-white border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-950 hover:bg-amber-50"
                              >
                                {copiedKey === 'insert-card' ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                                <span>{copiedKey === 'insert-card' ? tr(lang, 'Kopyalandı', 'Copied') : tr(lang, 'Metin', 'Copy')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={handleOpenInsertCard}
                                className="inline-flex items-center gap-1 rounded bg-[#0B3B36] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-[#082c28]"
                              >
                                <FileText className="h-3 w-3 text-emerald-300" />
                                <span>{tr(lang, 'Yazdır / PDF', 'Print A6')}</span>
                              </button>
                            </div>
                          </div>
                          <p className="text-[10px] text-zinc-600 leading-relaxed">
                            {tr(
                              lang,
                              'Ürünün kategorisine özel bakım ve "iade açmadan önce yazın" notunu tek tıkla A6 kart olarak yazdırıp kargo kutusuna ekleyin.',
                              'Category-tailored care tips and "message us before returning" card ready to print (A6) for your shipping box.',
                            )}
                          </p>
                        </div>
                      );
                    })()}

                    <details className="rounded-xl border border-zinc-200 bg-white p-3">
                      <summary className="cursor-pointer text-[11px] font-bold text-zinc-700">
                        {tr(lang, 'Okunan Ham Verileri Doğrula', 'Verify Extracted Raw Data')} (
                        {Object.keys(extracted.product.attributes).length}{' '}
                        {tr(lang, 'özellik', 'specs')} • {extracted.product.images.length}{' '}
                        {tr(lang, 'görsel', 'images')})
                      </summary>
                      <div className="mt-2.5 space-y-1.5 text-[10px] text-zinc-600 leading-relaxed">
                        <div>
                          <strong className="text-zinc-900">Platform:</strong>{' '}
                          {pageExtras?.platformLabel || MARKETPLACE_DISPLAY_LABELS[extracted.marketplace]}
                        </div>
                        <div>
                          <strong className="text-zinc-900">{tr(lang, 'Başlık:', 'Title:')}</strong> {extracted.product.title}
                        </div>
                        <div>
                          <strong className="text-zinc-900">{tr(lang, 'Marka:', 'Brand:')}</strong>{' '}
                          {extracted.product.brand || tr(lang, 'Tespit edilemedi', 'Not detected')}
                        </div>
                        <div>
                          <strong className="text-zinc-900">{tr(lang, 'Kategori:', 'Category:')}</strong>{' '}
                          {extracted.product.category || tr(lang, 'Tespit edilemedi', 'Not detected')}
                        </div>
                        {pageExtras?.sku && (
                          <div>
                            <strong className="text-zinc-900">SKU / Barkod:</strong> {pageExtras.sku}
                          </div>
                        )}
                        <div>
                          <strong className="text-zinc-900">{tr(lang, 'Açıklama:', 'Description:')}</strong>{' '}
                          {extracted.product.description
                            ? `${extracted.product.description.slice(0, 180)}${extracted.product.description.length > 180 ? '…' : ''}`
                            : tr(lang, 'Boş / okunamadı', 'Empty / unreadable')}
                        </div>
                        <div>
                          <strong className="text-zinc-900">{tr(lang, 'Varyant / Görsel:', 'Variants / Images:')}</strong>{' '}
                          {extracted.product.variants.length} {tr(lang, 'varyant', 'variants')} • {extracted.product.images.length} {tr(lang, 'görsel', 'images')}
                        </div>
                        {Object.keys(extracted.product.attributes).length > 0 && (
                          <div className="pt-1 border-t border-zinc-100">
                            <strong className="text-zinc-900 block mb-1">{tr(lang, 'Okunan Özellikler:', 'Extracted Specs:')}</strong>
                            <ul className="space-y-0.5 max-h-32 overflow-y-auto">
                              {Object.entries(extracted.product.attributes)
                                .slice(0, 15)
                                .map(([k, v]) => (
                                  <li key={k}>
                                    • <strong>{k}:</strong> {String(v)}
                                  </li>
                                ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </details>
                  </div>
                )}

                {/* MODULE 3: IMAGE RESOLUTION AUDITOR + GEMINI/OPENAI VISION AI */}
                {auditSubTab === 'images' && (
                  <div className="space-y-2.5">
                    {imageAudits.length > 0 && (
                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={handleRunVisionAudit}
                          disabled={visionLoading}
                          className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0B3B36] py-2.5 text-xs font-semibold text-white hover:bg-[#082c28] disabled:opacity-60"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                          <span>
                            {visionLoading
                              ? tr(lang, 'Görseller AI ile İnceleniyor...', 'Inspecting Images with AI...')
                              : tr(
                                  lang,
                                  'Görselleri AI ile Kontrol Et (Renk & Etiket OCR)',
                                  'Inspect Images with AI (Color & Label OCR)',
                                )}
                          </span>
                        </button>

                        {visionError && (
                          <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
                            {visionError}
                          </div>
                        )}

                        {visionResult && (
                          <div className="rounded-xl border border-emerald-200 bg-white p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#0B3B36]">
                                {tr(lang, 'Vision AI İncelemesi', 'Vision AI Inspection')} ({visionResult.inspectedCount}{' '}
                                {tr(lang, 'görsel', 'images')})
                              </span>
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-900">
                                {visionResult.usedModel}
                              </span>
                            </div>
                            <p className="text-[11px] text-zinc-700 leading-relaxed">
                              {visionResult.summary}
                            </p>
                            {visionResult.findings.map((vf, idx) => (
                              <div
                                key={`${vf.title}-${idx}`}
                                className={`rounded-lg border px-2.5 py-2 text-[11px] space-y-0.5 ${
                                  vf.status === 'MISMATCH'
                                    ? 'border-rose-200 bg-rose-50/70'
                                    : vf.status === 'WARNING'
                                      ? 'border-amber-200 bg-amber-50/60'
                                      : 'border-emerald-200 bg-emerald-50/50'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-zinc-900">
                                    {tr(lang, 'Görsel', 'Image')} #{vf.imageIndex}: {vf.title}
                                  </span>
                                  <span
                                    className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                                      vf.status === 'MISMATCH'
                                        ? 'bg-rose-200 text-rose-950'
                                        : vf.status === 'WARNING'
                                          ? 'bg-amber-200 text-amber-950'
                                          : 'bg-emerald-200 text-emerald-950'
                                    }`}
                                  >
                                    {vf.status === 'MISMATCH'
                                      ? tr(lang, 'ÇELİŞKİ', 'MISMATCH')
                                      : vf.status === 'WARNING'
                                        ? tr(lang, 'DOĞRULA', 'VERIFY')
                                        : tr(lang, 'UYGUN', 'OK')}
                                  </span>
                                </div>
                                <div className="text-[10px] text-zinc-700 leading-snug">
                                  {vf.detail}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {imageAudits.length === 0 ? (
                      <div className="rounded-xl border border-zinc-200 bg-white p-4 text-xs text-zinc-500 text-center">
                        {tr(lang, 'Sayfada analiz edilebilir ürün görseli bulunamadı.', 'No analyzable product images found on this page.')}
                      </div>
                    ) : (
                      imageAudits.map((img, i) => (
                        <div
                          key={`${img.url}-${i}`}
                          className="rounded-xl border border-zinc-200 bg-white p-2.5 flex items-center gap-3"
                        >
                          <img
                            src={img.url}
                            alt={`${tr(lang, 'Görsel', 'Image')} ${i + 1}`}
                            className="h-12 w-12 rounded-lg object-cover border border-zinc-200 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-zinc-900 flex items-center gap-1">
                                <ImageIcon className="h-3 w-3 text-zinc-400" />
                                {tr(lang, 'Görsel', 'Image')} #{i + 1}
                              </span>
                              <span
                                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                                  img.status === 'HD'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : img.status === 'LOW_RES'
                                      ? 'bg-rose-100 text-rose-800'
                                      : 'bg-zinc-100 text-zinc-600'
                                }`}
                              >
                                {img.width > 0
                                  ? `${img.width}×${img.height}px`
                                  : img.status === 'HD'
                                    ? 'HD'
                                    : tr(lang, 'Ölçülmedi', 'Unmeasured')}
                              </span>
                            </div>
                            <p className="text-[10px] text-zinc-500 mt-0.5">
                              {translateImageNote(lang, img.note)}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {auditSubTab === 'seo' && seoPkg && (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-zinc-200 bg-white p-3.5 space-y-2.5">
                      <div className="text-xs font-bold text-[#0B3B36]">
                        {tr(lang, '3 Yüksek Tıklamalı SEO Başlığı', '3 High-CTR SEO Titles')}
                      </div>
                      {seoPkg.suggestedTitles.map((t, idx) => {
                        const simScore = generateSeoSalesPackage({
                          ...extracted.product,
                          title: t.title,
                          description: seoPkg.salesDescription,
                        }).seoScore;
                        const jumped = simScore > seoPkg.seoScore;
                        return (
                        <div
                          key={t.angle}
                          className="rounded-lg border border-zinc-200 bg-[#FAFAF9] p-2.5 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-semibold text-zinc-500 truncate">
                              {t.angle} ({t.charCount} {tr(lang, 'krk', 'chars')})
                            </span>
                            <span className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${jumped ? 'bg-emerald-100 text-emerald-900' : 'bg-zinc-100 text-zinc-600'}`}>
                              {seoPkg.seoScore} → {simScore}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyWithFeedback(t.title, `t-${idx}`)}
                              className="inline-flex items-center gap-1 rounded bg-white border border-zinc-200 px-2 py-0.5 text-[10px] font-semibold text-zinc-800 hover:bg-zinc-100"
                            >
                              {copiedKey === `t-${idx}` ? (
                                <Check className="h-3 w-3 text-emerald-600" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              <span>{copiedKey === `t-${idx}` ? tr(lang, 'Kopyalandı', 'Copied') : tr(lang, 'Kopyala', 'Copy')}</span>
                            </button>
                          </div>
                          <div className="text-xs font-semibold text-zinc-900">{t.title}</div>
                        </div>
                        );
                      })}
                    </div>

                    <div className="rounded-xl bg-[#0B3B36] text-white p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-300">
                          {tr(lang, 'Satış Odaklı SEO Açıklaması', 'Conversion-Focused SEO Copy')}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyWithFeedback(seoPkg.salesDescription, 'seo-desc')}
                          className="inline-flex items-center gap-1 rounded bg-white px-2.5 py-1 text-[10px] font-bold text-[#0B3B36]"
                        >
                          {copiedKey === 'seo-desc' ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>{copiedKey === 'seo-desc' ? tr(lang, 'Kopyalandı', 'Copied') : tr(lang, 'Kopyala', 'Copy')}</span>
                        </button>
                      </div>
                      <pre className="whitespace-pre-wrap font-sans text-[11px] text-emerald-50/95 leading-relaxed max-h-56 overflow-y-auto">
                        {seoPkg.salesDescription}
                      </pre>
                    </div>

                    <div className="rounded-xl border border-zinc-200 bg-white p-3.5 space-y-2">
                      <div className="text-xs font-bold text-zinc-900">
                        {tr(lang, 'Hedef SEO Anahtar Kelimeler', 'Target SEO Keywords')}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {seoPkg.keywords.map((kw) => (
                          <span
                            key={kw}
                            className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-900"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* v1.7 Cross-Border AI Translator (TR -> Etsy / Amazon EN) */}
                    {extracted.marketplace !== 'ETSY' && (
                      <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-indigo-950">
                            {tr(lang, 'E-İhracat Çevirici (TR → EN Etsy & Amazon)', 'Export AI Translator (EN Etsy & Amazon)')}
                          </span>
                          <span className="rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-indigo-900">
                            BYOK AI
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleRunExportTranslate()}
                          disabled={exportAiLoading}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B3B36] py-2 text-[11px] font-bold text-white hover:bg-[#082c28] disabled:opacity-60"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                          <span>
                            {exportAiLoading
                              ? tr(lang, 'İngilizce Taslak Hazırlanıyor...', 'Translating to English...')
                              : tr(lang, 'İngilizce Etsy/Amazon Taslağı Üret', 'Generate English Export Kit')}
                          </span>
                        </button>
                        {exportResult && (
                          <div className="space-y-2 rounded-lg bg-white border border-indigo-200 p-2.5 text-[10.5px]">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-indigo-950">Etsy Title</span>
                              <button
                                type="button"
                                onClick={() => copyWithFeedback(exportResult.etsyTitle, 'exp-title')}
                                className="text-[10px] font-bold text-[#0B3B36] hover:underline"
                              >
                                {copiedKey === 'exp-title' ? tr(lang, 'Kopyalandı', 'Copied') : tr(lang, 'Kopyala', 'Copy')}
                              </button>
                            </div>
                            <p className="font-semibold text-zinc-900">{exportResult.etsyTitle}</p>
                            {exportResult.etsyTags.length > 0 && (
                              <div>
                                <div className="flex items-center justify-between mb-1">
                                  <span className="font-bold text-zinc-700">Etsy Tags ({exportResult.etsyTags.length}/13)</span>
                                  <button
                                    type="button"
                                    onClick={() => copyWithFeedback(exportResult.etsyTags.join(', '), 'exp-tags')}
                                    className="text-[10px] font-bold text-[#0B3B36] hover:underline"
                                  >
                                    {copiedKey === 'exp-tags' ? tr(lang, 'Kopyalandı', 'Copied') : tr(lang, 'Tümünü', 'Copy All')}
                                  </button>
                                </div>
                                <p className="font-mono text-[9.5px] text-zinc-600">{exportResult.etsyTags.join(', ')}</p>
                              </div>
                            )}
                            {exportResult.amazonBullets.length > 0 && (
                              <div>
                                <div className="flex items-center justify-between mb-1">
                                  <span className="font-bold text-zinc-700">Amazon 5 Bullets</span>
                                  <button
                                    type="button"
                                    onClick={() => copyWithFeedback(exportResult.amazonBullets.join('\n'), 'exp-amz')}
                                    className="text-[10px] font-bold text-[#0B3B36] hover:underline"
                                  >
                                    {copiedKey === 'exp-amz' ? tr(lang, 'Kopyalandı', 'Copied') : tr(lang, 'Kopyala', 'Copy')}
                                  </button>
                                </div>
                                <ul className="space-y-1 text-[9.5px] text-zinc-700">
                                  {exportResult.amazonBullets.map((b, i) => <li key={i}>• {b}</li>)}
                                </ul>
                              </div>
                            )}
                            {exportResult.amazonBackendTerms && (
                              <div className="rounded bg-zinc-50 border border-zinc-200 p-1.5 font-mono text-[9px] text-zinc-600">
                                <strong>Backend:</strong> {exportResult.amazonBackendTerms}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Platform-aware Etsy 13 Tags & Amazon 5 Bullets (expanded only on matching marketplace) */}
                    {(() => {
                      const isEtsyPage = extracted.marketplace === 'ETSY';
                      const isAmazonPage = extracted.marketplace === 'AMAZON_TR';

                      const etsyCard = (etsyTags.length > 0 || etsyDeepReport) && (
                        <div className="space-y-2.5">
                          {etsyDeepReport && (
                            <div className="rounded-xl border border-amber-300/80 bg-[#FFFDF7] p-3.5 space-y-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-amber-950">
                                  {tr(lang, 'Etsy SEO & Telif (IP) Koruma', 'Etsy SEO & IP Risk Check')}
                                </span>
                                <span
                                  className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                                    etsyDeepReport.score >= 80
                                      ? 'bg-emerald-100 text-emerald-900'
                                      : etsyDeepReport.score >= 55
                                        ? 'bg-amber-100 text-amber-900'
                                        : 'bg-rose-100 text-rose-900'
                                  }`}
                                >
                                  %{etsyDeepReport.score}
                                </span>
                              </div>

                              <div className="space-y-1.5">
                                {etsyDeepReport.checks.map((chk) => (
                                  <div
                                    key={chk.id}
                                    className={`rounded-lg border px-2.5 py-1.5 text-[10px] ${
                                      chk.status === 'ok'
                                        ? 'border-emerald-200 bg-emerald-50/50 text-emerald-950'
                                        : chk.status === 'warn'
                                          ? 'border-amber-200 bg-amber-50/60 text-amber-950'
                                          : 'border-rose-200 bg-rose-50 text-rose-950'
                                    }`}
                                  >
                                    <div className="font-bold flex items-center justify-between gap-1">
                                      <span>{lang === 'en' ? chk.labelEn : chk.labelTr}</span>
                                      <span className="text-[9px] font-mono uppercase">
                                        {chk.status === 'ok'
                                          ? tr(lang, 'TEMİZ', 'OK')
                                          : chk.status === 'warn'
                                            ? tr(lang, 'GELİŞTİR', 'WARN')
                                            : tr(lang, 'RİSK', 'RISK')}
                                      </span>
                                    </div>
                                    <div className="mt-0.5 opacity-90 leading-snug">
                                      {lang === 'en' ? chk.detailEn : chk.detailTr}
                                    </div>
                                  </div>
                                ))}
                              </div>

                              <div className="rounded-lg bg-white border border-zinc-200 p-2 space-y-1 text-[10px]">
                                <div className="font-bold text-zinc-700">
                                  {tr(lang, 'Mobil Başlık (İlk 40 krk):', 'Mobile Hook (First 40 chars):')}
                                </div>
                                <div className="font-mono text-zinc-900">
                                  {etsyDeepReport.mobileTitlePreview || '—'}
                                </div>
                                {etsyDeepReport.descSnippetPreview && (
                                  <>
                                    <div className="font-bold text-zinc-700 pt-1">
                                      {tr(lang, 'Google / Mobil Önizleme (160 krk):', 'Google / Mobile Snippet (160 chars):')}
                                    </div>
                                    <div className="text-zinc-600 leading-snug">
                                      {etsyDeepReport.descSnippetPreview}
                                    </div>
                                  </>
                                )}
                              </div>

                              <p className="text-[9px] text-zinc-400 leading-snug">
                                {tr(
                                  lang,
                                  'Salt-okunur ön kontroldür; telif uyarısı bilgilendirme amaçlıdır, hukuki tavsiye yerine geçmez.',
                                  'Read-only pre-check; trademark warnings are informational only and not legal advice.',
                                )}
                              </p>
                            </div>
                          )}

                          {etsyTags.length > 0 && (
                        <div className="rounded-xl border border-amber-200 bg-white p-3.5 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-amber-950">
                              {tr(lang, 'Etsy 13 Etiket', 'Etsy 13 Tags')} ({etsyTags.length}/13 • ≤20{' '}
                              {tr(lang, 'krk', 'chars')})
                            </span>
                            <button
                              type="button"
                              onClick={() => copyWithFeedback(etsyTags.join(', '), 'etsy-tags')}
                              className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-900 hover:bg-amber-100"
                            >
                              {copiedKey === 'etsy-tags' ? (
                                <Check className="h-3 w-3 text-emerald-600" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              <span>
                                {copiedKey === 'etsy-tags'
                                  ? tr(lang, 'Kopyalandı', 'Copied')
                                  : tr(lang, 'Tümünü Kopyala', 'Copy All')}
                              </span>
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {etsyTags.map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => copyWithFeedback(tag, `et-${tag}`)}
                                className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-medium text-amber-950 hover:bg-amber-100"
                                title={tr(lang, 'Tıkla ve kopyala', 'Click to copy')}
                              >
                                {copiedKey === `et-${tag}` ? `✓ ${tag}` : tag}
                              </button>
                            ))}
                          </div>
                        </div>
                          )}
                        </div>
                      );

                      const amazonCard = amazonKit && (
                        <div className="rounded-xl border border-sky-200 bg-white p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-sky-950">
                              {tr(
                                lang,
                                'Amazon 5 Bullet Point & Backend Terms',
                                'Amazon 5 Bullet Points & Backend Terms',
                              )}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyWithFeedback(amazonKit.bullets.join('\n'), 'amz-bullets')}
                              className="inline-flex items-center gap-1 rounded bg-sky-50 border border-sky-200 px-2 py-0.5 text-[10px] font-semibold text-sky-900 hover:bg-sky-100"
                            >
                              {copiedKey === 'amz-bullets' ? (
                                <Check className="h-3 w-3 text-emerald-600" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              <span>
                                {copiedKey === 'amz-bullets'
                                  ? tr(lang, 'Kopyalandı', 'Copied')
                                  : tr(lang, '5 Madde', 'Copy 5')}
                              </span>
                            </button>
                          </div>
                          <ul className="space-y-1.5 text-[10.5px] text-zinc-700 leading-snug">
                            {amazonKit.bullets.map((b, i) => (
                              <li
                                key={i}
                                className="rounded-lg bg-sky-50/60 border border-sky-100 px-2.5 py-1.5"
                              >
                                {b}
                              </li>
                            ))}
                          </ul>
                          <div className="rounded-lg bg-zinc-50 border border-zinc-200 p-2.5 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-zinc-700">
                                Backend Search Terms ({amazonKit.backendBytes}/249 byte)
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  copyWithFeedback(amazonKit.backendSearchTerms, 'amz-backend')
                                }
                                className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0B3B36] hover:underline"
                              >
                                {copiedKey === 'amz-backend' ? tr(lang, 'Kopyalandı', 'Copied') : tr(lang, 'Kopyala', 'Copy')}
                              </button>
                            </div>
                            <p className="text-[10px] font-mono text-zinc-600 break-words">
                              {amazonKit.backendSearchTerms || '—'}
                            </p>
                          </div>
                        </div>
                      );

                      if (isEtsyPage) {
                        return (
                          <>
                            {etsyCard}
                            {amazonCard && (
                              <details className="rounded-xl border border-zinc-200 bg-white p-3">
                                <summary className="cursor-pointer text-[11px] font-bold text-zinc-700">
                                  {tr(lang, 'Diğer Pazaryeri: Amazon Kit', 'Other Marketplace: Amazon Kit')}
                                </summary>
                                <div className="mt-2.5">{amazonCard}</div>
                              </details>
                            )}
                          </>
                        );
                      }

                      if (isAmazonPage) {
                        return (
                          <>
                            {amazonCard}
                            {etsyCard && (
                              <details className="rounded-xl border border-zinc-200 bg-white p-3">
                                <summary className="cursor-pointer text-[11px] font-bold text-zinc-700">
                                  {tr(lang, 'Diğer Pazaryeri: Etsy 13 Etiket', 'Other Marketplace: Etsy 13 Tags')}
                                </summary>
                                <div className="mt-2.5">{etsyCard}</div>
                              </details>
                            )}
                          </>
                        );
                      }

                      return (etsyCard || amazonCard) ? (
                        <details className="rounded-xl border border-zinc-200 bg-white p-3">
                          <summary className="cursor-pointer text-[11px] font-bold text-zinc-700">
                            {tr(
                              lang,
                              'İhracat / Diğer Pazaryeri Araçları (Etsy & Amazon)',
                              'Cross-Marketplace Export Tools (Etsy & Amazon)',
                            )}
                          </summary>
                          <div className="mt-2.5 space-y-2.5">
                            {etsyCard}
                            {amazonCard}
                          </div>
                        </details>
                      ) : null;
                    })()}
                  </div>
                )}

                {auditSubTab === 'risk' && (
                  <>
                    {/* v1.8 Restricted Health / Regulatory Claims Pre-Check */}
                    {restrictedClaims.length > 0 && (
                      <div className="rounded-xl border border-rose-300 bg-rose-50 p-3.5 space-y-1.5">
                        <div className="text-xs font-bold text-rose-950">
                          {tr(
                            lang,
                            '⚠️ Mevzuat / Yasaklı İfade Ön Kontrolü',
                            '⚠️ Restricted / Health Claim Pre-Check',
                          )} ({restrictedClaims.length})
                        </div>
                        <p className="text-[11px] text-rose-900 leading-relaxed">
                          {tr(
                            lang,
                            `Tespit edilen riskli ifadeler: ${restrictedClaims.map((c) => c.phrase).slice(0, 6).join(', ')}. Sağlık/tedavi veya kesin sonuç vaatleri ceza ve ilan kaldırma riski doğurabilir.`,
                            `Risky claim(s) detected: ${restrictedClaims.map((c) => c.phrase).slice(0, 6).join(', ')}. Medical or absolute-guarantee claims risk penalties or listing takedowns.`,
                          )}
                        </p>
                        <p className="text-[9.5px] text-rose-700/80">
                          {tr(
                            lang,
                            'Bilgilendirme amaçlı ön kontroldür; hukuki tavsiye yerine geçmez.',
                            'Informational pre-check only; not legal advice.',
                          )}
                        </p>
                      </div>
                    )}
                    {improvedDraft && findings.length > 0 && (
                      <div className="rounded-xl border border-[#0B3B36]/30 bg-[#0B3B36] text-white p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-emerald-300">
                            {tr(lang, 'Tam İyileştirilmiş İlan Metni', 'Full Improved Listing Copy')}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              copyWithFeedback(improvedDraft.improvedDescription, 'draft')
                            }
                            className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-[10px] font-bold text-[#0B3B36]"
                          >
                            {copiedKey === 'draft' ? (
                              <Check className="h-3 w-3 text-emerald-600" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            <span>{copiedKey === 'draft' ? tr(lang, 'Kopyalandı', 'Copied') : tr(lang, 'Tümünü Kopyala', 'Copy All')}</span>
                          </button>
                        </div>
                        <pre className="whitespace-pre-wrap font-sans text-[11px] text-emerald-50/90 leading-relaxed max-h-40 overflow-y-auto">
                          {improvedDraft.improvedDescription}
                        </pre>
                      </div>
                    )}

                    {findings.length === 0 ? (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800 font-medium">
                        {tr(
                          lang,
                          'Kritik bir tutarsızlık tespit edilmedi. İlan yayına hazır görünüyor.',
                          'No critical inconsistencies found. Listing looks ready to publish.',
                        )}
                      </div>
                    ) : (
                      findings.map((f, idx) => (
                        <div
                          key={`${f.name}-${idx}`}
                          className="rounded-xl border border-zinc-200 bg-white p-3.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-zinc-900">{f.name}</span>
                            <SeverityBadge
                              severity={f.severity}
                              requiresVerification={f.requiresVerification}
                            />
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-emerald-800 font-semibold">
                            <span>{translateAuditCategory(lang, f.category, AUDIT_CATEGORY_LABELS)}</span>
                            {f.isAi && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-900">
                                <Sparkles className="h-2.5 w-2.5" />
                                AI
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-zinc-600 leading-relaxed">{f.description}</p>
                          <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-2.5 space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-[9px] font-bold uppercase text-emerald-800">
                                {tr(lang, 'Hazır Düzeltme Metni', 'Ready-to-Copy Fix')}
                              </span>
                              <button
                                type="button"
                                onClick={() => copyWithFeedback(f.copyText, `f-${idx}`)}
                                className="inline-flex items-center gap-1 rounded bg-white border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-900 hover:bg-emerald-100"
                              >
                                {copiedKey === `f-${idx}` ? (
                                  <Check className="h-3 w-3 text-emerald-600" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                                <span>{copiedKey === `f-${idx}` ? tr(lang, 'Kopyalandı', 'Copied') : tr(lang, 'Kopyala', 'Copy')}</span>
                              </button>
                            </div>
                            <p className="text-[11px] text-zinc-900 leading-relaxed">
                              {f.copyText}
                            </p>
                          </div>
                        </div>
                      ))
                    )}

                    {disclaimer && (
                      <p className="text-[10px] text-zinc-400 leading-relaxed">{disclaimer}</p>
                    )}
                  </>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
