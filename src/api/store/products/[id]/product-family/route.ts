import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getProductFamily } from "../../../../../lib/product-family-cache"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  return res.json(await getProductFamily(req.scope, req.params.id))
}
