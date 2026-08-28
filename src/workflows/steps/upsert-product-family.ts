import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { PRODUCT_FAMILIES_MODULE } from "../../modules/product-families"
import type ProductFamiliesModuleService from "../../modules/product-families/service"
import type { UpsertProductFamilyInput } from "../../modules/product-families/types"

export const upsertProductFamilyStep = createStep(
  "upsert-product-family",
  async (input: UpsertProductFamilyInput, { container }) => {
    const service = container.resolve<ProductFamiliesModuleService>(
      PRODUCT_FAMILIES_MODULE,
    )
    const handle = input.handle.trim().toLowerCase()
    const title = input.title.trim()

    if (!handle || !title) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Product family handle and title are required",
      )
    }

    const previous = input.id
      ? await service.retrieveProductRange(input.id)
      : null
    const row = {
      handle,
      title,
      status: input.status ?? "draft",
      source: input.source ?? "manual",
      metadata: input.metadata ?? null,
    }
    const family = input.id
      ? (await service.updateProductRanges([{ id: input.id, ...row }]))[0]
      : await service.createProductRanges(row)

    return new StepResponse(family, {
      created_id: input.id ? null : family.id,
      previous,
    })
  },
  async (rollback, { container }) => {
    if (!rollback) return
    const service = container.resolve<ProductFamiliesModuleService>(
      PRODUCT_FAMILIES_MODULE,
    )
    if (rollback.created_id) {
      await service.deleteProductRanges(rollback.created_id)
    } else if (rollback.previous) {
      await service.updateProductRanges([rollback.previous])
    }
  },
)
