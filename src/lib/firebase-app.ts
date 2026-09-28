import { getApp, getApps, initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { firebaseConfig } from "./firebase-config";

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// App Check must start before any Firebase service is used. The site key is
// public by design; deployments receive it through GitHub Actions secrets.
const recaptchaSiteKey = import.meta.env.PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY;

if (typeof window !== "undefined" && recaptchaSiteKey) {
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
}
