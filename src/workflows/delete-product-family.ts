import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { deleteProductFamilyStep } from "./steps/delete-product-family"

export const deleteProductFamilyWorkflow = createWorkflow(
  "delete-product-family",
  function (id: string) {
    return new WorkflowResponse(deleteProductFamilyStep(id))
  },
)
