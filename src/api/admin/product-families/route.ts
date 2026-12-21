import {
  type AuthenticatedMedusaRequest,
  type MedusaResponse,
} from "@medusajs/framework/http"
import { PRODUCT_FAMILIES_MODULE } from "../../../modules/product-families"
import type ProductFamiliesModuleService from "../../../modules/product-families/service"
import { upsertProductFamilyWorkflow } from "../../../workflows/upsert-product-family"
import type {
  CreateProductFamilyBody,
  ListProductFamiliesSchema,
} from "../../middlewares"
import type { z } from "@medusajs/framework/zod"

type ListQuery = z.infer<typeof ListProductFamiliesSchema>

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) {
  const service = req.scope.resolve<ProductFamiliesModuleService>(
    PRODUCT_FAMILIES_MODULE,
  )
  const { q, status, limit, offset } = req.validatedQuery as ListQuery
  const filters: Record<string, unknown> = {}
  if (q) {
    filters.$or = [
      { title: { $ilike: "%" + q + "%" } },
      { handle: { $ilike: "%" + q + "%" } },
    ]
  }
  if (status) filters.status = status

  const [families, count] = await service.listAndCountProductRanges(filters, {
    take: limit,
    skip: offset,
    order: { title: "ASC" },
  })
  const familyIds = families.map((family) => family.id)
  const memberCounts = new Map<string, number>()
  if (familyIds.length) {
    const members = await service.listRangeMembers(
      { range_id: familyIds },
      { take: 100000, select: ["id", "range_id"] },
    )
    for (const member of members) {
      memberCounts.set(
        member.range_id,
        (memberCounts.get(member.range_id) ?? 0) + 1,
      )
    }
  }

  return res.json({
    families: families.map((family) => ({
      ...family,
      member_count: memberCounts.get(family.id) ?? 0,
    })),
    count,
    limit,
    offset,
  })
}

export async function POST(
  req: AuthenticatedMedusaRequest<CreateProductFamilyBody>,
  res: MedusaResponse,
) {
  const { result } = await upsertProductFamilyWorkflow(req.scope).run({
    input: {
      ...req.validatedBody,
      source: "manual",
    },
  })
  return res.status(201).json({ family: result })
}
