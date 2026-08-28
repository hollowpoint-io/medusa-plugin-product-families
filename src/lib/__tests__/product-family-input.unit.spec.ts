import { normalizeProductFamilyMembers } from "../product-family-input"

describe("normalizeProductFamilyMembers", () => {
  it("deduplicates products and preserves the first position", () => {
    expect(normalizeProductFamilyMembers([
      { product_id: "prod_1", label: "One" },
      { product_id: "prod_1", label: "Duplicate" },
      { product_id: "prod_2", position: 9 },
    ])).toEqual([
      { product_id: "prod_1", position: 0, label: "One" },
      { product_id: "prod_2", position: 9, label: null },
    ])
  })

  it("drops blank product ids and normalizes blank labels", () => {
    expect(normalizeProductFamilyMembers([
      { product_id: " " },
      { product_id: " prod_1 ", label: " " },
    ])).toEqual([
      { product_id: "prod_1", position: 1, label: null },
    ])
  })
})
