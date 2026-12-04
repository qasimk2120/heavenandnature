import { optimizedCatalogueImage, withBase } from "../data/site";
import { firebaseConfig, firebaseConfigReady } from "./firebase-config";

export type CatalogueProduct = {
  slug: string;
  name: string;
  status: "catalogue" | "upcoming" | "available" | "sold-out";
  category?: "fresh" | "floral" | "woody" | "oud";
  audience?: "unisex" | "male" | "female";
  shortDescription: string;
  description: string;
  inspiredBy?: string;
  notes: string[];
  size?: string;
  price?: number;
  originalPrice?: number;
  currency?: "PKR";
  sku?: string;
  image?: string;
  imageAlt?: string;
  published: boolean;
  featured?: boolean;
  archived?: boolean;
};

const field = (fields: Record<string, any>, key: string): any => {
  const value = fields[key];
  if (!value) return undefined;
  if ("stringValue" in value) return value.stringValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return Number(value.doubleValue);
  if ("booleanValue" in value) return value.booleanValue;
  if ("bytesValue" in value) return `data:image/webp;base64,${value.bytesValue}`;
  if ("arrayValue" in value) return (value.arrayValue.values || []).map((item: Record<string, unknown>) => item.stringValue).filter((item: unknown) => typeof item === "string");
  return undefined;
};

export async function fetchPublishedCatalogue(): Promise<CatalogueProduct[]> {
  if (!firebaseConfigReady) throw new Error("Firebase web configuration is missing.");
  const projectId = encodeURIComponent(firebaseConfig.projectId);
  const apiKey = encodeURIComponent(firebaseConfig.apiKey);
  const response = await fetch(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:runQuery?key=${apiKey}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: "products" }],
      where: { fieldFilter: { field: { fieldPath: "published" }, op: "EQUAL", value: { booleanValue: true } } }
    } })
  });
  if (!response.ok) throw new Error(`Firestore catalogue request failed (${response.status}).`);
  const rows = await response.json() as Array<{ document?: { name: string; fields: Record<string, any> } }>;
  return rows.flatMap((row) => {
    if (!row.document) return [];
    const data = row.document.fields;
    const product = Object.fromEntries(Object.keys(data).map((key) => [key, field(data, key)])) as Partial<CatalogueProduct> & { imageBytes?: string; imageUrl?: string };
    const slug = row.document.name.split("/").pop() || "";
    const image = product.imageBytes || product.imageUrl;
    return [{ ...product, slug, image, archived: product.archived === true } as CatalogueProduct];
  }).filter((product) => product.archived !== true).sort((a, b) => a.name.localeCompare(b.name));
}

export function loadPublishedCatalogue(onProducts: (products: CatalogueProduct[]) => void) {
  void fetchPublishedCatalogue().then(onProducts).catch((error) => console.warn("Live fragrance catalogue is unavailable; showing the checked-in catalogue.", error));
}

export const slugForName = (name: string) => name.trim().toLocaleLowerCase()
  .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);

export function renderProductCard(product: CatalogueProduct, whatsappNumber: string): HTMLLIElement {
  const esc = (value: string) => value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[character] || character);
  const item = document.createElement("li");
  item.className = "catalogue-item";
  item.dataset.productCard = "";
  item.dataset.productSlug = product.slug;
  item.dataset.category = product.category || "";
  item.dataset.audience = product.audience || "";
  const imageUrl = product.image && !/^(?:data:|https?:\/\/)/i.test(product.image)
    ? withBase(optimizedCatalogueImage(product.image))
    : product.image;
  const image = imageUrl ? `<img src="${esc(imageUrl)}" alt="${esc(product.imageAlt || product.name)}" width="900" height="972" loading="lazy" decoding="async">` : '<div class="batch-placeholder" aria-hidden="true"><span>H&amp;N</span></div>';
  const price = product.price === undefined ? "" : `<p class="catalogue-price">${product.originalPrice === undefined ? "" : `<del>PKR ${product.originalPrice.toLocaleString("en-PK")}</del>`}<span>PKR ${product.price.toLocaleString("en-PK")}</span></p>`;
  const message = encodeURIComponent(`Hi H&N Scents, I would like to ask about ${product.name}.`);
  item.innerHTML = `<button class="catalogue-main" type="button" data-product-details="${esc(product.slug)}" aria-label="View details for ${esc(product.name)}"><figure class="catalogue-image">${image}<span class="catalogue-details-cue" aria-hidden="true">View details</span></figure><div class="catalogue-caption"><h3>${esc(product.name)}</h3>${price}</div></button><div class="catalogue-actions"><button class="catalogue-shop" type="button" data-add-to-cart="${esc(product.slug)}" aria-label="Add ${esc(product.name)} to cart" title="Add to cart"><span aria-hidden="true">＋</span></button><a class="catalogue-ask" href="https://wa.me/${esc(whatsappNumber)}?text=${message}" target="_blank" rel="noreferrer" aria-label="Ask about ${esc(product.name)} on WhatsApp" title="Ask on WhatsApp"><span aria-hidden="true">◉</span></a></div>`;
  const reviewLink = document.createElement("a");
  reviewLink.className = "catalogue-review-summary";
  reviewLink.dataset.reviewProductSummary = product.slug;
  reviewLink.href = `${withBase("/testimonials/")}?product=${encodeURIComponent(product.slug)}#write-review`;
  reviewLink.textContent = "No reviews yet";
  item.querySelector(".catalogue-actions")?.before(reviewLink);
  return item;
}
