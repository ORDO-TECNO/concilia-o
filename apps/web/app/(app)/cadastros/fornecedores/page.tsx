'use client';

import * as React from 'react';
import { useAuth } from '@/lib/auth/auth-context';
import { useParties, useCreateParty, useUpdateParty, useDeleteParty, type Party } from '@/lib/hooks/use-parties';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { HelpDialog } from '@/components/ui/help-dialog';
import { PartyKind } from '@conciliacao/shared';

const KIND_LABELS: Record<string, string> = {
  FORNECEDOR: 'Fornecedor',
  CLIENTE: 'Cliente',
  AMBOS: 'Ambos',
};

interface FormState {
  name: string;
  document: string;
  kind: string;
}

function emptyForm(): FormState {
  return { name: '', document: '', kind: PartyKind.AMBOS };
}

export default function FornecedoresPage() {
  const { currentCompanyId } = useAuth();
  const [search, setSearch] = React.useState('');
  const { data: parties, isLoading } = useParties(currentCompanyId, search);
  const createParty = useCreateParty(currentCompanyId);
  const updateParty = useUpdateParty(currentCompanyId);
  const deleteParty = useDeleteParty(currentCompanyId);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [createForm, setCreateForm] = React.useState<FormState>(emptyForm());

  const [editing, setEditing] = React.useState<Party | null>(null);
  const [editForm, setEditForm] = React.useState<FormState>(emptyForm());

  if (!currentCompanyId) {
    return <p className="text-sm text-muted-foreground">Selecione uma empresa no topo da página.</p>;
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await createParty.mutateAsync({
      name: createForm.name,
      document: createForm.document || undefined,
      kind: createForm.kind as PartyKind,
    });
    setCreateForm(emptyForm());
    setCreateOpen(false);
  }

  function openEdit(party: Party) {
    setEditing(party);
    setEditForm({ name: party.name, document: party.document ?? '', kind: party.kind });
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    await updateParty.mutateAsync({
      id: editing.id,
      input: { name: editForm.name, document: editForm.document || undefined, kind: editForm.kind as PartyKind },
    });
    setEditing(null);
  }

  function handleDelete(id: string, name: string) {
    if (!confirm(`Excluir "${name}"? Esta ação não pode ser desfeita.`)) return;
    deleteParty.mutate(id);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-1">
          <h1 className="text-xl font-semibold">Fornecedores e clientes</h1>
          <HelpDialog title="Como funciona Fornecedores e Clientes">
            <ul>
              <li>CNPJ/CPF é opcional, mas validado com dígito verificador se informado.</li>
              <li>Tipo: Fornecedor, Cliente ou Ambos.</li>
              <li>Pode ser atribuído a um lançamento manualmente, ou automaticamente por uma Regra.</li>
              <li>
                Numa regra, o fornecedor só é definido pela regra se o lançamento ainda não tiver um — a regra
                nunca sobrescreve uma escolha manual.
              </li>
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
                <DialogTitle>Novo fornecedor/cliente</DialogTitle>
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
                  <Label htmlFor="document">CNPJ/CPF (opcional)</Label>
                  <Input
                    id="document"
                    value={createForm.document}
                    onChange={(e) => setCreateForm((f) => ({ ...f, document: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Tipo</Label>
                  <Select value={createForm.kind} onValueChange={(v) => setCreateForm((f) => ({ ...f, kind: v }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(KIND_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={createParty.isPending}>
                    {createParty.isPending ? 'Salvando...' : 'Salvar'}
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
            <TableHead>Documento</TableHead>
            <TableHead>Tipo</TableHead>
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
          {parties?.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="font-medium">{p.name}</TableCell>
              <TableCell>{p.document ?? '-'}</TableCell>
              <TableCell>
                <Badge variant="outline">{KIND_LABELS[p.kind]}</Badge>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <Button variant="ghost" size="sm" onClick={() => openEdit(p)}>
                  Editar
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(p.id, p.name)}>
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
            <DialogTitle>Editar fornecedor/cliente</DialogTitle>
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
              <Label htmlFor="edit-document">CNPJ/CPF (opcional)</Label>
              <Input
                id="edit-document"
                value={editForm.document}
                onChange={(e) => setEditForm((f) => ({ ...f, document: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Tipo</Label>
              <Select value={editForm.kind} onValueChange={(v) => setEditForm((f) => ({ ...f, kind: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(KIND_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={updateParty.isPending}>
                {updateParty.isPending ? 'Salvando...' : 'Salvar'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
