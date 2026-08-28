import {
  type AuthenticatedMedusaRequest,
  type MedusaResponse,
} from "@medusajs/framework/http"
import { invalidateProductFamilyCache } from "../../../../../lib/product-family-cache"
import { setProductFamilyMembersWorkflow } from "../../../../../workflows/set-product-family-members"
import type { SetProductFamilyMembersBody } from "../../../../middlewares"

export async function POST(
  req: AuthenticatedMedusaRequest<SetProductFamilyMembersBody>,
  res: MedusaResponse,
) {
  const { result } = await setProductFamilyMembersWorkflow(req.scope).run({
    input: {
      family_id: req.params.id,
      members: req.validatedBody.members,
    },
  })
  invalidateProductFamilyCache()
  return res.json(result)
}
