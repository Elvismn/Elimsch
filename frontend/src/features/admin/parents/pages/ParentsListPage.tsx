import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit, Loader2, Plus, Trash2, Users } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';

import { buildPath } from '@/app/routePaths';
import { Pagination } from '@/components/data-table/Pagination';
import { SearchInput } from '@/components/data-table/SearchInput';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { TableSkeleton } from '@/components/feedback/TableSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useCreateParent, useDeleteParent, useUpdateParent, useParents } from '../hooks';
import { parentSchema, type ParentInput } from '../schemas';
import type { Parent } from '../api';

const RELATIONSHIPS: ParentInput['relationship'][] = ['mother', 'father', 'guardian', 'other'];

export function ParentsListPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Parent | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Parent | null>(null);

  const { data, isLoading } = useParents({ page, limit: 20, search: search || undefined });
  const createMut = useCreateParent();
  const updateMut = useUpdateParent();
  const deleteMut = useDeleteParent();

  return (
    <>
      <PageHeader
        title="Parents"
        description="Manage parent records. Parents do not log in — they are data records only."
        actions={
          <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus className="h-4 w-4" /> New Parent
          </Button>
        }
      />

      <div className="mb-4">
        <SearchInput
          value={search}
          onChange={(v) => { setSearch(v); setPage(1); }}
          placeholder="Search by name, phone, email…"
        />
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No parents found"
          description={search ? 'Try a different search.' : 'Create the first parent record.'}
          action={
            <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
              <Plus className="h-4 w-4" /> New Parent
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Phone</th>
                  <th className="px-4 py-3 text-left">Email</th>
                  <th className="px-4 py-3 text-left">Relationship</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((p) => (
                  <tr key={p._id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 font-medium">
                      <Link to={buildPath.adminParentDetail(p._id)} className="hover:underline">
                        {p.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{p.phone}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.email ?? '—'}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline">{p.relationship}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={p.isActive ? 'success' : 'destructive'}>
                        {p.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => { setEditing(p); setDialogOpen(true); }}
                          aria-label="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setConfirmDelete(p)}
                          aria-label="Delete"
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={data.pagination} onChange={setPage} />
        </Card>
      )}

      <ParentFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        parent={editing}
        onSubmit={(values) => {
          if (editing) {
            updateMut.mutate(
              { id: editing._id, data: values },
              { onSuccess: () => setDialogOpen(false) },
            );
          } else {
            createMut.mutate(values, { onSuccess: () => setDialogOpen(false) });
          }
        }}
        isSubmitting={createMut.isPending || updateMut.isPending}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onOpenChange={(v) => !v && setConfirmDelete(null)}
        title="Delete parent?"
        description={
          confirmDelete
            ? `${confirmDelete.name} will be soft-deleted. This will fail if they still have active students linked.`
            : ''
        }
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() => {
          if (!confirmDelete) return;
          deleteMut.mutate(confirmDelete._id, { onSuccess: () => setConfirmDelete(null) });
        }}
        isLoading={deleteMut.isPending}
      />
    </>
  );
}

interface FormProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  parent: Parent | null;
  onSubmit: (values: ParentInput) => void;
  isSubmitting: boolean;
}

function ParentFormDialog({ open, onOpenChange, parent, onSubmit, isSubmitting }: FormProps) {
  const isEdit = Boolean(parent);
  const form = useForm<ParentInput>({
    resolver: zodResolver(parentSchema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      address: '',
      relationship: 'guardian',
      isActive: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset(
      parent
        ? {
            name: parent.name,
            phone: parent.phone,
            email: parent.email ?? '',
            address: parent.address ?? '',
            relationship: parent.relationship,
            isActive: parent.isActive,
          }
        : {
            name: '',
            phone: '',
            email: '',
            address: '',
            relationship: 'guardian',
            isActive: true,
          },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, parent?._id]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Parent' : 'New Parent'}</DialogTitle>
          <DialogDescription>Parents are records only — they cannot log in.</DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3" noValidate>
          <Field label="Name" error={form.formState.errors.name?.message}>
            <Input {...form.register('name')} />
          </Field>
          <Field label="Phone" error={form.formState.errors.phone?.message}>
            <Input {...form.register('phone')} />
          </Field>
          <Field label="Email (optional)" error={form.formState.errors.email?.message}>
            <Input type="email" {...form.register('email')} />
          </Field>
          <Field label="Address (optional)">
            <Input {...form.register('address')} />
          </Field>
          <Field label="Relationship">
            <select
              {...form.register('relationship')}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
            >
              {RELATIONSHIPS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" {...form.register('isActive')} /> Active
          </label>

          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? 'Save' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}