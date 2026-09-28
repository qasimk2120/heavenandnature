import { Bytes, addDoc, collection, deleteDoc, doc, getDocs, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import { db } from "./firestore";

export type CustomerReview = {
  id: string;
  productSlug: string;
  productName: string;
  displayName: string;
  rating: number;
  comment: string;
  status: "pending" | "approved" | "rejected";
  imageBytes?: Bytes;
  createdAt?: { toMillis?: () => number };
};

export async function compressReviewPhoto(file: File): Promise<Bytes> {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Choose an image smaller than 10 MB.");
  const source = await createImageBitmap(file);
  const scale = Math.min(1, 900 / Math.max(source.width, source.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser could not prepare the image.");
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  source.close();
  let quality = 0.72;
  let blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Image compression failed.")), "image/webp", quality));
  while (blob.size > 300 * 1024 && quality > 0.32) {
    quality -= 0.1;
    blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Image compression failed.")), "image/webp", quality));
  }
  if (blob.size > 300 * 1024) throw new Error("This photo is too detailed to upload. Choose a smaller image.");
  return Bytes.fromUint8Array(new Uint8Array(await blob.arrayBuffer()));
}

export async function submitCustomerReview(input: {
  productSlug: string;
  productName: string;
  displayName: string;
  rating: number;
  comment: string;
  imageBytes?: Bytes;
}) {
  const reference = await addDoc(collection(db, "reviews"), {
    ...input,
    status: "pending",
    consent: true,
    createdAt: serverTimestamp()
  });
  return reference.id;
}

export async function fetchReviews(status: CustomerReview["status"]): Promise<CustomerReview[]> {
  const result = await getDocs(query(collection(db, "reviews"), where("status", "==", status)));
  return sortReviews(result.docs.map((item) => ({ id: item.id, ...item.data() } as CustomerReview)));
}

export async function fetchAllReviews(): Promise<CustomerReview[]> {
  const result = await getDocs(collection(db, "reviews"));
  return sortReviews(result.docs.map((item) => ({ id: item.id, ...item.data() } as CustomerReview)));
}

function sortReviews(reviews: CustomerReview[]) {
  return reviews
    .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
}

export function setReviewStatus(id: string, status: "approved" | "rejected" | "pending") {
  return updateDoc(doc(db, "reviews", id), { status, reviewedAt: serverTimestamp() });
}

export function deleteReview(id: string) {
  return deleteDoc(doc(db, "reviews", id));
}
