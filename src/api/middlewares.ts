import {
  authenticate,
  defineMiddlewares,
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"

export const ProductFamilyStatusSchema = z.enum(["draft", "active"])

export const CreateProductFamilySchema = z.object({
  handle: z.string().trim().min(1),
  title: z.string().trim().min(1),
  status: ProductFamilyStatusSchema.optional(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
})
export type CreateProductFamilyBody = z.infer<typeof CreateProductFamilySchema>

export const UpdateProductFamilySchema = CreateProductFamilySchema.partial()
export type UpdateProductFamilyBody = z.infer<typeof UpdateProductFamilySchema>

export const SetProductFamilyMembersSchema = z.object({
  members: z.array(z.object({
    product_id: z.string().trim().min(1),
    label: z.string().trim().nullable().optional(),
    position: z.number().int().min(0).optional(),
  })).max(5000),
  expected_member_ids: z.array(z.string().trim().min(1)).max(5000).optional(),
})
export type SetProductFamilyMembersBody = z.infer<
  typeof SetProductFamilyMembersSchema
>

export const ListProductFamiliesSchema = z.object({
  q: z.string().trim().optional(),
  status: ProductFamilyStatusSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
})

const adminAuth = authenticate("user", ["session", "bearer"])

export default defineMiddlewares({
  routes: [
    {
      matcher: "/admin/product-families",
      method: "GET",
      middlewares: [
        adminAuth,
        validateAndTransformQuery(ListProductFamiliesSchema, {}),
      ],
    },
    {
      matcher: "/admin/product-families",
      method: "POST",
      middlewares: [
        adminAuth,
        validateAndTransformBody(CreateProductFamilySchema),
      ],
    },
    {
      matcher: "/admin/product-families/:id",
      method: "GET",
      middlewares: [adminAuth],
    },
    {
      matcher: "/admin/product-families/:id",
      method: "POST",
      middlewares: [
        adminAuth,
        validateAndTransformBody(UpdateProductFamilySchema),
      ],
    },
    {
      matcher: "/admin/product-families/:id",
      method: "DELETE",
      middlewares: [adminAuth],
    },
    {
      matcher: "/admin/product-families/:id/members",
      method: "POST",
      middlewares: [
        adminAuth,
        validateAndTransformBody(SetProductFamilyMembersSchema),
      ],
    },
    {
      matcher: "/admin/products/:id/product-family",
      method: "GET",
      middlewares: [adminAuth],
    },
  ],
})
