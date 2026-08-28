import {
  type AuthenticatedMedusaRequest,
  type MedusaResponse,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { PRODUCT_FAMILIES_MODULE } from "../../../../../modules/product-families"
import type ProductFamiliesModuleService from "../../../../../modules/product-families/service"

type ProductCard = {
  id: string
  title: string
  handle: string | null
  thumbnail: string | null
  status: string | null
}

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) {
  const service = req.scope.resolve<ProductFamiliesModuleService>(
    PRODUCT_FAMILIES_MODULE,
  )
  const [membership] = await service.listRangeMembers(
    { product_id: req.params.id },
    { take: 1 },
  )
  if (!membership) return res.json({ family: null, members: [] })

  const family = await service.retrieveProductRange(membership.range_id)
  const memberRows = await service.listRangeMembers(
    { range_id: family.id },
    { take: 5000, order: { position: "ASC" } },
  )
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const productById = new Map<string, ProductCard>()
  if (memberRows.length) {
    const { data: products } = await query.graph({
      entity: "product",
      fields: ["id", "title", "handle", "thumbnail", "status"],
      filters: { id: memberRows.map((member) => member.product_id) },
    })
    for (const product of products as ProductCard[]) {
      productById.set(product.id, product)
    }
  }
  return res.json({
    family,
    members: memberRows.map((member) => ({
      id: member.id,
      product_id: member.product_id,
      position: member.position,
      label: member.label,
      product: productById.get(member.product_id) ?? null,
    })),
  })
}
