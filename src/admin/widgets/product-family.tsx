import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { DetailWidgetProps, HttpTypes } from "@medusajs/framework/types"
import {
  Badge,
  Button,
  Container,
  FocusModal,
  Heading,
  Input,
  Text,
  toast,
} from "@medusajs/ui"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { queryFailureMessage } from "../lib/query-error"
import { sdk } from "../lib/sdk"
import { canManageCatalog, useStaffAccess } from "../lib/staff-access"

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
  count: number
  limit: number
  offset: number
}

const ProductFamilyWidget = ({
  data: product,
}: DetailWidgetProps<HttpTypes.AdminProduct>) => {
  const queryClient = useQueryClient()
  const { data: staff } = useStaffAccess()
  const writable = canManageCatalog(staff?.access)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [offset, setOffset] = useState(0)
  const limit = 20
  const queryKey = ["product-family", product.id]
  const query = useQuery<ProductFamilyResponse>({
    queryKey,
    queryFn: () =>
      sdk.client.fetch("/admin/products/" + product.id + "/product-family"),
  })
  const listQuery = useQuery<FamilyList>({
    queryKey: ["product-families", "picker", search, offset, limit],
    queryFn: () =>
      sdk.client.fetch(
        `/admin/product-families?limit=${limit}&offset=${offset}${
          search ? `&q=${encodeURIComponent(search)}` : ""
        }`,
      ),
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
        {
          method: "POST",
          body: {
            members,
            expected_member_ids: current.members.map((member) => member.product_id),
          },
        },
      )
    },
    onSuccess: () => {
      invalidate()
      setPickerOpen(false)
      toast.success("Product family assigned")
    },
    onError: (error: unknown) => {
      invalidate()
      toast.error(error instanceof Error ? error.message : "Assignment failed")
    },
  })

  const remove = useMutation({
    mutationFn: () =>
      sdk.client.fetch(
        "/admin/product-families/" + query.data!.family!.id + "/members",
        {
          method: "POST",
          body: {
            members: query.data!.members
              .filter((member) => member.product_id !== product.id)
              .map((member) => ({
                product_id: member.product_id,
                position: member.position,
                label: member.label,
              })),
            expected_member_ids: query.data!.members.map(
              (member) => member.product_id,
            ),
          },
        },
      ),
    onSuccess: () => {
      invalidate()
      toast.success("Product removed from family")
    },
    onError: (error: unknown) => {
      invalidate()
      toast.error(error instanceof Error ? error.message : "Removal failed")
    },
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
        {writable && <Button
          size="small"
          variant="secondary"
          disabled={query.isError || query.isPending || assign.isPending || remove.isPending}
          onClick={() => setPickerOpen(true)}
        >
          {query.data?.family ? "Change" : "Assign"}
        </Button>}
      </div>

      <div className="px-6 py-4">
        {query.isLoading ? (
          <Text size="small" className="text-ui-fg-subtle">Loading family...</Text>
        ) : query.isError ? (
          <div className="flex flex-col gap-2">
            <Text size="small">{queryFailureMessage(query.error)}</Text>
            <Button size="small" variant="secondary" onClick={() => query.refetch()}>
              Retry
            </Button>
          </div>
        ) : query.data?.family ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <Text size="small" weight="plus">{query.data.family.title}</Text>
                <Badge
                  size="2xsmall"
                  color={query.data.family.status === "active" ? "green" : "grey"}
                >
                  {query.data.family.status}
                </Badge>
              </div>
              <Text size="small" className="text-ui-fg-subtle">
                {query.data.members.length} member
                {query.data.members.length === 1 ? "" : "s"}
              </Text>
            </div>
            {writable && <Button
              size="small"
              variant="secondary"
              isLoading={remove.isPending}
              onClick={() => remove.mutate()}
            >
              Remove
            </Button>}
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
              <Input
                placeholder="Search families"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setOffset(0)
                }}
              />
              {listQuery.isLoading && (
                <Text size="small" className="text-ui-fg-subtle">
                  Loading families…
                </Text>
              )}
              {listQuery.isError && (
                <div className="flex flex-col gap-2">
                  <Text size="small">{queryFailureMessage(listQuery.error)}</Text>
                  <Button size="small" variant="secondary" onClick={() => listQuery.refetch()}>
                    Retry
                  </Button>
                </div>
              )}
              {(listQuery.data?.families ?? []).map((family) => (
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
                      {family.handle} · {family.member_count} members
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
              {!listQuery.isLoading && !listQuery.isError && !listQuery.data?.families.length && (
                <Text size="small" className="text-ui-fg-subtle">
                  No families match this search.
                </Text>
              )}
              <div className="flex items-center justify-between">
                <Text size="small" className="text-ui-fg-subtle">
                  {listQuery.data?.count ?? 0} families
                </Text>
                <div className="flex gap-2">
                  <Button
                    size="small"
                    variant="secondary"
                    disabled={offset === 0}
                    onClick={() => setOffset(Math.max(0, offset - limit))}
                  >
                    Previous
                  </Button>
                  <Button
                    size="small"
                    variant="secondary"
                    disabled={offset + limit >= (listQuery.data?.count ?? 0)}
                    onClick={() => setOffset(offset + limit)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          </FocusModal.Body>
        </FocusModal.Content>
      </FocusModal>
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "product.details.after",
  id: "hollowpoint-product-families:product-family",
})

export default ProductFamilyWidget
