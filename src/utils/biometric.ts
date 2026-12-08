const bufferToBase64Url = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
};

const base64UrlToBuffer = (base64Url: string): ArrayBuffer => {
  const padded = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const base64 = padded + '='.repeat(padLen);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
};

export const isWebAuthnSupported = (): boolean => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return (
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator.credentials?.create === 'function' &&
    typeof navigator.credentials?.get === 'function'
  );
};

export const isPlatformBiometricAvailable = async (): Promise<boolean> => {
  if (!isWebAuthnSupported()) return false;
  if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== 'function') {
    return false;
  }
  try {
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
};

const mapWebAuthnError = (err: unknown, action: 'register' | 'verify'): string => {
  const name = err instanceof DOMException ? err.name : '';
  if (name === 'NotAllowedError') {
    return action === 'register'
      ? 'बायोमेट्रिक सेटअप रद्द किया गया या ब्राउज़र/एम्बेडेड व्यू ने अनुमति नहीं दी।'
      : 'बायोमेट्रिक सत्यापन रद्द किया गया। कृपया दोबारा प्रयास करें।';
  }
  if (name === 'SecurityError') {
    return 'सुरक्षा कारणों से WebAuthn केवल HTTPS या मुख्य ब्राउज़र टैब (PWA) में काम करता है।';
  }
  if (name === 'NotSupportedError') {
    return 'इस डिवाइस या ब्राउज़र में फ़िंगरप्रिंट / फेस अनलॉक समर्थित नहीं है।';
  }
  return err instanceof Error && err.message
    ? err.message
    : 'बायोमेट्रिक प्रमाणीकरण में समस्या आई।';
};

export const registerBiometricCredential = async (
  userLabel = 'Dainik हिसाब किताब User'
): Promise<{ credentialId: string }> => {
  if (!isWebAuthnSupported()) {
    throw new Error('इस ब्राउज़र में Web Authentication API (WebAuthn) उपलब्ध नहीं है।');
  }

  const available = await isPlatformBiometricAvailable();
  if (!available) {
    throw new Error('इस डिवाइस पर फ़िंगरप्रिंट या फेस अनलॉक हार्डवेयर उपलब्ध नहीं मिला।');
  }

  const challenge = new Uint8Array(32);
  const userId = new Uint8Array(16);
  window.crypto.getRandomValues(challenge);
  window.crypto.getRandomValues(userId);

  try {
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: {
          name: 'Dainik हिसाब किताब',
          id: window.location.hostname,
        },
        user: {
          id: userId,
          name: userLabel,
          displayName: userLabel,
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60000,
        attestation: 'none',
      },
    })) as PublicKeyCredential | null;

    if (!credential || !credential.rawId) {
      throw new Error('बायोमेट्रिक क्रेडेंशियल पंजीकृत नहीं हो सका।');
    }

    return {
      credentialId: bufferToBase64Url(credential.rawId),
    };
  } catch (err) {
    throw new Error(mapWebAuthnError(err, 'register'));
  }
};

export const verifyBiometricCredential = async (credentialId: string): Promise<boolean> => {
  if (!isWebAuthnSupported()) {
    throw new Error('इस ब्राउज़र में Web Authentication API उपलब्ध नहीं है।');
  }
  if (!credentialId) {
    throw new Error('बायोमेट्रिक क्रेडेंशियल नहीं मिला। कृपया सेटिंग्स में दोबारा सेटअप करें।');
  }

  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);

  try {
    const assertion = (await navigator.credentials.get({
      publicKey: {
        challenge,
        rpId: window.location.hostname,
        allowCredentials: [
          {
            id: base64UrlToBuffer(credentialId),
            type: 'public-key',
            transports: ['internal'],
          },
        ],
        userVerification: 'required',
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;

    return Boolean(assertion && assertion.rawId);
  } catch (err) {
    throw new Error(mapWebAuthnError(err, 'verify'));
  }
};
