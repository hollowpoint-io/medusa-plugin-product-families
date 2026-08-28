import { defineRouteConfig } from "@medusajs/admin-sdk"
import { SquaresPlus } from "@medusajs/icons"
import {
  Badge,
  Button,
  Container,
  FocusModal,
  Heading,
  Input,
  Prompt,
  Select,
  Table,
  Text,
  toast,
} from "@medusajs/ui"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { sdk } from "../../lib/sdk"

type ProductFamily = {
  id: string
  handle: string
  title: string
  status: "draft" | "active"
  member_count: number
}

type FamilyList = {
  families: ProductFamily[]
  count: number
}

const ProductFamiliesPage = () => {
  const queryClient = useQueryClient()
  const [q, setQ] = useState("")
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<ProductFamily | null>(null)
  const [draft, setDraft] = useState({
    title: "",
    handle: "",
    status: "draft" as "draft" | "active",
  })

  const { data, isLoading } = useQuery<FamilyList>({
    queryKey: ["product-families", q],
    queryFn: () =>
      sdk.client.fetch(
        "/admin/product-families?limit=100" +
          (q ? "&q=" + encodeURIComponent(q) : ""),
      ),
  })

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["product-families"] })

  const createFamily = useMutation({
    mutationFn: () =>
      sdk.client.fetch("/admin/product-families", {
        method: "POST",
        body: draft,
      }),
    onSuccess: () => {
      invalidate()
      setCreating(false)
      setDraft({ title: "", handle: "", status: "draft" })
      toast.success("Product family created")
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "Creation failed"),
  })

  const setStatus = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string
      status: "draft" | "active"
    }) =>
      sdk.client.fetch("/admin/product-families/" + id, {
        method: "POST",
        body: { status },
      }),
    onSuccess: () => {
      invalidate()
      toast.success("Product family updated")
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "Update failed"),
  })

  const deleteFamily = useMutation({
    mutationFn: (id: string) =>
      sdk.client.fetch("/admin/product-families/" + id, {
        method: "DELETE",
      }),
    onSuccess: () => {
      invalidate()
      setDeleting(null)
      toast.success("Product family deleted")
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "Deletion failed"),
  })

  const families = data?.families ?? []

  return (
    <Container className="p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex flex-col gap-1">
          <Heading level="h1">Product families</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Group sibling products for storefront selectors and combined listings.
          </Text>
        </div>
        <Button
          size="small"
          onClick={() => setCreating(true)}
        >
          Create family
        </Button>
      </div>

      <div className="border-y px-6 py-4">
        <Input
          size="small"
          placeholder="Search product families"
          value={q}
          onChange={(event) => setQ(event.target.value)}
        />
      </div>

      <Table>
        <Table.Header>
          <Table.Row>
            <Table.HeaderCell>Family</Table.HeaderCell>
            <Table.HeaderCell>Handle</Table.HeaderCell>
            <Table.HeaderCell>Members</Table.HeaderCell>
            <Table.HeaderCell>Status</Table.HeaderCell>
            <Table.HeaderCell />
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {families.map((family) => (
            <Table.Row key={family.id}>
              <Table.Cell>{family.title}</Table.Cell>
              <Table.Cell className="font-mono text-ui-fg-subtle">
                {family.handle}
              </Table.Cell>
              <Table.Cell>{family.member_count}</Table.Cell>
              <Table.Cell>
                <Badge
                  size="2xsmall"
                  color={family.status === "active" ? "green" : "grey"}
                >
                  {family.status}
                </Badge>
              </Table.Cell>
              <Table.Cell>
                <div className="flex justify-end gap-2">
                  <Button
                    size="small"
                    variant="secondary"
                    disabled={setStatus.isPending}
                    onClick={() =>
                      setStatus.mutate({
                        id: family.id,
                        status: family.status === "active" ? "draft" : "active",
                      })
                    }
                  >
                    {family.status === "active" ? "Set draft" : "Activate"}
                  </Button>
                  <Button
                    size="small"
                    variant="secondary"
                    onClick={() => setDeleting(family)}
                  >
                    Delete
                  </Button>
                </div>
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>

      {!isLoading && !families.length && (
        <Text size="small" className="px-6 py-4 text-ui-fg-subtle">
          No product families found.
        </Text>
      )}

      <FocusModal open={creating} onOpenChange={setCreating}>
        <FocusModal.Content>
          <FocusModal.Header>
            <div className="flex items-center justify-end gap-2">
              <FocusModal.Close asChild>
                <Button size="small" variant="secondary">
                  Cancel
                </Button>
              </FocusModal.Close>
              <Button
                size="small"
                isLoading={createFamily.isPending}
                disabled={!draft.title.trim() || !draft.handle.trim()}
                onClick={() => createFamily.mutate()}
              >
                Create
              </Button>
            </div>
          </FocusModal.Header>
          <FocusModal.Body>
            <div className="mx-auto flex max-w-xl flex-col gap-4 px-6 py-8">
              <Heading level="h1">Create product family</Heading>
              <div className="flex flex-col gap-2">
                <Text size="small" weight="plus">Title</Text>
                <Input
                  value={draft.title}
                  onChange={(event) =>
                    setDraft({ ...draft, title: event.target.value })
                  }
                />
              </div>
              <div className="flex flex-col gap-2">
                <Text size="small" weight="plus">Handle</Text>
                <Input
                  value={draft.handle}
                  onChange={(event) =>
                    setDraft({ ...draft, handle: event.target.value })
                  }
                />
              </div>
              <div className="flex flex-col gap-2">
                <Text size="small" weight="plus">Status</Text>
                <Select
                  value={draft.status}
                  onValueChange={(status) =>
                    setDraft({
                      ...draft,
                      status: status as "draft" | "active",
                    })
                  }
                >
                  <Select.Trigger><Select.Value /></Select.Trigger>
                  <Select.Content>
                    <Select.Item value="draft">Draft</Select.Item>
                    <Select.Item value="active">Active</Select.Item>
                  </Select.Content>
                </Select>
              </div>
            </div>
          </FocusModal.Body>
        </FocusModal.Content>
      </FocusModal>

      <Prompt open={Boolean(deleting)} onOpenChange={() => setDeleting(null)}>
        <Prompt.Content>
          <Prompt.Header>
            <Prompt.Title>Delete product family?</Prompt.Title>
            <Prompt.Description>
              This also removes every membership in the family.
            </Prompt.Description>
          </Prompt.Header>
          <Prompt.Footer>
            <Prompt.Cancel>Cancel</Prompt.Cancel>
            <Prompt.Action
              isLoading={deleteFamily.isPending}
              onClick={() => deleting && deleteFamily.mutate(deleting.id)}
            >
              Delete
            </Prompt.Action>
          </Prompt.Footer>
        </Prompt.Content>
      </Prompt>
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Product families",
  icon: SquaresPlus,
})

export default ProductFamiliesPage
