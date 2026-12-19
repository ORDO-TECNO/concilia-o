'use client';

import * as React from 'react';
import { useAuth } from '@/lib/auth/auth-context';
import {
  useBankAccounts,
  useCreateBankAccount,
  useDeleteBankAccount,
  useUpdateBankAccount,
  type BankAccount,
} from '@/lib/hooks/use-bank-accounts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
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
  bankName: string;
  bankCode: string;
  agencia: string;
  conta: string;
  contaDigito: string;
  apelido: string;
}

function emptyForm(): FormState {
  return { bankName: '', bankCode: '', agencia: '', conta: '', contaDigito: '', apelido: '' };
}

export default function ContasPage() {
  const { currentCompanyId } = useAuth();
  const { data: accounts, isLoading } = useBankAccounts(currentCompanyId);
  const createAccount = useCreateBankAccount(currentCompanyId);
  const updateAccount = useUpdateBankAccount(currentCompanyId);
  const deleteAccount = useDeleteBankAccount(currentCompanyId);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [createForm, setCreateForm] = React.useState<FormState>(emptyForm());

  const [editing, setEditing] = React.useState<BankAccount | null>(null);
  const [editForm, setEditForm] = React.useState<FormState>(emptyForm());

  if (!currentCompanyId) {
    return <p className="text-sm text-muted-foreground">Selecione uma empresa no topo da página.</p>;
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await createAccount.mutateAsync(createForm);
    setCreateForm(emptyForm());
    setCreateOpen(false);
  }

  function openEdit(acc: BankAccount) {
    setEditing(acc);
    setEditForm({
      bankName: acc.bankName ?? '',
      bankCode: acc.bankCode ?? '',
      agencia: acc.agencia ?? '',
      conta: acc.conta,
      contaDigito: acc.contaDigito ?? '',
      apelido: acc.apelido ?? '',
    });
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    await updateAccount.mutateAsync({ id: editing.id, input: editForm });
    setEditing(null);
  }

  function handleDelete(id: string, label: string) {
    if (!confirm(`Excluir a conta "${label}"? Esta ação não pode ser desfeita.`)) return;
    deleteAccount.mutate(id);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <h1 className="text-xl font-semibold">Contas bancárias</h1>
          <HelpDialog title="Como funciona Contas bancárias">
            <ul>
              <li>Cada conta cadastrada aqui é de onde você importa extratos (CSV ou OFX) na aba Importar.</li>
              <li>Apelido ajuda a identificar a conta nas telas de Importar e Lançamentos.</li>
              <li>Pra excluir uma conta com extratos já importados, desative em vez de excluir.</li>
            </ul>
          </HelpDialog>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button>Nova conta</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nova conta bancária</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="bankName">Banco</Label>
                  <Input
                    id="bankName"
                    value={createForm.bankName}
                    onChange={(e) => setCreateForm((f) => ({ ...f, bankName: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bankCode">Código (FEBRABAN)</Label>
                  <Input
                    id="bankCode"
                    value={createForm.bankCode}
                    onChange={(e) => setCreateForm((f) => ({ ...f, bankCode: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="agencia">Agência</Label>
                  <Input
                    id="agencia"
                    value={createForm.agencia}
                    onChange={(e) => setCreateForm((f) => ({ ...f, agencia: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="conta">Conta</Label>
                  <Input
                    id="conta"
                    required
                    value={createForm.conta}
                    onChange={(e) => setCreateForm((f) => ({ ...f, conta: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="apelido">Apelido</Label>
                <Input
                  id="apelido"
                  value={createForm.apelido}
                  onChange={(e) => setCreateForm((f) => ({ ...f, apelido: e.target.value }))}
                />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={createAccount.isPending}>
                  {createAccount.isPending ? 'Salvando...' : 'Salvar'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Apelido</TableHead>
            <TableHead>Banco</TableHead>
            <TableHead>Agência</TableHead>
            <TableHead>Conta</TableHead>
            <TableHead>Status</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && (
            <TableRow>
              <TableCell colSpan={6} className="text-muted-foreground">
                Carregando...
              </TableCell>
            </TableRow>
          )}
          {accounts?.map((acc) => (
            <TableRow key={acc.id}>
              <TableCell className="font-medium">{acc.apelido ?? '-'}</TableCell>
              <TableCell>
                {acc.bankName ?? '-'} {acc.bankCode ? `(${acc.bankCode})` : ''}
              </TableCell>
              <TableCell>{acc.agencia ?? '-'}</TableCell>
              <TableCell>
                {acc.conta}
                {acc.contaDigito ? `-${acc.contaDigito}` : ''}
              </TableCell>
              <TableCell>
                <Badge variant={acc.isActive ? 'success' : 'secondary'}>
                  {acc.isActive ? 'Ativa' : 'Inativa'}
                </Badge>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <Button variant="ghost" size="sm" onClick={() => openEdit(acc)}>
                  Editar
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => updateAccount.mutate({ id: acc.id, input: { isActive: !acc.isActive } })}
                  disabled={updateAccount.isPending}
                >
                  {acc.isActive ? 'Desativar' : 'Reativar'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(acc.id, acc.apelido ?? acc.conta)}
                  disabled={deleteAccount.isPending}
                >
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
            <DialogTitle>Editar conta bancária</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="edit-bankName">Banco</Label>
                <Input
                  id="edit-bankName"
                  value={editForm.bankName}
                  onChange={(e) => setEditForm((f) => ({ ...f, bankName: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-bankCode">Código (FEBRABAN)</Label>
                <Input
                  id="edit-bankCode"
                  value={editForm.bankCode}
                  onChange={(e) => setEditForm((f) => ({ ...f, bankCode: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-agencia">Agência</Label>
                <Input
                  id="edit-agencia"
                  value={editForm.agencia}
                  onChange={(e) => setEditForm((f) => ({ ...f, agencia: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-conta">Conta</Label>
                <Input
                  id="edit-conta"
                  required
                  value={editForm.conta}
                  onChange={(e) => setEditForm((f) => ({ ...f, conta: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-contaDigito">Dígito</Label>
                <Input
                  id="edit-contaDigito"
                  value={editForm.contaDigito}
                  onChange={(e) => setEditForm((f) => ({ ...f, contaDigito: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-apelido">Apelido</Label>
              <Input
                id="edit-apelido"
                value={editForm.apelido}
                onChange={(e) => setEditForm((f) => ({ ...f, apelido: e.target.value }))}
              />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={updateAccount.isPending}>
                {updateAccount.isPending ? 'Salvando...' : 'Salvar'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
