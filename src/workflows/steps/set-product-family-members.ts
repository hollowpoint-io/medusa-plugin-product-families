import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { assertExpectedMemberIds } from "../../lib/member-preimage"
import { normalizeProductFamilyMembers } from "../../lib/product-family-input"
import { PRODUCT_FAMILIES_MODULE } from "../../modules/product-families"
import type ProductFamiliesModuleService from "../../modules/product-families/service"
import type { SetProductFamilyMembersInput } from "../../modules/product-families/types"

type MemberRow = {
  id: string
  range_id: string
  product_id: string
  position: number
  label: string | null
}

const copyRow = (row: MemberRow): MemberRow => ({
  id: row.id,
  range_id: row.range_id,
  product_id: row.product_id,
  position: row.position,
  label: row.label ?? null,
})

export const setProductFamilyMembersStep = createStep(
  "set-product-family-members",
  async (input: SetProductFamilyMembersInput, { container }) => {
    const service = container.resolve<ProductFamiliesModuleService>(
      PRODUCT_FAMILIES_MODULE,
    )
    const outcome = await service.withWriteLock(async (context) => {
    await service.retrieveProductRange(input.family_id, {}, context)

    const desiredRows = normalizeProductFamilyMembers(input.members)
    const desired = new Map(desiredRows.map((row) => [row.product_id, row]))
    const existing = await service.listRangeMembers(
      { range_id: input.family_id },
      { take: 5000, order: { position: "ASC", product_id: "ASC" } },
      context,
    ) as MemberRow[]
    assertExpectedMemberIds(
      existing.map((row) => row.product_id),
      input.expected_member_ids,
    )
    const existingByProduct = new Map(existing.map((row) => [row.product_id, row]))
    const stale = existing.filter((row) => !desired.has(row.product_id))
    const missingIds = [...desired.keys()].filter(
      (productId) => !existingByProduct.has(productId),
    )
    const elsewhere = missingIds.length
      ? await service.listRangeMembers(
          { product_id: missingIds },
          { take: 5000 },
          context,
        ) as MemberRow[]
      : []
    const elsewhereByProduct = new Map(
      elsewhere.map((row) => [row.product_id, row]),
    )
    const previousRows: MemberRow[] = stale.map(copyRow)
    const createdIds: string[] = []

    if (stale.length) {
      await service.deleteRangeMembers(stale.map((row) => row.id), context)
    }

    for (const productId of missingIds) {
      const wanted = desired.get(productId)!
      const other = elsewhereByProduct.get(productId)
      if (other) {
        previousRows.push(copyRow(other))
        await service.updateRangeMembers([{
          id: other.id,
          range_id: input.family_id,
          position: wanted.position,
          label: wanted.label,
        }], context)
      } else {
        const created = await service.createRangeMembers({
          range_id: input.family_id,
          product_id: productId,
          position: wanted.position,
          label: wanted.label,
        }, context)
        createdIds.push(created.id)
      }
    }

    for (const row of existing) {
      const wanted = desired.get(row.product_id)
      if (!wanted) continue
      if (row.position !== wanted.position || (row.label ?? null) !== wanted.label) {
        previousRows.push(copyRow(row))
        await service.updateRangeMembers([{
          id: row.id,
          position: wanted.position,
          label: wanted.label,
        }], context)
      }
    }

    return {
      result: {
        family_id: input.family_id,
        members: desiredRows.length,
        created: createdIds.length,
        removed: stale.length,
        moved: elsewhere.length,
      },
      compensate: { createdIds, previousRows },
    }
    })
    return new StepResponse(outcome.result, outcome.compensate)
  },
  async (snapshot, { container }) => {
    if (!snapshot) return
    const service = container.resolve<ProductFamiliesModuleService>(
      PRODUCT_FAMILIES_MODULE,
    )
    if (snapshot.createdIds.length) {
      await service.deleteRangeMembers(snapshot.createdIds)
    }
    for (const row of snapshot.previousRows) {
      const current = await service.listRangeMembers({ id: row.id }, { take: 1 })
      if (current.length) {
        await service.updateRangeMembers([row])
      } else {
        await service.createRangeMembers(row)
      }
    }
  },
)
