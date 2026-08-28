import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import type { SetProductFamilyMembersInput } from "../modules/product-families/types"
import { setProductFamilyMembersStep } from "./steps/set-product-family-members"

export const setProductFamilyMembersWorkflow = createWorkflow(
  "set-product-family-members",
  function (input: SetProductFamilyMembersInput) {
    return new WorkflowResponse(setProductFamilyMembersStep(input))
  },
)
