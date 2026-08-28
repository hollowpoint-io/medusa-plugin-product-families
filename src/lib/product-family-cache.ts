import type { MedusaRequest } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { PRODUCT_FAMILIES_MODULE } from "../modules/product-families"
import type ProductFamiliesModuleService from "../modules/product-families/service"

export type ProductFamilySibling = {
  id: string
  handle: string | null
  title: string
  thumbnail: string | null
  label: string | null
  position: number
}

export type ProductFamilyResult = {
  family: { id: string; handle: string; title: string } | null
  siblings: ProductFamilySibling[]
}

type ProductCard = {
  id: string
  handle: string | null
  title: string
  thumbnail: string | null
}

const TTL_MS = 5 * 60 * 1000
const EMPTY: ProductFamilyResult = { family: null, siblings: [] }
const cache = new Map<
  string,
  { data: ProductFamilyResult; updatedAt: number }
>()

export function invalidateProductFamilyCache(familyId?: string): void {
  if (familyId) {
    cache.delete(familyId)
  } else {
    cache.clear()
  }
}

async function buildFamily(
  scope: MedusaRequest["scope"],
  familyId: string,
): Promise<ProductFamilyResult> {
  const service = scope.resolve<ProductFamiliesModuleService>(
    PRODUCT_FAMILIES_MODULE,
  )
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const family = await service.retrieveProductRange(familyId)
  if (family.status !== "active") return EMPTY

  const members = await service.listRangeMembers(
    { range_id: familyId },
    { take: 5000, order: { position: "ASC" } },
  )
  if (!members.length) return EMPTY

  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "title", "thumbnail"],
    filters: {
      id: members.map((member) => member.product_id),
      status: "published",
    },
  })
  const productById = new Map(
    (products as ProductCard[]).map((product) => [product.id, product]),
  )
  const siblings = members.flatMap((member) => {
    const product = productById.get(member.product_id)
    return product
      ? [{
          id: product.id,
          handle: product.handle,
          title: product.title,
          thumbnail: product.thumbnail,
          label: member.label ?? null,
          position: member.position,
        }]
      : []
  })

  return siblings.length
    ? {
        family: {
          id: family.id,
          handle: family.handle,
          title: family.title,
        },
        siblings,
      }
    : EMPTY
}

export async function getProductFamily(
  scope: MedusaRequest["scope"],
  productId: string,
): Promise<ProductFamilyResult> {
  try {
    const service = scope.resolve<ProductFamiliesModuleService>(
      PRODUCT_FAMILIES_MODULE,
    )
    const [membership] = await service.listRangeMembers(
      { product_id: productId },
      { take: 1 },
    )
    if (!membership) return EMPTY

    const cached = cache.get(membership.range_id)
    if (cached && Date.now() - cached.updatedAt <= TTL_MS) {
      return cached.data
    }

    try {
      const data = await buildFamily(scope, membership.range_id)
      cache.set(membership.range_id, { data, updatedAt: Date.now() })
      return data
    } catch {
      return cached?.data ?? EMPTY
    }
  } catch {
    return EMPTY
  }
}
