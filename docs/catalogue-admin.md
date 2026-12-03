# Catalogue admin setup

The storefront is a static GitHub Pages site. `/admin/` is a client-side management screen; it signs in with Firebase Authentication and saves perfume records in Cloud Firestore. The homepage and Fragrances page listen for published product records and update without a new website deployment.

## Admin privacy boundary

GitHub Pages serves static files, so the `/admin/` URL itself cannot be made HTTP-private there. The page is not linked in public navigation, is excluded from the sitemap, and carries `noindex`; visitors who open the URL see only the sign-in screen. The login form signs in existing email/password accounts only. Firebase Auth blocking functions reject account creation and allow sign-in only for the owner's email/password account. The editor and Firestore rules also require an active `admins/{UID}` record. A server-side protected URL would require moving the admin route to a host with authentication in front of the page.

## Firebase project setup

1. Register a Firebase Web App for this storefront. Put its web configuration in a local `.env` file based on `.env.example`; GitHub Actions reads matching repository secrets for deployments. These web config values are included in the client bundle and identify the app; Firestore rules, not these values, control data access.
2. Create the project's first Cloud Firestore database in Native mode. Choose its location carefully because Firestore locations cannot be changed later. For this project, `me-central2` (Dammam) is the closest listed region. Firestore offers a free quota of 1 GiB stored data, 50,000 reads/day, 20,000 writes/day and 10 GiB monthly data transfer; usage beyond free quota requires billing.
3. Upgrade Firebase Authentication to Identity Platform and use the Blaze plan for Cloud Functions. Enable Email/Password and disable end-user account creation in Authentication settings, then add the website hostname under authorized domains. Add `localhost` for local development if it is not already present.
4. Upgrade the project to Firebase Authentication with Identity Platform before deploying the Auth blocking functions; Firebase Auth rejects blocking-function registration on projects that have not been upgraded. Then create `functions/.env.heaven-and-nature-scents` locally with `HN_ADMIN_EMAILS` set to the comma-separated emails allowed to sign in (currently the owner and the approved second admin). This file is ignored by Git. Deploy rules and functions with `firebase deploy --only firestore:rules,functions --project heaven-and-nature-scents`.
5. Create the approved email/password accounts in the Firebase console, then sign in on the website's `/admin/` page.
6. For each approved account, copy its Firebase Authentication UID. In Firestore, create `admins/{UID}` with the boolean field `active: true`. These approval documents can only be created by a project owner in the Firebase console. No browser account can grant itself admin access.
7. Reload `/admin/`. Import the existing draft catalogue if desired, then review every detail before publishing.

## Password recovery

In Firebase Console, open Authentication > Sign-in method and ensure Email/Password is enabled. Under Authentication > Templates, review the Password reset email and its sender. On `/admin/`, enter the admin email and select **Forgot password?** Firebase sends the reset link and hosts the password reset page. Check the inbox and spam folder, follow the link, and then sign in on `/admin/` with the new password. The existing active `admins/{UID}` document is still required for catalogue access.

This uses the existing Firebase web configuration and needs no new GitHub Actions secret, mail server, or password stored in GitHub. The changes must be deployed before they appear on the live site. Firebase may limit reset emails; if a request fails, wait before retrying. Use a controlled account to verify actual email delivery.

## Catalogue data and photos

- Each perfume lives at `products/{slug}`. The admin uses a name-derived ID for new records and retains that ID during edits.
- Product photos are resized to at most 1200 pixels and compressed to WebP under 620 KiB, then stored as Firestore bytes. This keeps the small catalogue independent of Cloud Storage, which would require enabling Firebase billing for a new bucket.

## Firebase App Check

The production storefront uses Firebase App Check with a score-based reCAPTCHA Enterprise key. The browser integration reads `PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY`; for GitHub Pages deployments, configure the matching Actions secret `HN_RECAPTCHA_ENTERPRISE_SITE_KEY`. This is a public site key, not a secret credential, but the deployment secret keeps environment-specific configuration out of the repository. Do not enforce Firestore until the key is registered in Firebase App Check, the website deployment includes the integration, and valid storefront traffic appears in the App Check metrics. Then enable Firestore enforcement. Local development is not attested by the production key; use a separate development setup if Firestore enforcement is needed locally.
- Public visitors can read only published product records. Only an active UID listed in `admins` can list or change catalogue records.
- The admin never hard-deletes a perfume. Archive/unpublish keeps the record available for later restoration.
- Existing static product pages, customer data and orders are not migrated. Orders are not part of this first admin version.

## Local preview

Run the regular `npm run dev` command, open `/admin/`, and use the same Firebase login after adding the local hostname to the Authentication authorized domains. Product editing requires a Firestore database and deployed rules; the storefront remains usable from its checked-in catalogue if Firebase is unavailable.
