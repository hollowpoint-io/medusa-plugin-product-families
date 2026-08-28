import type { ProductFamilyMemberInput } from "../modules/product-families/types"

export type DesiredProductFamilyMember = {
  product_id: string
  position: number
  label: string | null
}

export function normalizeProductFamilyMembers(
  members: ProductFamilyMemberInput[],
): DesiredProductFamilyMember[] {
  const seen = new Set<string>()

  return members.flatMap((member, index) => {
    const productId = member.product_id.trim()
    if (!productId || seen.has(productId)) {
      return []
    }

    seen.add(productId)
    return [{
      product_id: productId,
      position: member.position ?? index,
      label: member.label?.trim() || null,
    }]
  })
}
