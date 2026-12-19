'use client';

import * as React from 'react';
import { useAuth } from '@/lib/auth/auth-context';
import {
  useCostCenters,
  useCreateCostCenter,
  useUpdateCostCenter,
  useDeleteCostCenter,
  type CostCenter,
} from '@/lib/hooks/use-cost-centers';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { HelpDialog } from '@/components/ui/help-dialog';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface FormState {
  name: string;
  code: string;
}

function emptyForm(): FormState {
  return { name: '', code: '' };
}

export default function CentrosDeCustoPage() {
  const { currentCompanyId } = useAuth();
  const [search, setSearch] = React.useState('');
  const { data: costCenters, isLoading } = useCostCenters(currentCompanyId, search);
  const createCostCenter = useCreateCostCenter(currentCompanyId);
  const updateCostCenter = useUpdateCostCenter(currentCompanyId);
  const deleteCostCenter = useDeleteCostCenter(currentCompanyId);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [createForm, setCreateForm] = React.useState<FormState>(emptyForm());

  const [editing, setEditing] = React.useState<CostCenter | null>(null);
  const [editForm, setEditForm] = React.useState<FormState>(emptyForm());

  if (!currentCompanyId) {
    return <p className="text-sm text-muted-foreground">Selecione uma empresa no topo da página.</p>;
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await createCostCenter.mutateAsync({ name: createForm.name, code: createForm.code || undefined });
    setCreateForm(emptyForm());
    setCreateOpen(false);
  }

  function openEdit(cc: CostCenter) {
    setEditing(cc);
    setEditForm({ name: cc.name, code: cc.code ?? '' });
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    await updateCostCenter.mutateAsync({ id: editing.id, input: { name: editForm.name, code: editForm.code || undefined } });
    setEditing(null);
  }

  function handleDelete(id: string, name: string) {
    if (!confirm(`Excluir o centro de custo "${name}"? Esta ação não pode ser desfeita.`)) return;
    deleteCostCenter.mutate(id);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-1">
          <h1 className="text-xl font-semibold">Centros de custo</h1>
          <HelpDialog title="Como funciona Centro de Custo">
            <ul>
              <li>Lista simples, sem hierarquia (ex: Administrativo, Comercial, Produção).</li>
              <li>Atribuído a um lançamento manualmente — inline na grade de Lançamentos ou em lote.</li>
              <li>Usado como filtro em Lançamentos e nos Relatórios de Entradas/Saídas.</li>
              <li>Pra excluir um centro com lançamentos vinculados, desative em vez de excluir.</li>
            </ul>
          </HelpDialog>
        </div>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Buscar por nome..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-64"
          />
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button>Novo</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Novo centro de custo</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="name">Nome</Label>
                  <Input
                    id="name"
                    required
                    value={createForm.name}
                    onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="code">Código (opcional)</Label>
                  <Input id="code" value={createForm.code} onChange={(e) => setCreateForm((f) => ({ ...f, code: e.target.value }))} />
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={createCostCenter.isPending}>
                    {createCostCenter.isPending ? 'Salvando...' : 'Salvar'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>Código</TableHead>
            <TableHead>Status</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && (
            <TableRow>
              <TableCell colSpan={4} className="text-muted-foreground">
                Carregando...
              </TableCell>
            </TableRow>
          )}
          {costCenters?.map((c) => (
            <TableRow key={c.id}>
              <TableCell className="font-medium">{c.name}</TableCell>
              <TableCell>{c.code ?? '-'}</TableCell>
              <TableCell>
                <Badge variant={c.isActive ? 'success' : 'secondary'}>{c.isActive ? 'Ativo' : 'Inativo'}</Badge>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <Button variant="ghost" size="sm" onClick={() => openEdit(c)}>
                  Editar
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => updateCostCenter.mutate({ id: c.id, input: { isActive: !c.isActive } })}
                >
                  {c.isActive ? 'Desativar' : 'Reativar'}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(c.id, c.name)}>
                  Excluir
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar centro de custo</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-name">Nome</Label>
              <Input
                id="edit-name"
                required
                value={editForm.name}
                onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-code">Código (opcional)</Label>
              <Input id="edit-code" value={editForm.code} onChange={(e) => setEditForm((f) => ({ ...f, code: e.target.value }))} />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={updateCostCenter.isPending}>
                {updateCostCenter.isPending ? 'Salvando...' : 'Salvar'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
