import type { Context } from "@medusajs/framework/types"
import { InjectTransactionManager, MedusaContext, MedusaService } from "@medusajs/framework/utils"
import ProductFamily from "./models/product-family"
import ProductFamilyMember from "./models/product-family-member"

class ProductFamiliesModuleService extends MedusaService({
  ProductRange: ProductFamily,
  RangeMember: ProductFamilyMember,
}) {
  @InjectTransactionManager()
  async withWriteLock<Result>(
    action: (context: Context) => Promise<Result>,
    @MedusaContext() context: Context = {},
  ): Promise<Result> {
    const manager = context.transactionManager as { execute: (sql: string, parameters: unknown[]) => Promise<unknown> }
    await manager.execute("select pg_advisory_xact_lock(?, ?)", [19444001, 1])
    return action(context)
  }
}

export default ProductFamiliesModuleService
