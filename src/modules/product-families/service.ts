import { MedusaService } from "@medusajs/framework/utils"
import ProductFamily from "./models/product-family"
import ProductFamilyMember from "./models/product-family-member"

class ProductFamiliesModuleService extends MedusaService({
  ProductRange: ProductFamily,
  RangeMember: ProductFamilyMember,
}) {}

export default ProductFamiliesModuleService
