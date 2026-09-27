import { HttpsError, beforeUserCreated, beforeUserSignedIn } from "firebase-functions/v2/identity";

const ownerEmail = (process.env.HN_ADMIN_EMAIL || "").trim().toLowerCase();

function requireOwnerGoogleAccount(event) {
  const email = (event.data?.email || "").trim().toLowerCase();
  const isGoogle = event.credential?.providerId === "google.com";
  const isVerified = event.data?.emailVerified === true;

  if (!ownerEmail || email !== ownerEmail || !isGoogle || !isVerified) {
    throw new HttpsError("permission-denied", "Only the project owner's verified Google account can sign in.");
  }
}

export const allowOnlyOwnerToCreateAccount = beforeUserCreated((event) => {
  requireOwnerGoogleAccount(event);
});

export const allowOnlyOwnerToSignIn = beforeUserSignedIn((event) => {
  requireOwnerGoogleAccount(event);
});
