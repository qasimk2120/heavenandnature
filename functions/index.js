import { HttpsError, beforeUserCreated, beforeUserSignedIn } from "firebase-functions/v2/identity";

const allowedAdminEmails = new Set(
  (process.env.HN_ADMIN_EMAILS || process.env.HN_ADMIN_EMAIL || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
);

function requireApprovedAdminPasswordAccount(event) {
  const email = (event.data?.email || "").trim().toLowerCase();
  const isPasswordAccount = String(event.eventType || "").endsWith(":password");

  if (!allowedAdminEmails.has(email) || !isPasswordAccount) {
    throw new HttpsError("permission-denied", "This account is not allowed to sign in.");
  }
}

export const blockAccountCreation = beforeUserCreated(() => {
  throw new HttpsError("permission-denied", "Account creation is disabled.");
});

export const allowOnlyOwnerToSignIn = beforeUserSignedIn((event) => {
  requireApprovedAdminPasswordAccount(event);
});
