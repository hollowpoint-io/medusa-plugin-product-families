import {
  type AuthenticatedMedusaRequest,
  type MedusaResponse,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { invalidateProductFamilyCache } from "../../../../lib/product-family-cache"
import { PRODUCT_FAMILIES_MODULE } from "../../../../modules/product-families"
import type ProductFamiliesModuleService from "../../../../modules/product-families/service"
import { deleteProductFamilyWorkflow } from "../../../../workflows/delete-product-family"
import { upsertProductFamilyWorkflow } from "../../../../workflows/upsert-product-family"
import type { UpdateProductFamilyBody } from "../../../middlewares"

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
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const family = await service.retrieveProductRange(req.params.id)
  const memberRows = await service.listRangeMembers(
    { range_id: family.id },
    { take: 5000, order: { position: "ASC" } },
  )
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
  const members = memberRows.map((member) => ({
    id: member.id,
    product_id: member.product_id,
    position: member.position,
    label: member.label,
    product: productById.get(member.product_id) ?? null,
  }))
  return res.json({ family, members, count: members.length })
}

export async function POST(
  req: AuthenticatedMedusaRequest<UpdateProductFamilyBody>,
  res: MedusaResponse,
) {
  const service = req.scope.resolve<ProductFamiliesModuleService>(
    PRODUCT_FAMILIES_MODULE,
  )
  const existing = await service.retrieveProductRange(req.params.id)
  const body = req.validatedBody
  const { result } = await upsertProductFamilyWorkflow(req.scope).run({
    input: {
      id: existing.id,
      handle: body.handle ?? existing.handle,
      title: body.title ?? existing.title,
      status: body.status ?? existing.status,
      metadata: body.metadata === undefined ? existing.metadata : body.metadata,
      source: existing.source,
    },
  })
  invalidateProductFamilyCache(existing.id)
  return res.json({ family: result })
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) {
  const { result } = await deleteProductFamilyWorkflow(req.scope).run({
    input: req.params.id,
  })
  invalidateProductFamilyCache(req.params.id)
  return res.json(result)
}
