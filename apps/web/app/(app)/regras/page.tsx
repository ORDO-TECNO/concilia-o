'use client';

import * as React from 'react';
import { useAuth } from '@/lib/auth/auth-context';
import { useCategoryTree } from '@/lib/hooks/use-categories';
import { toCategoryOptions, type CategoryOption } from '@/lib/categories';
import { useParties, type Party } from '@/lib/hooks/use-parties';
import {
  useApplyRules,
  useCreateRule,
  useDeleteRule,
  useRules,
  useUpdateRule,
  type ClassificationRule,
  type RuleInput,
} from '@/lib/hooks/use-rules';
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
import { RuleField, RuleMatchType } from '@conciliacao/shared';

const FIELD_LABELS: Record<string, string> = {
  DESCRICAO: 'Descrição',
  HISTORICO: 'Histórico',
  DOCUMENTO: 'Documento',
};

const MATCH_LABELS: Record<string, string> = {
  CONTAINS: 'Contém',
  EQUALS: 'Igual a',
  REGEX: 'Expressão regular',
};

const NONE = '__none__';

function emptyForm(): RuleInput {
  return { name: '', field: RuleField.DESCRICAO, matchType: RuleMatchType.CONTAINS, pattern: '', priority: 0 };
}

function RuleFormFields({
  form,
  onChange,
  categoryOptions,
  parties,
}: {
  form: RuleInput;
  onChange: (next: RuleInput) => void;
  categoryOptions: CategoryOption[];
  parties: Party[] | undefined;
}) {
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="name">Nome da regra</Label>
        <Input id="name" required value={form.name} onChange={(e) => onChange({ ...form, name: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>Campo</Label>
          <Select value={form.field} onValueChange={(v) => onChange({ ...form, field: v as RuleField })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(FIELD_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Tipo de correspondência</Label>
          <Select value={form.matchType} onValueChange={(v) => onChange({ ...form, matchType: v as RuleMatchType })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(MATCH_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pattern">Padrão {form.matchType === 'REGEX' ? '(expressão regular)' : '(texto)'}</Label>
        <Input
          id="pattern"
          required
          placeholder="Ex: PAG PIX JOAO"
          value={form.pattern}
          onChange={(e) => onChange({ ...form, pattern: e.target.value })}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>Categoria a aplicar</Label>
          <Select
            value={form.categoryId ?? NONE}
            onValueChange={(v) => onChange({ ...form, categoryId: v === NONE ? undefined : v })}
          >
            <SelectTrigger>
              <SelectValue placeholder="(nenhuma)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>(nenhuma)</SelectItem>
              {categoryOptions.map((opt) => (
                <SelectItem key={opt.id} value={opt.id} disabled={!opt.selectable}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Fornecedor/Cliente a aplicar</Label>
          <Select
            value={form.partyId ?? NONE}
            onValueChange={(v) => onChange({ ...form, partyId: v === NONE ? undefined : v })}
          >
            <SelectTrigger>
              <SelectValue placeholder="(nenhum)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>(nenhum)</SelectItem>
              {parties?.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="priority">Prioridade (regras com prioridade maior são avaliadas primeiro)</Label>
        <Input
          id="priority"
          type="number"
          value={form.priority ?? 0}
          onChange={(e) => onChange({ ...form, priority: Number(e.target.value) })}
        />
      </div>
    </>
  );
}

export default function RegrasPage() {
  const { currentCompanyId } = useAuth();
  const { data: rules, isLoading } = useRules(currentCompanyId);
  const { data: categoryTree } = useCategoryTree(currentCompanyId);
  const categoryOptions = React.useMemo(() => toCategoryOptions(categoryTree), [categoryTree]);
  const { data: parties } = useParties(currentCompanyId);
  const createRule = useCreateRule(currentCompanyId);
  const deleteRule = useDeleteRule(currentCompanyId);
  const updateRule = useUpdateRule(currentCompanyId);
  const applyRules = useApplyRules(currentCompanyId);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [createForm, setCreateForm] = React.useState<RuleInput>(emptyForm());

  const [editing, setEditing] = React.useState<ClassificationRule | null>(null);
  const [editForm, setEditForm] = React.useState<RuleInput>(emptyForm());

  const [lastApplied, setLastApplied] = React.useState<number | null>(null);

  if (!currentCompanyId) {
    return <p className="text-sm text-muted-foreground">Selecione uma empresa no topo da página.</p>;
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await createRule.mutateAsync(createForm);
    setCreateForm(emptyForm());
    setCreateOpen(false);
  }

  function openEdit(rule: ClassificationRule) {
    setEditing(rule);
    setEditForm({
      name: rule.name,
      field: rule.field,
      matchType: rule.matchType,
      pattern: rule.pattern,
      categoryId: rule.categoryId ?? undefined,
      partyId: rule.partyId ?? undefined,
      priority: rule.priority,
    });
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    await updateRule.mutateAsync({ id: editing.id, input: editForm });
    setEditing(null);
  }

  function handleDelete(id: string, name: string) {
    if (!confirm(`Excluir a regra "${name}"? Esta ação não pode ser desfeita.`)) return;
    deleteRule.mutate(id);
  }

  async function handleApply() {
    const result = await applyRules.mutateAsync();
    setLastApplied(result.appliedCount);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <h1 className="text-xl font-semibold">Regras de classificação</h1>
          <HelpDialog title="Como funciona Regras de classificação">
            <ul>
              <li>Regras ativas são avaliadas por prioridade (maior primeiro), campo a campo.</li>
              <li>A categoria vem da primeira regra ativa que bate e define uma categoria.</li>
              <li>
                O fornecedor/cliente vem da primeira regra que bate e define um — mas só se o lançamento ainda não
                tiver um definido manualmente. A regra nunca sobrescreve uma escolha manual.
              </li>
              <li>Rodam automaticamente logo após cada importação, só nos lançamentos novos.</li>
              <li>
                "Reaplicar em pendentes" roda as regras de novo em tudo que ainda está pendente e sem categoria.
              </li>
              <li>
                Tipos de correspondência: "Contém" e "Igual a" ignoram acento, caixa e espaços repetidos; "Regex"
                usa o texto original.
              </li>
            </ul>
          </HelpDialog>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleApply} disabled={applyRules.isPending}>
            {applyRules.isPending ? 'Aplicando...' : 'Reaplicar em pendentes'}
          </Button>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button data-tour="regras-nova">Nova regra</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nova regra de classificação</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <RuleFormFields form={createForm} onChange={setCreateForm} categoryOptions={categoryOptions} parties={parties} />
                <DialogFooter>
                  <Button type="submit" disabled={createRule.isPending}>
                    {createRule.isPending ? 'Salvando...' : 'Salvar'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {lastApplied !== null && (
        <p className="text-sm text-muted-foreground">
          Última reaplicação classificou {lastApplied} lançamento(s) pendente(s).
        </p>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>Campo</TableHead>
            <TableHead>Correspondência</TableHead>
            <TableHead>Categoria / Fornecedor</TableHead>
            <TableHead>Prioridade</TableHead>
            <TableHead>Status</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && (
            <TableRow>
              <TableCell colSpan={7} className="text-muted-foreground">
                Carregando...
              </TableCell>
            </TableRow>
          )}
          {rules?.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="font-medium">{r.name}</TableCell>
              <TableCell>{FIELD_LABELS[r.field]}</TableCell>
              <TableCell>
                {MATCH_LABELS[r.matchType]}: <code className="text-xs">{r.pattern}</code>
              </TableCell>
              <TableCell>
                {r.category?.name ?? '-'}
                {r.party && <p className="text-xs text-muted-foreground">{r.party.name}</p>}
              </TableCell>
              <TableCell>{r.priority}</TableCell>
              <TableCell>
                <Badge variant={r.isActive ? 'success' : 'secondary'}>{r.isActive ? 'Ativa' : 'Inativa'}</Badge>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <Button variant="ghost" size="sm" onClick={() => openEdit(r)}>
                  Editar
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={updateRule.isPending}
                  onClick={() => updateRule.mutate({ id: r.id, input: { isActive: !r.isActive } })}
                >
                  {r.isActive ? 'Desativar' : 'Ativar'}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(r.id, r.name)}>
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
            <DialogTitle>Editar regra de classificação</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <RuleFormFields form={editForm} onChange={setEditForm} categoryOptions={categoryOptions} parties={parties} />
            <DialogFooter>
              <Button type="submit" disabled={updateRule.isPending}>
                {updateRule.isPending ? 'Salvando...' : 'Salvar'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
