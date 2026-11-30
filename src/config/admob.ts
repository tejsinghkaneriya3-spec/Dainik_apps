import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPosition,
  BannerAdSize,
  MaxAdContentRating,
} from '@capacitor-community/admob';
import { AdMobSettings } from '../types';

/**
 * Google AdMob Policy-Compliant Configuration & Native SDK Bridge for DAINIK
 *
 * Policy safeguards enforced:
 * 1. Real @capacitor-community/admob SDK integration on native Android APK + UMP GDPR consent.
 * 2. Automatic test-mode safeguard when running on localhost/dev or when Google sample test IDs are active.
 * 3. Safe BOTTOM_CENTER adaptive banner placement with navbar margin so ads NEVER overlap header or bottom nav.
 * 4. Interstitial cooldown (90s minimum) & session cap to prevent excessive/unexpected ad policy violations.
 * 5. Never rendered in Document Vault, Calculator, Lock Screen, Legal pages, or Admin Console.
 */

export const GOOGLE_TEST_ADMOB_IDS = {
  appId: 'ca-app-pub-3940256099942544~3347511713',
  banner: 'ca-app-pub-3940256099942544/6300978111',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
  rewarded: 'ca-app-pub-3940256099942544/5224354917',
} as const;

const envAdMob = (typeof import.meta !== 'undefined' && import.meta.env) || ({} as Record<string, string>);

export const DEFAULT_ADMOB_CONFIG: AdMobSettings = {
  enabled: false,
  testMode: true,
  showWebPreview: false,
  appId: envAdMob.VITE_ADMOB_APP_ID || GOOGLE_TEST_ADMOB_IDS.appId,
  homeBannerId: envAdMob.VITE_ADMOB_HOME_BANNER_ID || GOOGLE_TEST_ADMOB_IDS.banner,
  toolsBannerId: envAdMob.VITE_ADMOB_TOOLS_BANNER_ID || GOOGLE_TEST_ADMOB_IDS.banner,
  interstitialId: envAdMob.VITE_ADMOB_INTERSTITIAL_ID || GOOGLE_TEST_ADMOB_IDS.interstitial,
  rewardedId: envAdMob.VITE_ADMOB_REWARDED_ID || GOOGLE_TEST_ADMOB_IDS.rewarded,
  placements: {
    homeBottomBanner: true,
    toolsBanner: true,
    optionalRewarded: true,
  },
};

export const ADMOB_APP_ID_REGEX = /^ca-app-pub-\d{16}~\d{10}$/;
export const ADMOB_UNIT_ID_REGEX = /^ca-app-pub-\d{16}\/\d{10}$/;

export const isGoogleTestAdId = (id: string): boolean => {
  return (id || '').trim().startsWith('ca-app-pub-3940256099942544');
};

export const isValidAdMobAppId = (id: string): boolean => {
  return ADMOB_APP_ID_REGEX.test((id || '').trim());
};

export const isValidAdMobUnitId = (id: string): boolean => {
  return ADMOB_UNIT_ID_REGEX.test((id || '').trim());
};

export const extractPublisherId = (appIdOrUnitId: string): string | null => {
  const match = (appIdOrUnitId || '').trim().match(/^ca-app-(pub-\d{16})(?:~|\/)\d{10}$/);
  return match ? match[1] : null;
};

export const buildAppAdsTxtLine = (appIdOrUnitId: string): string | null => {
  const pubId = extractPublisherId(appIdOrUnitId);
  if (!pubId || pubId === 'pub-3940256099942544') return null;
  return `google.com, ${pubId}, DIRECT, f08c47fec0942fa0`;
};

export interface AdMobReadinessReport {
  hasValidAppId: boolean;
  isProductionAppId: boolean;
  hasValidHomeBanner: boolean;
  hasValidToolsBanner: boolean;
  hasValidRewardedId: boolean;
  hasValidInterstitialId: boolean;
  isLiveEarningActive: boolean;
  appAdsTxtLine: string | null;
  warnings: string[];
}

export const getAdMobReadinessReport = (config: AdMobSettings): AdMobReadinessReport => {
  const hasValidAppId = isValidAdMobAppId(config.appId);
  const isProductionAppId = hasValidAppId && !isGoogleTestAdId(config.appId);

  const hasValidHomeBanner = isValidAdMobUnitId(config.homeBannerId);
  const hasValidToolsBanner = isValidAdMobUnitId(config.toolsBannerId);
  const hasValidRewardedId = isValidAdMobUnitId(config.rewardedId);
  const hasValidInterstitialId = isValidAdMobUnitId(config.interstitialId);

  const usingTestHome = isGoogleTestAdId(config.homeBannerId);
  const usingTestTools = isGoogleTestAdId(config.toolsBannerId);
  const hasProductionBanner =
    (config.placements.homeBottomBanner ? hasValidHomeBanner && !usingTestHome : true) &&
    (config.placements.toolsBanner ? hasValidToolsBanner && !usingTestTools : true);

  const warnings: string[] = [];

  if (!hasValidAppId) {
    warnings.push('AdMob App ID का प्रारूप सही नहीं है (उदा. ca-app-pub-1234567890123456~1234567890)।');
  }
  if (!hasValidHomeBanner || !hasValidToolsBanner) {
    warnings.push('Banner Ad Unit IDs का प्रारूप सही नहीं है (उदा. ca-app-pub-xxxxxxxxxxxxxxxx/yyyyyyyyyy)।');
  }
  if (config.enabled && !config.testMode && (!isProductionAppId || !hasProductionBanner)) {
    warnings.push(
      'नीति सुरक्षा चेतावनी: Live Mode (Test: OFF) में Google Test IDs (3940256099942544) का उपयोग नहीं किया जा सकता। असली कमाई के लिए अपने AdMob अकाउंट की रियल IDs दर्ज करें।'
    );
  }
  if (config.enabled && config.testMode && isProductionAppId) {
    warnings.push(
      'Test Mode अभी चालू है — विज्ञापन केवल टेस्ट मोड में दिखेंगे। Play Store रिलीज़ के समय Test Mode बंद (OFF) करें।'
    );
  }

  const isLiveEarningActive =
    Boolean(config.enabled) &&
    !config.testMode &&
    isProductionAppId &&
    hasProductionBanner;

  return {
    hasValidAppId,
    isProductionAppId,
    hasValidHomeBanner,
    hasValidToolsBanner,
    hasValidRewardedId,
    hasValidInterstitialId,
    isLiveEarningActive,
    appAdsTxtLine: buildAppAdsTxtLine(config.appId),
    warnings,
  };
};

export interface NativeAndroidAdMobInterface {
  initialize?: (appId: string, testMode: boolean) => void;
  showBanner?: (adUnitId: string, position: 'TOP' | 'BOTTOM') => void;
  hideBanner?: () => void;
  showInterstitial?: (adUnitId: string) => void;
  showRewarded?: (adUnitId: string) => void;
}

declare global {
  interface Window {
    AndroidAdMob?: NativeAndroidAdMobInterface;
  }
}

export const isNativeAndroidWrapper = (): boolean => {
  if (typeof window === 'undefined') return false;
  return Boolean(Capacitor.isNativePlatform() || window.AndroidAdMob);
};

const isDevHost = (): boolean => {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname || '';
  return host === 'localhost' || host === '127.0.0.1';
};

export const shouldForceTestMode = (config: AdMobSettings, adUnitId?: string): boolean => {
  if (config.testMode) return true;
  if (isGoogleTestAdId(config.appId)) return true;
  if (adUnitId && isGoogleTestAdId(adUnitId)) return true;
  if (!Capacitor.isNativePlatform() && isDevHost()) return true;
  return false;
};

let isSdkInitialized = false;
let lastInitializedTestMode: boolean | null = null;
let lastInterstitialShownAt = 0;
let sessionInterstitialCount = 0;
const MIN_INTERSTITIAL_COOLDOWN_MS = 90_000;
const MAX_INTERSTITIALS_PER_SESSION = 3;

export const AdMobBridge = {
  async initialize(config: AdMobSettings): Promise<void> {
    if (!config.enabled) return;
    const effectiveTesting = shouldForceTestMode(config);

    if (window.AndroidAdMob?.initialize) {
      window.AndroidAdMob.initialize(config.appId, effectiveTesting);
      return;
    }

    if (!Capacitor.isNativePlatform()) return;

    try {
      if (!isSdkInitialized || lastInitializedTestMode !== effectiveTesting) {
        await AdMob.initialize({
          initializeForTesting: effectiveTesting,
          tagForChildDirectedTreatment: false,
          tagForUnderAgeOfConsent: false,
          maxAdContentRating: MaxAdContentRating.General,
        });
        isSdkInitialized = true;
        lastInitializedTestMode = effectiveTesting;
      }

      // Google UMP Consent flow for EEA/UK GDPR policy compliance
      const consentInfo = await AdMob.requestConsentInfo();
      if (
        consentInfo.isConsentFormAvailable &&
        consentInfo.status === AdmobConsentStatus.REQUIRED
      ) {
        await AdMob.showConsentForm();
      }
    } catch (err) {
      console.warn('AdMob initialization/consent warning:', err);
    }
  },

  async openConsentForm(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) return false;
    try {
      const consentInfo = await AdMob.requestConsentInfo();
      if (consentInfo.isConsentFormAvailable) {
        await AdMob.showConsentForm();
        return true;
      }
      if (consentInfo.canRequestAds) {
        await AdMob.showPrivacyOptionsForm();
        return true;
      }
      return false;
    } catch (err) {
      console.warn('AdMob consent form warning:', err);
      return false;
    }
  },

  showBanner(
    adUnitId: string,
    config: AdMobSettings,
    npa = false
  ) {
    if (!config.enabled || !isValidAdMobUnitId(adUnitId)) return;
    const effectiveTesting = shouldForceTestMode(config, adUnitId);

    if (window.AndroidAdMob?.showBanner) {
      window.AndroidAdMob.showBanner(adUnitId, 'BOTTOM');
      return;
    }

    if (!Capacitor.isNativePlatform()) return;

    // Mobile has a 64px fixed bottom Navbar; add 68dp bottom margin so AdMob banner NEVER overlaps navigation!
    const isMobileViewport =
      typeof window !== 'undefined' ? window.innerWidth < 768 : true;
    const safeBottomMargin = isMobileViewport ? 68 : 8;

    AdMob.showBanner({
      adId: adUnitId,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: safeBottomMargin,
      isTesting: effectiveTesting,
      npa,
    }).catch((err) => {
      console.warn('AdMob showBanner warning:', err);
    });
  },

  hideBanner() {
    if (window.AndroidAdMob?.hideBanner) {
      window.AndroidAdMob.hideBanner();
      return;
    }
    if (!Capacitor.isNativePlatform()) return;
    AdMob.removeBanner().catch(() => {
      AdMob.hideBanner().catch(() => {});
    });
  },

  async showInterstitial(
    adUnitId: string,
    config: AdMobSettings,
    npa = false
  ): Promise<boolean> {
    if (!config.enabled || !isValidAdMobUnitId(adUnitId)) return false;

    const now = Date.now();
    if (
      sessionInterstitialCount >= MAX_INTERSTITIALS_PER_SESSION ||
      now - lastInterstitialShownAt < MIN_INTERSTITIAL_COOLDOWN_MS
    ) {
      return false;
    }

    const effectiveTesting = shouldForceTestMode(config, adUnitId);

    if (window.AndroidAdMob?.showInterstitial) {
      window.AndroidAdMob.showInterstitial(adUnitId);
      lastInterstitialShownAt = now;
      sessionInterstitialCount += 1;
      return true;
    }

    if (!Capacitor.isNativePlatform()) return false;

    try {
      await AdMob.prepareInterstitial({
        adId: adUnitId,
        isTesting: effectiveTesting,
        npa,
      });
      await AdMob.showInterstitial();
      lastInterstitialShownAt = Date.now();
      sessionInterstitialCount += 1;
      return true;
    } catch (err) {
      console.warn('AdMob interstitial warning:', err);
      return false;
    }
  },

  async showRewarded(
    adUnitId: string,
    config: AdMobSettings,
    npa = false
  ): Promise<boolean> {
    if (
      !config.enabled ||
      !config.placements.optionalRewarded ||
      !isValidAdMobUnitId(adUnitId)
    ) {
      return false;
    }

    const effectiveTesting = shouldForceTestMode(config, adUnitId);

    if (window.AndroidAdMob?.showRewarded) {
      window.AndroidAdMob.showRewarded(adUnitId);
      return true;
    }

    if (!Capacitor.isNativePlatform()) return false;

    try {
      await AdMob.prepareRewardVideoAd({
        adId: adUnitId,
        isTesting: effectiveTesting,
        npa,
      });
      await AdMob.showRewardVideoAd();
      return true;
    } catch (err) {
      console.warn('AdMob rewarded warning:', err);
      return false;
    }
  },
};
