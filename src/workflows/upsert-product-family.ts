import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import type { UpsertProductFamilyInput } from "../modules/product-families/types"
import { upsertProductFamilyStep } from "./steps/upsert-product-family"

export const upsertProductFamilyWorkflow = createWorkflow(
  "upsert-product-family",
  function (input: UpsertProductFamilyInput) {
    return new WorkflowResponse(upsertProductFamilyStep(input))
  },
)
