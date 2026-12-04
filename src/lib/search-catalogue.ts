// Build-time snapshot of public Firestore records. Never query private records.
import type { Batch, BatchAudience, BatchCategory, BatchStatus } from "../data/batches";
import { optimizedCatalogueImage } from "../data/site";
type FirestoreValue = { stringValue?: string; integerValue?: string; doubleValue?: number; booleanValue?: boolean; bytesValue?: string; timestampValue?: string; arrayValue?: { values?: FirestoreValue[] } };
type Row = { document?: { name: string; fields: Record<string, FirestoreValue> } };

export type SearchProduct = {
  slug: string; name: string; description: string; shortDescription: string;
  image?: string; imageBytes?: string; imageAlt?: string; size?: string;
  notes: string[]; inspiredBy?: string; price?: number; originalPrice?: number; currency?: string; status?: string;
  featured?: boolean; category?: string; audience?: string;
};
export type SearchReview = { productSlug: string; displayName: string; comment: string; rating: number; date?: string };

const value = (field?: FirestoreValue): unknown => {
  if (!field) return undefined;
  if (field.stringValue !== undefined) return field.stringValue;
  if (field.integerValue !== undefined) return Number(field.integerValue);
  if (field.doubleValue !== undefined) return field.doubleValue;
  if (field.booleanValue !== undefined) return field.booleanValue;
  if (field.bytesValue !== undefined) return field.bytesValue;
  if (field.timestampValue !== undefined) return field.timestampValue;
  if (field.arrayValue) return (field.arrayValue.values || []).map(value);
  return undefined;
};

async function queryPublic(collection: string, field: string, match: Record<string, unknown>) {
  const project = import.meta.env.PUBLIC_FIREBASE_PROJECT_ID;
  if (!project) {
    if (import.meta.env.SITE_URL && !import.meta.env.SITE_URL.includes(".example")) throw new Error("Cannot build search pages without PUBLIC_FIREBASE_PROJECT_ID.");
    return [];
  }
  const response = await fetch(`https://firestore.googleapis.com/v1/projects/${encodeURIComponent(project)}/databases/(default)/documents:runQuery`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: collection }], where: { fieldFilter: { field: { fieldPath: field }, op: "EQUAL", value: match } } } }),
  });
  if (!response.ok) throw new Error(`Cannot build search pages: public ${collection} query failed (${response.status}).`);
  const rows = await response.json() as Row[];
  return rows.flatMap(({ document }) => document ? [{ id: document.name.split("/").pop() || "", fields: document.fields }] : []);
}

let snapshot: Promise<{ products: SearchProduct[]; reviews: SearchReview[] }> | undefined;
export function getSearchSnapshot() {
  return snapshot ||= (async () => {
    const [products, reviews] = await Promise.all([
      queryPublic("products", "published", { booleanValue: true }),
      queryPublic("reviews", "status", { stringValue: "approved" }),
    ]);
    const published = products.flatMap(({ id, fields: f }) => {
      if (!/^[a-z0-9-]{1,48}$/.test(id) || value(f.archived) === true || typeof value(f.name) !== "string") return [];
      return [{ slug: id, name: String(value(f.name)), description: String(value(f.description) || ""),
        shortDescription: String(value(f.shortDescription) || ""), image: value(f.imageUrl) as string | undefined,
        imageBytes: value(f.imageBytes) as string | undefined, imageAlt: value(f.imageAlt) as string | undefined,
        size: value(f.size) as string | undefined, notes: (value(f.notes) as string[] | undefined) || [],
        inspiredBy: value(f.inspiredBy) as string | undefined, price: value(f.price) as number | undefined,
        currency: value(f.currency) as string | undefined, status: value(f.status) as string | undefined,
        originalPrice: value(f.originalPrice) as number | undefined, featured: value(f.featured) === true,
        category: value(f.category) as string | undefined, audience: value(f.audience) as string | undefined }];
    }).sort((a, b) => a.name.localeCompare(b.name));
    const slugs = new Set(published.map((p) => p.slug));
    const approved = reviews.flatMap(({ fields: f }) => {
      const productSlug = value(f.productSlug), displayName = value(f.displayName), comment = value(f.comment), rating = value(f.rating);
      if (typeof productSlug !== "string" || !slugs.has(productSlug) || typeof displayName !== "string" || typeof comment !== "string" || typeof rating !== "number" || rating < 1 || rating > 5) return [];
      return [{ productSlug, displayName, comment, rating, date: value(f.createdAt) as string | undefined }];
    });
    return { products: published, reviews: approved };
  })();
}

export function toPublicBatch(product: SearchProduct): Batch {
  const { imageBytes, ...rest } = product;
  const status = ["catalogue", "upcoming", "available", "sold-out"].includes(product.status || "") ? product.status as BatchStatus : "catalogue";
  const category = ["fresh", "floral", "woody", "oud"].includes(product.category || "") ? product.category as BatchCategory : undefined;
  const audience = ["unisex", "male", "female"].includes(product.audience || "") ? product.audience as BatchAudience : undefined;
  return { ...rest, status, category, audience, currency: "PKR", published: true,
    image: imageBytes ? `/product-images/${product.slug}.webp` : product.image && optimizedCatalogueImage(product.image) };
}
