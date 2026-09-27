import { HttpsError, beforeUserCreated, beforeUserSignedIn } from "firebase-functions/v2/identity";

const ownerEmail = (process.env.HN_ADMIN_EMAIL || "").trim().toLowerCase();

function requireOwnerPasswordAccount(event) {
  const email = (event.data?.email || "").trim().toLowerCase();
  const isPasswordAccount = event.credential?.providerId === "password";

  if (!ownerEmail || email !== ownerEmail || !isPasswordAccount) {
    throw new HttpsError("permission-denied", "This account is not allowed to sign in.");
  }
}

export const allowOnlyOwnerToCreateAccount = beforeUserCreated((event) => {
  requireOwnerPasswordAccount(event);
});

export const allowOnlyOwnerToSignIn = beforeUserSignedIn((event) => {
  requireOwnerPasswordAccount(event);
});
