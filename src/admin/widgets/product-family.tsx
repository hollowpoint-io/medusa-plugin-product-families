import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { DetailWidgetProps, HttpTypes } from "@medusajs/framework/types"
import {
  Badge,
  Button,
  Container,
  FocusModal,
  Heading,
  Text,
  toast,
} from "@medusajs/ui"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { sdk } from "../lib/sdk"

type Member = {
  product_id: string
  position: number
  label: string | null
  product: { title: string } | null
}

type Family = {
  id: string
  title: string
  handle: string
  status: "draft" | "active"
}

type ProductFamilyResponse = {
  family: Family | null
  members: Member[]
}

type FamilyList = {
  families: Array<Family & { member_count: number }>
}

const ProductFamilyWidget = ({
  data: product,
}: DetailWidgetProps<HttpTypes.AdminProduct>) => {
  const queryClient = useQueryClient()
  const [pickerOpen, setPickerOpen] = useState(false)
  const queryKey = ["product-family", product.id]
  const { data, isLoading } = useQuery<ProductFamilyResponse>({
    queryKey,
    queryFn: () =>
      sdk.client.fetch("/admin/products/" + product.id + "/product-family"),
  })
  const { data: list } = useQuery<FamilyList>({
    queryKey: ["product-families", "picker"],
    queryFn: () => sdk.client.fetch("/admin/product-families?limit=100"),
    enabled: pickerOpen,
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey })
    queryClient.invalidateQueries({ queryKey: ["product-families"] })
  }

  const assign = useMutation({
    mutationFn: async (family: Family) => {
      const current = await sdk.client.fetch<ProductFamilyResponse>(
        "/admin/product-families/" + family.id,
      )
      const members = current.members
        .filter((member) => member.product_id !== product.id)
        .map((member) => ({
          product_id: member.product_id,
          position: member.position,
          label: member.label,
        }))
      members.push({
        product_id: product.id,
        position: members.length,
        label: product.title,
      })
      return sdk.client.fetch(
        "/admin/product-families/" + family.id + "/members",
        { method: "POST", body: { members } },
      )
    },
    onSuccess: () => {
      invalidate()
      setPickerOpen(false)
      toast.success("Product family assigned")
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "Assignment failed"),
  })

  const remove = useMutation({
    mutationFn: () =>
      sdk.client.fetch(
        "/admin/product-families/" + data!.family!.id + "/members",
        {
          method: "POST",
          body: {
            members: data!.members
              .filter((member) => member.product_id !== product.id)
              .map((member) => ({
                product_id: member.product_id,
                position: member.position,
                label: member.label,
              })),
          },
        },
      ),
    onSuccess: () => {
      invalidate()
      toast.success("Product removed from family")
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "Removal failed"),
  })

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex flex-col gap-1">
          <Heading level="h2">Product family</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Sibling products shown together on the storefront.
          </Text>
        </div>
        <Button
          size="small"
          variant="secondary"
          onClick={() => setPickerOpen(true)}
        >
          {data?.family ? "Change" : "Assign"}
        </Button>
      </div>

      <div className="px-6 py-4">
        {isLoading ? (
          <Text size="small" className="text-ui-fg-subtle">Loading family...</Text>
        ) : data?.family ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <Text size="small" weight="plus">{data.family.title}</Text>
                <Badge
                  size="2xsmall"
                  color={data.family.status === "active" ? "green" : "grey"}
                >
                  {data.family.status}
                </Badge>
              </div>
              <Text size="small" className="text-ui-fg-subtle">
                {data.members.length} member
                {data.members.length === 1 ? "" : "s"}
              </Text>
            </div>
            <Button
              size="small"
              variant="secondary"
              isLoading={remove.isPending}
              onClick={() => remove.mutate()}
            >
              Remove
            </Button>
          </div>
        ) : (
          <Text size="small" className="text-ui-fg-subtle">
            This product is not assigned to a family.
          </Text>
        )}
      </div>

      <FocusModal open={pickerOpen} onOpenChange={setPickerOpen}>
        <FocusModal.Content>
          <FocusModal.Header>
            <FocusModal.Close asChild>
              <Button size="small" variant="secondary">Close</Button>
            </FocusModal.Close>
          </FocusModal.Header>
          <FocusModal.Body>
            <div className="mx-auto flex max-w-2xl flex-col gap-3 px-6 py-8">
              <Heading level="h1">Assign product family</Heading>
              {(list?.families ?? []).map((family) => (
                <Button
                  key={family.id}
                  size="small"
                  variant="secondary"
                  className="h-auto w-full justify-between px-4 py-3 text-left"
                  disabled={assign.isPending}
                  onClick={() => assign.mutate(family)}
                >
                  <span className="flex flex-col">
                    <Text size="small" weight="plus">{family.title}</Text>
                    <Text size="small" className="text-ui-fg-subtle">
                      {family.member_count} members
                    </Text>
                  </span>
                  <Badge
                    size="2xsmall"
                    color={family.status === "active" ? "green" : "grey"}
                  >
                    {family.status}
                  </Badge>
                </Button>
              ))}
              {!list?.families.length && (
                <Text size="small" className="text-ui-fg-subtle">
                  Create a product family from the main navigation first.
                </Text>
              )}
            </div>
          </FocusModal.Body>
        </FocusModal.Content>
      </FocusModal>
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "product.details.after",
})

export default ProductFamilyWidget
