import { MedusaError } from "@medusajs/framework/utils"
import { assertExpectedMemberIds } from "../member-preimage"

describe("assertExpectedMemberIds", () => {
  it("allows writes when no preimage is supplied", () => {
    expect(() => assertExpectedMemberIds(["prod_1"])).not.toThrow()
  })

  it("allows matching unordered preimages", () => {
    expect(() =>
      assertExpectedMemberIds(["prod_2", "prod_1"], ["prod_1", "prod_2"]),
    ).not.toThrow()
  })

  it("rejects a stale member list", () => {
    expect(() =>
      assertExpectedMemberIds(["prod_1", "prod_3"], ["prod_1", "prod_2"]),
    ).toThrow(MedusaError)
  })
})
