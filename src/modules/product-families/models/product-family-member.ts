import { model } from "@medusajs/framework/utils"

const ProductFamilyMember = model
  .define("range_member", {
    id: model.id().primaryKey(),
    range_id: model.text(),
    product_id: model.text().unique(),
    position: model.number().default(0),
    label: model.text().nullable(),
  })
  .indexes([{ on: ["range_id"] }])

export default ProductFamilyMember
