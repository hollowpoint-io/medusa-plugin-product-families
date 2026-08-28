import { Module } from "@medusajs/framework/utils"
import ProductFamiliesModuleService from "./service"

export const PRODUCT_FAMILIES_MODULE = "productFamilies"

export default Module(PRODUCT_FAMILIES_MODULE, {
  service: ProductFamiliesModuleService,
})
