"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Edit, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { deleteCategoria, deleteHorario, listTurmasCatalogo, saveCategoria, saveHorario, type HorarioCadastro } from "@/actions/turmas_data";
import { NUCLEO_LABELS, type CategoriaRow, type Nucleo } from "@/utils/turmas";

const selectClass = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";
const emptyCategoria = { nome: "", ordem: 0 };
const emptyHorario = { categoria_id: "", nucleo: "matriz" as Nucleo, titulo: "", ordem: 0 };

export function TurmasManager({ open, onOpenChange, onChanged }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChanged: () => Promise<void>;
}) {
  const [categorias, setCategorias] = useState<CategoriaRow[]>([]);
  const [horarios, setHorarios] = useState<HorarioCadastro[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categoria, setCategoria] = useState(emptyCategoria);
  const [categoriaId, setCategoriaId] = useState<string>();
  const [horario, setHorario] = useState(emptyHorario);
  const [horarioId, setHorarioId] = useState<string>();
  const [nucleoFilter, setNucleoFilter] = useState("todos");
  const [categoriaFilter, setCategoriaFilter] = useState("todas");

  async function load() {
    setLoading(true);
    try {
      const res = await listTurmasCatalogo();
      if (res.result === "erro") { setError(res.details); return; }
      setCategorias(res.categorias);
      setHorarios(res.horarios);
      setError(null);
    } catch { setError("Não foi possível carregar as turmas. Tente novamente."); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    if (open) {
      setCategoria(emptyCategoria); setCategoriaId(undefined);
      setHorario(emptyHorario); setHorarioId(undefined);
      setNucleoFilter("todos"); setCategoriaFilter("todas");
      void load();
    }
  }, [open]);

  async function mutate(action: () => Promise<{ result: string; details?: string }>, success: string, reset?: () => void) {
    if (busy) return;
    setBusy(true);
    try {
      const res = await action();
      if (res.result !== "sucesso") { toast.error(res.details || "Não foi possível salvar."); return; }
      toast.success(success);
      reset?.();
      await Promise.all([load(), onChanged()]);
    } catch { toast.error("Não foi possível concluir a operação. Tente novamente."); }
    finally { setBusy(false); }
  }

  function submitCategoria(event: FormEvent) {
    event.preventDefault();
    void mutate(() => saveCategoria(categoria, categoriaId), categoriaId ? "Categoria atualizada." : "Categoria cadastrada.", () => {
      setCategoria(emptyCategoria); setCategoriaId(undefined);
    });
  }

  function submitHorario(event: FormEvent) {
    event.preventDefault();
    void mutate(() => saveHorario(horario, horarioId), horarioId ? "Horário atualizado." : "Horário cadastrado.", () => {
      setHorario(emptyHorario); setHorarioId(undefined);
    });
  }

  const disabled = loading || busy || !!error;
  const filtered = horarios.filter((h) => (nucleoFilter === "todos" || h.nucleo === nucleoFilter) &&
    (categoriaFilter === "todas" || h.categoria_id === categoriaFilter));

  return (
    <Dialog open={open} onOpenChange={(value) => { if (!busy) onOpenChange(value); }}>
      <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Gerenciar turmas</DialogTitle>
          <DialogDescription>Cadastre e organize as categorias e os horários disponíveis nos planos e informativos.</DialogDescription>
        </DialogHeader>
        {error && <div role="alert" className="rounded-lg border p-3 text-sm">{error} <Button type="button" variant="outline" onClick={load}>Tentar novamente</Button></div>}
        {loading && <div role="status" className="flex items-center gap-2 py-3 text-sm"><Loader2 className="size-4 animate-spin" />Carregando turmas…</div>}
        <Tabs defaultValue="categorias">
          <TabsList className="mb-4">
            <TabsTrigger value="categorias">Categorias ({categorias.length})</TabsTrigger>
            <TabsTrigger value="horarios">Horários ({horarios.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="categorias">
            <div className="grid gap-6 md:grid-cols-[280px_1fr]">
              <form onSubmit={submitCategoria} className="space-y-4 rounded-xl border p-4 self-start">
                <h3 className="font-semibold">{categoriaId ? "Editar categoria" : "Nova categoria"}</h3>
                <fieldset disabled={disabled} className="space-y-4">
                  <div className="space-y-2"><Label htmlFor="categoria-nome">Nome *</Label><Input id="categoria-nome" required maxLength={100} value={categoria.nome} onChange={(e) => setCategoria({ ...categoria, nome: e.target.value })} placeholder="Nome da categoria" /></div>
                  <div className="space-y-2"><Label htmlFor="categoria-ordem">Ordem de exibição</Label><Input id="categoria-ordem" type="number" min={0} max={9999} step={1} required value={categoria.ordem} onChange={(e) => setCategoria({ ...categoria, ordem: Number(e.target.value) })} /></div>
                  <div className="flex flex-wrap gap-2"><Button type="submit">{busy && <Loader2 className="mr-2 size-4 animate-spin" />}{categoriaId ? "Salvar categoria" : "Cadastrar categoria"}</Button>{categoriaId && <Button type="button" variant="outline" onClick={() => { setCategoria(emptyCategoria); setCategoriaId(undefined); }}>Cancelar</Button>}</div>
                </fieldset>
              </form>
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">Para excluir uma categoria, primeiro exclua ou mova seus horários.</p>
                {!loading && !error && categorias.length === 0 && <p className="py-8 text-center text-muted-foreground">Nenhuma categoria cadastrada.</p>}
                {categorias.map((c) => {
                  const count = horarios.filter((h) => h.categoria_id === c.id).length;
                  return <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
                    <div><p className="font-medium">{c.nome}</p><p className="text-sm text-muted-foreground">{count} horário(s) · Ordem {c.ordem}</p></div>
                    <div className="flex gap-1">
                      <Button type="button" variant="ghost" size="sm" disabled={disabled} aria-label={`Editar categoria ${c.nome}`} onClick={() => { setCategoriaId(c.id); setCategoria({ nome: c.nome, ordem: c.ordem }); }}><Edit className="size-4" /></Button>
                      <Button type="button" variant="ghost" size="sm" disabled={disabled || count > 0} title={count ? "Esta categoria possui horários vinculados" : "Excluir categoria"} aria-label={`Excluir categoria ${c.nome}`} onClick={() => {
                        if (confirm(`Excluir a categoria “${c.nome}”?`)) void mutate(() => deleteCategoria(c.id), "Categoria excluída.", () => { if (categoriaId === c.id) { setCategoria(emptyCategoria); setCategoriaId(undefined); } });
                      }}><Trash2 className="size-4 text-destructive" /></Button>
                    </div>
                  </div>;
                })}
              </div>
            </div>
          </TabsContent>
          <TabsContent value="horarios">
            <div className="grid gap-6 md:grid-cols-[280px_1fr]">
              <form onSubmit={submitHorario} className="space-y-4 rounded-xl border p-4 self-start">
                <h3 className="font-semibold">{horarioId ? "Editar horário" : "Novo horário"}</h3>
                <fieldset disabled={disabled || categorias.length === 0} className="space-y-4">
                  <div className="space-y-2"><Label htmlFor="horario-categoria">Categoria *</Label><select id="horario-categoria" className={selectClass} required value={horario.categoria_id} onChange={(e) => setHorario({ ...horario, categoria_id: e.target.value })}><option value="">Selecione a categoria</option>{categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></div>
                  <div className="space-y-2"><Label htmlFor="horario-nucleo">Núcleo *</Label><select id="horario-nucleo" className={selectClass} value={horario.nucleo} onChange={(e) => setHorario({ ...horario, nucleo: e.target.value as Nucleo })}>{Object.entries(NUCLEO_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
                  <div className="space-y-2"><Label htmlFor="horario-titulo">Dias e horário *</Label><Input id="horario-titulo" required maxLength={200} placeholder="Ex.: Seg e qua – 9h às 9h40" value={horario.titulo} onChange={(e) => setHorario({ ...horario, titulo: e.target.value })} /></div>
                  <div className="space-y-2"><Label htmlFor="horario-ordem">Ordem de exibição</Label><Input id="horario-ordem" type="number" min={0} max={9999} step={1} required value={horario.ordem} onChange={(e) => setHorario({ ...horario, ordem: Number(e.target.value) })} /></div>
                  <div className="flex flex-wrap gap-2"><Button type="submit">{busy && <Loader2 className="mr-2 size-4 animate-spin" />}{horarioId ? "Salvar horário" : "Cadastrar horário"}</Button>{horarioId && <Button type="button" variant="outline" onClick={() => { setHorario(emptyHorario); setHorarioId(undefined); }}>Cancelar</Button>}</div>
                </fieldset>
                {!loading && categorias.length === 0 && <p className="text-sm text-muted-foreground">Cadastre uma categoria primeiro.</p>}
              </form>
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1"><Label htmlFor="filtrar-nucleo">Filtrar por núcleo</Label><select id="filtrar-nucleo" className={selectClass} value={nucleoFilter} onChange={(e) => setNucleoFilter(e.target.value)}><option value="todos">Todos os núcleos</option>{Object.entries(NUCLEO_LABELS).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></div>
                  <div className="space-y-1"><Label htmlFor="filtrar-categoria">Filtrar por categoria</Label><select id="filtrar-categoria" className={selectClass} value={categoriaFilter} onChange={(e) => setCategoriaFilter(e.target.value)}><option value="todas">Todas as categorias</option>{categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></div>
                </div>
                <p className="text-sm text-muted-foreground">Horários usados em planos ou informativos só podem ser excluídos após remover esses vínculos.</p>
                {!loading && !error && filtered.length === 0 && <p className="py-8 text-center text-muted-foreground">Nenhum horário encontrado.</p>}
                {filtered.map((h) => <div key={h.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
                  <div className="min-w-0 flex-1"><p className="font-medium break-words">{h.titulo}</p><p className="text-sm text-muted-foreground">{categorias.find((c) => c.id === h.categoria_id)?.nome} · {NUCLEO_LABELS[h.nucleo]} · Ordem {h.ordem}</p></div>
                  <div className="flex gap-1">
                    <Button type="button" variant="ghost" size="sm" disabled={disabled} aria-label={`Editar horário ${h.titulo}`} onClick={() => { setHorarioId(h.id); setHorario({ categoria_id: h.categoria_id, nucleo: h.nucleo, titulo: h.titulo, ordem: h.ordem }); }}><Edit className="size-4" /></Button>
                    <Button type="button" variant="ghost" size="sm" disabled={disabled} aria-label={`Excluir horário ${h.titulo}`} onClick={() => {
                      if (confirm(`Excluir o horário “${h.titulo}”?`)) void mutate(() => deleteHorario(h.id), "Horário excluído.", () => { if (horarioId === h.id) { setHorario(emptyHorario); setHorarioId(undefined); } });
                    }}><Trash2 className="size-4 text-destructive" /></Button>
                  </div>
                </div>)}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
