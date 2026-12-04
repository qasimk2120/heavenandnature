import type { APIRoute } from "astro";
import { getSearchSnapshot } from "../../lib/search-catalogue";
export async function getStaticPaths() {
  const { products } = await getSearchSnapshot();
  return products.filter((product) => product.imageBytes).map((product) => ({ params: { slug: product.slug }, props: { image: product.imageBytes } }));
}
export const GET: APIRoute = ({ props }) => new Response(Buffer.from(props.image, "base64"), { headers: { "Content-Type": "image/webp" } });
