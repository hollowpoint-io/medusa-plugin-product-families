import { model } from "@medusajs/framework/utils"

const ProductFamily = model
  .define("product_range", {
    id: model.id().primaryKey(),
    handle: model.text().unique(),
    title: model.text(),
    status: model.enum(["draft", "active"]).default("draft"),
    source: model.enum(["import", "manual"]).default("manual"),
    metadata: model.json().nullable(),
  })
  .indexes([{ on: ["status"] }])

export default ProductFamily
