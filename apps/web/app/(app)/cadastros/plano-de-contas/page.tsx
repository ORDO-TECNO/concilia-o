'use client';

import * as React from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useAuth } from '@/lib/auth/auth-context';
import {
  useChartAccountTree,
  useCreateChartAccount,
  useDeleteChartAccount,
  useUpdateChartAccount,
  type ChartAccountNode,
} from '@/lib/hooks/use-chart-accounts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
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
import { CHART_ACCOUNT_NATURE_LABELS, ChartAccountNature } from '@conciliacao/shared';

interface FormState {
  code: string;
  name: string;
  nature: string;
  parentId: string;
}

const EMPTY_FORM: FormState = { code: '', name: '', nature: 'none', parentId: 'none' };

function ChartAccountRow({
  node,
  depth,
  onEdit,
  onDelete,
  onToggleActive,
}: {
  node: ChartAccountNode;
  depth: number;
  onEdit: (node: ChartAccountNode) => void;
  onDelete: (id: string, name: string) => void;
  onToggleActive: (node: ChartAccountNode) => void;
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
          {node.code && <span className="text-xs text-muted-foreground">{node.code}</span>}
          <span className="text-sm">{node.name}</span>
          {node.nature && (
            <Badge variant="secondary" className="text-[10px]">
              {CHART_ACCOUNT_NATURE_LABELS[node.nature]}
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
            <ChartAccountRow
              key={child.id}
              node={child}
              depth={depth + 1}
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

export default function PlanoDeContasPage() {
  const { currentCompanyId } = useAuth();
  const { data: tree, isLoading } = useChartAccountTree(currentCompanyId);
  const createChartAccount = useCreateChartAccount(currentCompanyId);
  const deleteChartAccount = useDeleteChartAccount(currentCompanyId);
  const updateChartAccount = useUpdateChartAccount(currentCompanyId);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [createForm, setCreateForm] = React.useState<FormState>(EMPTY_FORM);

  const [editing, setEditing] = React.useState<ChartAccountNode | null>(null);
  const [editForm, setEditForm] = React.useState<FormState>(EMPTY_FORM);

  if (!currentCompanyId) {
    return <p className="text-sm text-muted-foreground">Selecione uma empresa no topo da página.</p>;
  }

  function flattenForParentOptions(nodes: ChartAccountNode[] = [], depth = 0): { id: string; label: string }[] {
    return nodes.flatMap((n) => [
      { id: n.id, label: `${'— '.repeat(depth)}${n.code ? `${n.code} ` : ''}${n.name}` },
      ...flattenForParentOptions(n.children, depth + 1),
    ]);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await createChartAccount.mutateAsync({
      code: createForm.code || undefined,
      name: createForm.name,
      nature: createForm.nature === 'none' ? undefined : (createForm.nature as ChartAccountNature),
      parentId: createForm.parentId === 'none' ? undefined : createForm.parentId,
    });
    setCreateForm(EMPTY_FORM);
    setCreateOpen(false);
  }

  function openEdit(node: ChartAccountNode) {
    setEditing(node);
    setEditForm({
      code: node.code ?? '',
      name: node.name,
      nature: node.nature ?? 'none',
      parentId: node.parentId ?? 'none',
    });
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    await updateChartAccount.mutateAsync({
      id: editing.id,
      input: {
        code: editForm.code || null,
        name: editForm.name,
        nature: editForm.nature === 'none' ? null : (editForm.nature as ChartAccountNature),
        parentId: editForm.parentId === 'none' ? null : editForm.parentId,
      },
    });
    setEditing(null);
  }

  function handleDelete(id: string, name: string) {
    if (!confirm(`Excluir a conta "${name}"? Esta ação não pode ser desfeita.`)) return;
    deleteChartAccount.mutate(id);
  }

  const parentOptions = flattenForParentOptions(tree);
  // Ao editar, a própria conta e suas descendentes não podem virar pai dela mesma.
  function collectIds(node: ChartAccountNode): string[] {
    return [node.id, ...node.children.flatMap(collectIds)];
  }
  const editParentOptions = editing
    ? parentOptions.filter((opt) => !collectIds(editing).includes(opt.id))
    : parentOptions;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1">
            <h1 className="text-xl font-semibold">Plano de Contas</h1>
            <HelpDialog title="Como funciona Plano de Contas">
              <p>Árvore contábil própria da empresa, independente das Categorias e da DFC.</p>
              <ul>
                <li>Contas-pai só agrupam; só contas-folha têm natureza e podem ser vinculadas a uma categoria.</li>
                <li>
                  <b>Natureza</b>: Receita, Custo, Despesa, Imposto, Investimento ou Financiamento — define quais
                  categorias podem apontar pra essa conta.
                </li>
                <li>Nome e código são editáveis a qualquer momento pelo botão "Editar".</li>
                <li>
                  É essa árvore que os Relatórios de Entradas/Saídas usam no filtro "Plano de Contas", pra cortar
                  só uma conta específica (ex: só "Vendas de Produtos").
                </li>
                <li>Pra excluir uma conta com categorias vinculadas, desative em vez de excluir.</li>
              </ul>
            </HelpDialog>
          </div>
          <p className="text-sm text-muted-foreground">
            Árvore contábil usada pelos Relatórios — independente da DFC.
          </p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button>Nova conta</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nova conta do plano</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="code">Código (opcional)</Label>
                <Input
                  id="code"
                  placeholder="Ex: 3.1.01"
                  value={createForm.code}
                  onChange={(e) => setCreateForm((f) => ({ ...f, code: e.target.value }))}
                />
              </div>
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
                <Label>Conta pai</Label>
                <Select
                  value={createForm.parentId}
                  onValueChange={(v) => setCreateForm((f) => ({ ...f, parentId: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">(nenhuma — conta raiz)</SelectItem>
                    {parentOptions.map((opt) => (
                      <SelectItem key={opt.id} value={opt.id}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Natureza (para contas-folha)</Label>
                <Select value={createForm.nature} onValueChange={(v) => setCreateForm((f) => ({ ...f, nature: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">(nenhuma — conta agrupadora)</SelectItem>
                    {Object.entries(CHART_ACCOUNT_NATURE_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={createChartAccount.isPending}>
                  {createChartAccount.isPending ? 'Salvando...' : 'Salvar'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-lg border bg-card p-2">
        {isLoading && <p className="p-2 text-sm text-muted-foreground">Carregando...</p>}
        {tree?.map((node) => (
          <ChartAccountRow
            key={node.id}
            node={node}
            depth={0}
            onEdit={openEdit}
            onDelete={handleDelete}
            onToggleActive={(node) => updateChartAccount.mutate({ id: node.id, input: { isActive: !node.isActive } })}
          />
        ))}
      </div>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar conta do plano</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-code">Código</Label>
              <Input
                id="edit-code"
                placeholder="Ex: 3.1.01"
                value={editForm.code}
                onChange={(e) => setEditForm((f) => ({ ...f, code: e.target.value }))}
              />
            </div>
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
              <Label>Conta pai</Label>
              <Select value={editForm.parentId} onValueChange={(v) => setEditForm((f) => ({ ...f, parentId: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">(nenhuma — conta raiz)</SelectItem>
                  {editParentOptions.map((opt) => (
                    <SelectItem key={opt.id} value={opt.id}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Natureza (para contas-folha)</Label>
              <Select value={editForm.nature} onValueChange={(v) => setEditForm((f) => ({ ...f, nature: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">(nenhuma — conta agrupadora)</SelectItem>
                  {Object.entries(CHART_ACCOUNT_NATURE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={updateChartAccount.isPending}>
                {updateChartAccount.isPending ? 'Salvando...' : 'Salvar'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
