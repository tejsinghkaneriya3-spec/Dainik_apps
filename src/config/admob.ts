import { AdMobSettings } from '../types';

/**
 * Google AdMob Configuration for DAINIK
 *
 * IMPORTANT FOR APP OWNER / PUBLISHER:
 * 1. In a standard web browser / PWA, native Google AdMob SDK cannot run directly.
 *    To earn real AdMob revenue, wrap this web app in Android Studio (WebView + Google Mobile Ads SDK)
 *    or Capacitor (@capacitor-community/admob) and publish to Google Play Store.
 * 2. Replace the default Google Test Ad Unit IDs below (or in Profile -> AdMob Settings)
 *    with your real AdMob App ID & Ad Unit IDs from https://admob.google.com.
 * 3. Ads are automatically disabled during local development and NEVER shown inside
 *    Personal Document Vault, Calculator, or data-entry dialogs.
 */

export const DEFAULT_ADMOB_CONFIG: AdMobSettings = {
  enabled: false, // Disabled in development by default; enable for production Android release
  testMode: true, // Keep true during testing to avoid invalid traffic policy violations
  showWebPreview: false, // Publisher-only preview in browser
  appId: 'ca-app-pub-3940256099942544~3347511713', // Google Test App ID
  homeBannerId: 'ca-app-pub-3940256099942544/6300978111', // Google Test Banner ID
  toolsBannerId: 'ca-app-pub-3940256099942544/6300978111', // Google Test Banner ID
  interstitialId: 'ca-app-pub-3940256099942544/1033173712', // Google Test Interstitial ID
  rewardedId: 'ca-app-pub-3940256099942544/5224354917', // Google Test Rewarded ID
  placements: {
    homeBottomBanner: true,
    toolsBanner: true,
    optionalRewarded: true,
  },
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
    Capacitor?: {
      Plugins?: {
        AdMob?: {
          initialize?: (opts: Record<string, unknown>) => Promise<void>;
          showBanner?: (opts: Record<string, unknown>) => Promise<void>;
          hideBanner?: () => Promise<void>;
          prepareInterstitial?: (opts: Record<string, unknown>) => Promise<void>;
          showInterstitial?: () => Promise<void>;
          prepareRewardVideoAd?: (opts: Record<string, unknown>) => Promise<void>;
          showRewardVideoAd?: () => Promise<void>;
        };
      };
    };
  }
}

export const isNativeAndroidWrapper = (): boolean => {
  if (typeof window === 'undefined') return false;
  return Boolean(window.AndroidAdMob || window.Capacitor?.Plugins?.AdMob);
};

export const AdMobBridge = {
  initialize(config: AdMobSettings) {
    if (!config.enabled) return;
    if (window.AndroidAdMob?.initialize) {
      window.AndroidAdMob.initialize(config.appId, config.testMode);
    } else if (window.Capacitor?.Plugins?.AdMob?.initialize) {
      window.Capacitor.Plugins.AdMob.initialize({
        initializeForTesting: config.testMode,
      }).catch(() => {});
    }
  },

  showBanner(adUnitId: string, config: AdMobSettings, position: 'TOP' | 'BOTTOM' = 'BOTTOM') {
    if (!config.enabled) return;
    if (window.AndroidAdMob?.showBanner) {
      window.AndroidAdMob.showBanner(adUnitId, position);
    } else if (window.Capacitor?.Plugins?.AdMob?.showBanner) {
      window.Capacitor.Plugins.AdMob.showBanner({
        adId: adUnitId,
        isTesting: config.testMode,
        position: position === 'BOTTOM' ? 'BOTTOM_CENTER' : 'TOP_CENTER',
      }).catch(() => {});
    }
  },

  hideBanner() {
    if (window.AndroidAdMob?.hideBanner) {
      window.AndroidAdMob.hideBanner();
    } else if (window.Capacitor?.Plugins?.AdMob?.hideBanner) {
      window.Capacitor.Plugins.AdMob.hideBanner().catch(() => {});
    }
  },

  showRewarded(adUnitId: string, config: AdMobSettings): boolean {
    if (!config.enabled || !config.placements.optionalRewarded) return false;
    if (window.AndroidAdMob?.showRewarded) {
      window.AndroidAdMob.showRewarded(adUnitId);
      return true;
    }
    if (window.Capacitor?.Plugins?.AdMob?.prepareRewardVideoAd && window.Capacitor?.Plugins?.AdMob?.showRewardVideoAd) {
      window.Capacitor.Plugins.AdMob.prepareRewardVideoAd({
        adId: adUnitId,
        isTesting: config.testMode,
      })
        .then(() => window.Capacitor?.Plugins?.AdMob?.showRewardVideoAd?.())
        .catch(() => {});
      return true;
    }
    return false;
  },
};
