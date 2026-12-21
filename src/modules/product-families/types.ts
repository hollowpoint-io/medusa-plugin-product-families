export const PRODUCT_FAMILY_STATUSES = ["draft", "active"] as const
export type ProductFamilyStatus = (typeof PRODUCT_FAMILY_STATUSES)[number]

export type ProductFamilyMemberInput = {
  product_id: string
  label?: string | null
  position?: number
}

export type SetProductFamilyMembersInput = {
  family_id: string
  members: ProductFamilyMemberInput[]
  expected_member_ids?: string[]
}

export type UpsertProductFamilyInput = {
  id?: string
  handle: string
  title: string
  status?: ProductFamilyStatus
  source?: "import" | "manual"
  metadata?: Record<string, unknown> | null
}
