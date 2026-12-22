import { getApps, initializeApp } from 'firebase/app';
import { getAuth, PhoneAuthProvider, RecaptchaVerifier } from 'firebase/auth';
import { AccountError } from './account';

export async function requestPhoneCode(
  phone: string, language: string, container: HTMLElement,
  onVerifier: (value: RecaptchaVerifier) => void,
) {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  if (!apiKey || !projectId) throw new AccountError('sms_unavailable', 503);
  const app = getApps().find(candidate => candidate.name === 'cropdet-phone') ??
    initializeApp({ apiKey, projectId, authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
      projectId + '.firebaseapp.com', appId: import.meta.env.VITE_FIREBASE_APP_ID }, 'cropdet-phone');
  const auth = getAuth(app);
  auth.languageCode = language;
  try {
    const verifier = new RecaptchaVerifier(auth, container, { size: 'invisible' });
    onVerifier(verifier);
    return await new PhoneAuthProvider(auth).verifyPhoneNumber(phone, verifier);
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === 'auth/too-many-requests' || code === 'auth/quota-exceeded') throw new AccountError('try_later', 429);
    if (code === 'auth/invalid-phone-number') throw new AccountError('invalid_form', 400);
    throw new AccountError('sms_unavailable', 503);
  }
}
