'use client';

import * as React from 'react';
import { useAuth } from '@/lib/auth/auth-context';
import { useCompanies, useCreateCompany, useUpdateCompany, type CompanyListItem } from '@/lib/hooks/use-companies';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { HelpDialog } from '@/components/ui/help-dialog';

export default function EmpresasPage() {
  const { refetchMe } = useAuth();
  const { data: companies, isLoading } = useCompanies();
  const createCompany = useCreateCompany();
  const updateCompany = useUpdateCompany();

  const [createOpen, setCreateOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  const [cnpj, setCnpj] = React.useState('');

  const [editing, setEditing] = React.useState<CompanyListItem | null>(null);
  const [editName, setEditName] = React.useState('');
  const [editCnpj, setEditCnpj] = React.useState('');

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await createCompany.mutateAsync({ name, cnpj: cnpj || undefined });
    await refetchMe();
    setName('');
    setCnpj('');
    setCreateOpen(false);
  }

  function openEdit(company: CompanyListItem) {
    setEditing(company);
    setEditName(company.name);
    setEditCnpj(company.cnpj ?? '');
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    await updateCompany.mutateAsync({ id: editing.id, input: { name: editName, cnpj: editCnpj || undefined } });
    await refetchMe();
    setEditing(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <h1 className="text-xl font-semibold">Empresas</h1>
          <HelpDialog title="Como funciona Empresas">
            <ul>
              <li>Multiempresa: um usuário pode ter acesso a mais de uma empresa.</li>
              <li>
                Tudo (contas bancárias, categorias, plano de contas, centros de custo, lançamentos, regras) é
                isolado por empresa — nenhum dado de uma referencia o de outra.
              </li>
              <li>Troque de empresa pelo seletor no topo da página a qualquer momento.</li>
              <li>CNPJ é opcional, mas validado com dígito verificador se informado.</li>
            </ul>
          </HelpDialog>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button>Nova empresa</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nova empresa</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">Nome</Label>
                <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cnpj">CNPJ (opcional)</Label>
                <Input id="cnpj" value={cnpj} onChange={(e) => setCnpj(e.target.value)} />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={createCompany.isPending}>
                  {createCompany.isPending ? 'Salvando...' : 'Salvar'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>CNPJ</TableHead>
            <TableHead>Papel</TableHead>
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
          {companies?.map((c) => (
            <TableRow key={c.id}>
              <TableCell className="font-medium">{c.name}</TableCell>
              <TableCell>{c.cnpj ?? '-'}</TableCell>
              <TableCell>
                <Badge variant="secondary">{c.role}</Badge>
              </TableCell>
              <TableCell>
                <Button variant="ghost" size="sm" onClick={() => openEdit(c)}>
                  Editar
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar empresa</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-name">Nome</Label>
              <Input id="edit-name" required value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-cnpj">CNPJ (opcional)</Label>
              <Input id="edit-cnpj" value={editCnpj} onChange={(e) => setEditCnpj(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={updateCompany.isPending}>
                {updateCompany.isPending ? 'Salvando...' : 'Salvar'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
