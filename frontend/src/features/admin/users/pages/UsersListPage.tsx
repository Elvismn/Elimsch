import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit, Loader2, Plus, Trash2, Users as UsersIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { Pagination } from '@/components/data-table/Pagination';
import { SearchInput } from '@/components/data-table/SearchInput';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner';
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
import type { User, UserRole } from '@/types/domain';

import { useCreateUser, useDeleteUser, useUpdateUser, useUsers } from '../hooks';
import { userCreateSchema, userUpdateSchema, type UserCreateInput, type UserUpdateInput } from '../schemas';

const ROLE_OPTIONS: UserRole[] = ['admin', 'driver', 'co-driver'];

export function UsersListPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<User | null>(null);

  const { data, isLoading } = useUsers({
    page, limit: 20,
    search: search || undefined,
    role: roleFilter === 'all' ? undefined : roleFilter,
  });
  const createMut = useCreateUser();
  const updateMut = useUpdateUser();
  const deleteMut = useDeleteUser();

  return (
    <>
      <PageHeader
        title="Users"
        description="Manage admin, driver, and co-driver accounts."
        actions={
          <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus className="h-4 w-4" /> New User
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 md:flex-row">
        <div className="flex-1">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by name, email, phone…" />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => { setRoleFilter(e.target.value as UserRole | 'all'); setPage(1); }}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
        >
          <option value="all">All roles</option>
          {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>

      {isLoading ? (
        <LoadingSpinner label="Loading users…" />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={UsersIcon}
          title="No users found"
          description={search || roleFilter !== 'all' ? 'Try a different filter.' : 'Create the first user.'}
          action={<Button onClick={() => { setEditing(null); setDialogOpen(true); }}><Plus className="h-4 w-4" /> New User</Button>}
        />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Email</th>
                  <th className="px-4 py-3 text-left">Role</th>
                  <th className="px-4 py-3 text-left">Phone</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((u) => (
                  <tr key={u._id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 font-medium">{u.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                    <td className="px-4 py-3"><Badge variant="outline">{u.role}</Badge></td>
                    <td className="px-4 py-3 text-muted-foreground">{u.phone}</td>
                    <td className="px-4 py-3">
                      <Badge variant={u.isActive ? 'success' : 'destructive'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => { setEditing(u); setDialogOpen(true); }} aria-label="Edit">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setConfirmDelete(u)} aria-label="Delete">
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

      <UserFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        user={editing}
        onSubmit={(values) => {
          if (editing) {
            const payload = { ...values } as UserUpdateInput;
            if (!payload.password) delete payload.password;
            updateMut.mutate({ id: editing._id, data: payload }, { onSuccess: () => setDialogOpen(false) });
          } else {
            createMut.mutate(values as UserCreateInput, { onSuccess: () => setDialogOpen(false) });
          }
        }}
        isSubmitting={createMut.isPending || updateMut.isPending}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onOpenChange={(v) => !v && setConfirmDelete(null)}
        title="Delete user?"
        description={confirmDelete ? `${confirmDelete.name} will be soft-deleted and lose access immediately.` : ''}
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
  user: User | null;
  onSubmit: (values: UserCreateInput | UserUpdateInput) => void;
  isSubmitting: boolean;
}

function UserFormDialog({ open, onOpenChange, user, onSubmit, isSubmitting }: FormProps) {
  const isEdit = Boolean(user);
  const form = useForm<UserCreateInput | UserUpdateInput>({
    resolver: zodResolver(isEdit ? userUpdateSchema : userCreateSchema),
    defaultValues: { name: '', email: '', role: 'driver', phone: '', isActive: true, password: '' },
  });

  useEffect(() => {
    if (!open) return;
    form.reset(
      user
        ? { name: user.name, email: user.email, role: user.role, phone: user.phone, isActive: user.isActive, password: '' }
        : { name: '', email: '', role: 'driver', phone: '', isActive: true, password: '' },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user?._id]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit User' : 'New User'}</DialogTitle>
          <DialogDescription>
            {isEdit ? 'Update user details. Leave password blank to keep current.' : 'Create a new user account.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3" noValidate>
          <Field label="Name" error={form.formState.errors.name?.message}><Input {...form.register('name')} /></Field>
          <Field label="Email" error={form.formState.errors.email?.message}><Input type="email" {...form.register('email')} /></Field>
          <Field label="Phone" error={form.formState.errors.phone?.message}><Input {...form.register('phone')} /></Field>
          <Field label="Role">
            <select {...form.register('role')} className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
              {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </Field>
          <Field label={isEdit ? 'New Password (optional)' : 'Password'} error={form.formState.errors.password?.message}>
            <Input type="password" {...form.register('password')} />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" {...form.register('isActive')} /> Active
          </label>

          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>Cancel</Button>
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