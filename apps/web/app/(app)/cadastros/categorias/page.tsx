'use client';

import * as React from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useAuth } from '@/lib/auth/auth-context';
import {
  useCategoryTree,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
  type CategoryNode,
} from '@/lib/hooks/use-categories';
import { useChartAccountsFlat, type ChartAccountNode } from '@/lib/hooks/use-chart-accounts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { HelpDialog } from '@/components/ui/help-dialog';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { allDFCLines, CategoryKind, dfcLinesForKind, type DFCLine } from '@conciliacao/shared';

const DFC_LINE_LABELS = new Map(allDFCLines().map((l) => [l.line, l.label]));

const KIND_LABELS: Record<string, string> = {
  RECEITA: 'Receita',
  DESPESA: 'Despesa',
  INVESTIMENTO: 'Investimento',
  FINANCIAMENTO: 'Financiamento',
};

interface FormState {
  name: string;
  kind: string;
  isGroup: boolean;
  dfcLine: string;
  chartAccountId: string;
  parentId: string;
}

function emptyForm(): FormState {
  return {
    name: '',
    kind: CategoryKind.DESPESA,
    isGroup: false,
    dfcLine: 'none',
    chartAccountId: 'none',
    parentId: 'none',
  };
}

function CategoryRow({
  node,
  depth,
  chartAccountLabels,
  onEdit,
  onDelete,
  onToggleActive,
}: {
  node: CategoryNode;
  depth: number;
  chartAccountLabels: Map<string, string>;
  onEdit: (node: CategoryNode) => void;
  onDelete: (id: string, name: string) => void;
  onToggleActive: (node: CategoryNode) => void;
}) {
  const [expanded, setExpanded] = React.useState(true);
  const hasChildren = node.children.length > 0;

  return (
    <div>
      <div
        className="flex items-center justify-between rounded-md px-2 py-1.5 hover:bg-accent/50"
        style={{ paddingLeft: depth * 20 + 8 }}
      >
        <div className="flex items-center gap-2">
          {hasChildren ? (
            <button onClick={() => setExpanded((v) => !v)} className="text-muted-foreground">
              {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
          ) : (
            <span className="w-4" />
          )}
          <span className="text-sm">{node.name}</span>
          <Badge variant="outline">{KIND_LABELS[node.kind]}</Badge>
          {node.isGroup && (
            <Badge variant="secondary" className="text-[10px]">
              Agrupadora
            </Badge>
          )}
          {node.chartAccountId && (
            <Badge variant="secondary" className="text-[10px]">
              {chartAccountLabels.get(node.chartAccountId) ?? 'Plano de Contas'}
            </Badge>
          )}
          {node.dfcLine && (
            <Badge
              variant="outline"
              className="text-[10px] text-muted-foreground"
              title="Linha da DFC (legado — a DFC não é mais atualizada)"
            >
              DFC: {DFC_LINE_LABELS.get(node.dfcLine) ?? node.dfcLine}
            </Badge>
          )}
          {!node.isActive && (
            <Badge variant="outline" className="text-[10px]">
              Inativa
            </Badge>
          )}
        </div>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => onEdit(node)}>
            Editar
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onToggleActive(node)}>
            {node.isActive ? 'Desativar' : 'Reativar'}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onDelete(node.id, node.name)}>
            Excluir
          </Button>
        </div>
      </div>
      {hasChildren && expanded && (
        <div>
          {node.children.map((child) => (
            <CategoryRow
              key={child.id}
              node={child}
              depth={depth + 1}
              chartAccountLabels={chartAccountLabels}
              onEdit={onEdit}
              onDelete={onDelete}
              onToggleActive={onToggleActive}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function CategoriasPage() {
  const { currentCompanyId } = useAuth();
  const { data: tree, isLoading } = useCategoryTree(currentCompanyId);
  const createCategory = useCreateCategory(currentCompanyId);
  const deleteCategory = useDeleteCategory(currentCompanyId);
  const updateCategory = useUpdateCategory(currentCompanyId);
  const { data: chartAccounts } = useChartAccountsFlat(currentCompanyId);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [createForm, setCreateForm] = React.useState<FormState>(emptyForm());

  const [editing, setEditing] = React.useState<CategoryNode | null>(null);
  const [editForm, setEditForm] = React.useState<FormState>(emptyForm());

  if (!currentCompanyId) {
    return <p className="text-sm text-muted-foreground">Selecione uma empresa no topo da página.</p>;
  }

  function flattenForParentOptions(nodes: CategoryNode[] = [], depth = 0): { id: string; label: string }[] {
    return nodes.flatMap((n) => [
      { id: n.id, label: `${'— '.repeat(depth)}${n.name}` },
      ...flattenForParentOptions(n.children, depth + 1),
    ]);
  }

  function collectIds(node: CategoryNode): string[] {
    return [node.id, ...node.children.flatMap(collectIds)];
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await createCategory.mutateAsync({
      name: createForm.name,
      kind: createForm.kind as CategoryKind,
      isGroup: createForm.isGroup,
      dfcLine: createForm.isGroup || createForm.dfcLine === 'none' ? undefined : (createForm.dfcLine as DFCLine),
      chartAccountId:
        createForm.isGroup || createForm.chartAccountId === 'none' ? undefined : createForm.chartAccountId,
      parentId: createForm.parentId === 'none' ? undefined : createForm.parentId,
    });
    setCreateForm(emptyForm());
    setCreateOpen(false);
  }

  function openEdit(node: CategoryNode) {
    setEditing(node);
    setEditForm({
      name: node.name,
      kind: node.kind,
      isGroup: node.isGroup,
      dfcLine: node.dfcLine ?? 'none',
      chartAccountId: node.chartAccountId ?? 'none',
      parentId: node.parentId ?? 'none',
    });
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    await updateCategory.mutateAsync({
      id: editing.id,
      input: {
        name: editForm.name,
        kind: editForm.kind as CategoryKind,
        isGroup: editForm.isGroup,
        dfcLine: editForm.isGroup || editForm.dfcLine === 'none' ? null : (editForm.dfcLine as DFCLine),
        chartAccountId: editForm.isGroup || editForm.chartAccountId === 'none' ? null : editForm.chartAccountId,
        parentId: editForm.parentId === 'none' ? null : editForm.parentId,
      },
    });
    setEditing(null);
  }

  function handleDelete(id: string, name: string) {
    if (!confirm(`Excluir a categoria "${name}"? Esta ação não pode ser desfeita.`)) return;
    deleteCategory.mutate(id);
  }

  const parentOptions = flattenForParentOptions(tree);
  const editParentOptions = editing ? parentOptions.filter((opt) => !collectIds(editing).includes(opt.id)) : parentOptions;
  const allowedLinesCreate = dfcLinesForKind(createForm.kind as CategoryKind);
  const allowedLinesEdit = dfcLinesForKind(editForm.kind as CategoryKind);
  const chartAccountOptions = (chartAccounts ?? []).filter((a) => a.nature);
  const chartAccountLabels = new Map(
    (chartAccounts ?? []).map((a) => [a.id, a.code ? `${a.code} ${a.name}` : a.name]),
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1">
            <h1 className="text-xl font-semibold">Categorias</h1>
            <HelpDialog title="Como funciona Categorias">
              <p>Classificação livre em árvore, usada pra organizar os lançamentos.</p>
              <ul>
                <li>
                  <b>Agrupadora</b>: só organiza outras categorias dentro dela (ex: "Despesas ADM"). Marque o
                  checkbox "Esta é uma categoria agrupadora" já na criação — não precisa esperar criar a primeira
                  subcategoria pra isso valer.
                </li>
                <li>
                  <b>Folha</b>: categoria sem filhas, que recebe lançamento (manual, em lote ou por regra). Uma
                  categoria que ganha a primeira subcategoria vira agrupadora automaticamente.
                </li>
                <li>
                  <b>Conta do Plano de Contas</b>: vínculo opcional de uma folha com uma conta — é esse vínculo que
                  alimenta a tela de Relatórios.
                </li>
                <li>
                  <b>Linha da DFC</b>: campo legado opcional (fica em "Avançado" no formulário) — a DFC está
                  congelada, não precisa preencher.
                </li>
                <li>Pra excluir uma categoria com lançamentos ou regras usando ela, desative em vez de excluir.</li>
              </ul>
            </HelpDialog>
          </div>
          <p className="text-sm text-muted-foreground">
            Classificação livre em árvore — crie uma categoria-pai (ex: "Despesas ADM") e organize dentro dela o que
            fizer sentido. O vínculo com o Plano de Contas é o que alimenta os Relatórios.
          </p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button>Nova categoria</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nova categoria</DialogTitle>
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
                <Label>Tipo</Label>
                <Select
                  value={createForm.kind}
                  onValueChange={(next) =>
                    setCreateForm((f) => ({
                      ...f,
                      kind: next,
                      dfcLine: dfcLinesForKind(next as CategoryKind).some((l) => l.line === f.dfcLine)
                        ? f.dfcLine
                        : 'none',
                    }))
                  }
                >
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
              <div className="space-y-1.5">
                <Label>Categoria pai</Label>
                <Select value={createForm.parentId} onValueChange={(v) => setCreateForm((f) => ({ ...f, parentId: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">(nenhuma — categoria raiz)</SelectItem>
                    {parentOptions.map((opt) => (
                      <SelectItem key={opt.id} value={opt.id}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <label className="flex items-start gap-2 rounded-md border border-base-300 p-2.5">
                <Checkbox
                  checked={createForm.isGroup}
                  onCheckedChange={(v) => setCreateForm((f) => ({ ...f, isGroup: !!v }))}
                  className="mt-0.5"
                />
                <span className="text-sm">
                  Esta é uma categoria agrupadora
                  <span className="block text-xs text-muted-foreground">
                    Só organiza outras categorias dentro dela — não recebe lançamentos. Marque isto pra já criar
                    "{createForm.name || 'Despesas ADM'}" como pai, antes de ter nenhuma subcategoria.
                  </span>
                </span>
              </label>
              {!createForm.isGroup && (
                <>
                  <div className="space-y-1.5">
                    <Label>Conta do Plano de Contas (opcional)</Label>
                    <Select
                      value={createForm.chartAccountId}
                      onValueChange={(v) => setCreateForm((f) => ({ ...f, chartAccountId: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">(nenhuma)</SelectItem>
                        {chartAccountOptions.map((a) => (
                          <SelectItem key={a.id} value={a.id}>
                            {a.code ? `${a.code} ${a.name}` : a.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <details className="space-y-1.5 text-sm">
                    <summary className="cursor-pointer text-xs text-muted-foreground">
                      Avançado: linha da DFC (legado, opcional — a DFC não é mais atualizada)
                    </summary>
                    <div className="mt-2 space-y-1.5">
                      <Select value={createForm.dfcLine} onValueChange={(v) => setCreateForm((f) => ({ ...f, dfcLine: v }))}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">(nenhuma)</SelectItem>
                          {allowedLinesCreate.map((l) => (
                            <SelectItem key={l.line} value={l.line}>
                              {l.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </details>
                </>
              )}
              <DialogFooter>
                <Button type="submit" disabled={createCategory.isPending}>
                  {createCategory.isPending ? 'Salvando...' : 'Salvar'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-lg border bg-card p-2">
        {isLoading && <p className="p-2 text-sm text-muted-foreground">Carregando...</p>}
        {tree?.map((node) => (
          <CategoryRow
            key={node.id}
            node={node}
            depth={0}
            chartAccountLabels={chartAccountLabels}
            onEdit={openEdit}
            onDelete={handleDelete}
            onToggleActive={(node) => updateCategory.mutate({ id: node.id, input: { isActive: !node.isActive } })}
          />
        ))}
      </div>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar categoria</DialogTitle>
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
              <Label>Tipo</Label>
              <Select
                value={editForm.kind}
                onValueChange={(next) =>
                  setEditForm((f) => ({
                    ...f,
                    kind: next,
                    dfcLine: dfcLinesForKind(next as CategoryKind).some((l) => l.line === f.dfcLine) ? f.dfcLine : 'none',
                  }))
                }
              >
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
            <div className="space-y-1.5">
              <Label>Categoria pai</Label>
              <Select value={editForm.parentId} onValueChange={(v) => setEditForm((f) => ({ ...f, parentId: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">(nenhuma — categoria raiz)</SelectItem>
                  {editParentOptions.map((opt) => (
                    <SelectItem key={opt.id} value={opt.id}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <label className="flex items-start gap-2 rounded-md border border-base-300 p-2.5">
              <Checkbox
                checked={editForm.isGroup}
                onCheckedChange={(v) => setEditForm((f) => ({ ...f, isGroup: !!v }))}
                disabled={!!editing && editing.children.length > 0}
                className="mt-0.5"
              />
              <span className="text-sm">
                Esta é uma categoria agrupadora
                <span className="block text-xs text-muted-foreground">
                  Só organiza outras categorias dentro dela — não recebe lançamentos.
                  {editing && editing.children.length > 0 && ' Já tem subcategorias, então isso já está travado.'}
                </span>
              </span>
            </label>
            {!editForm.isGroup && (
              <>
                <div className="space-y-1.5">
                  <Label>Conta do Plano de Contas (opcional)</Label>
                  <Select
                    value={editForm.chartAccountId}
                    onValueChange={(v) => setEditForm((f) => ({ ...f, chartAccountId: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">(nenhuma)</SelectItem>
                      {chartAccountOptions.map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {a.code ? `${a.code} ${a.name}` : a.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <details className="space-y-1.5 text-sm">
                  <summary className="cursor-pointer text-xs text-muted-foreground">
                    Avançado: linha da DFC (legado, opcional — a DFC não é mais atualizada)
                  </summary>
                  <div className="mt-2 space-y-1.5">
                    <Select value={editForm.dfcLine} onValueChange={(v) => setEditForm((f) => ({ ...f, dfcLine: v }))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">(nenhuma)</SelectItem>
                        {allowedLinesEdit.map((l) => (
                          <SelectItem key={l.line} value={l.line}>
                            {l.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </details>
              </>
            )}
            <DialogFooter>
              <Button type="submit" disabled={updateCategory.isPending}>
                {updateCategory.isPending ? 'Salvando...' : 'Salvar'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
