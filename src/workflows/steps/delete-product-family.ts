import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { PRODUCT_FAMILIES_MODULE } from "../../modules/product-families"
import type ProductFamiliesModuleService from "../../modules/product-families/service"

export const deleteProductFamilyStep = createStep(
  "delete-product-family",
  async (id: string, { container }) => {
    const service = container.resolve<ProductFamiliesModuleService>(
      PRODUCT_FAMILIES_MODULE,
    )
    const family = await service.retrieveProductRange(id)
    const members = await service.listRangeMembers(
      { range_id: id },
      { take: 5000 },
    )
    if (members.length) {
      await service.deleteRangeMembers(members.map((member) => member.id))
    }
    await service.deleteProductRanges(id)
    return new StepResponse(
      { id, deleted: true },
      { family, members },
    )
  },
  async (snapshot, { container }) => {
    if (!snapshot) return
    const service = container.resolve<ProductFamiliesModuleService>(
      PRODUCT_FAMILIES_MODULE,
    )
    await service.createProductRanges(snapshot.family)
    if (snapshot.members.length) {
      await service.createRangeMembers(snapshot.members)
    }
  },
)
