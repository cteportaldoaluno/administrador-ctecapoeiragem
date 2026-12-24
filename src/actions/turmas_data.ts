"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClientServer, supabaseAdm } from "@/lib/supabase/server";
import { assertAdmin } from "@/lib/authGuard";
import { groupTurmas, type CategoriaRow, type HorarioRow, type TurmasByNucleo } from "@/utils/turmas";
import { categoriaSchema, horarioSchema, type CategoriaInput, type HorarioInput } from "@/utils/turmasSchema";

export interface HorarioCadastro extends HorarioRow { id: string }
type Failure = { result: "erro"; details: string };
type CatalogoResult = { result: "sucesso"; categorias: CategoriaRow[]; horarios: HorarioCadastro[] } | Failure;
type MutationResult = { result: "sucesso" } | Failure;

async function requireAdmin() {
  return assertAdmin(await createClientServer());
}

function failure(error: unknown): Failure {
  const code = (error as { code?: string })?.code;
  if (code === "23505") return { result: "erro", details: "Já existe um cadastro com esse nome. Escolha outro nome." };
  if (code === "23503") return { result: "erro", details: "Esta categoria possui horários vinculados. Exclua ou mova os horários antes de excluir a categoria." };
  if (code === "P0001") return { result: "erro", details: "Este horário está vinculado a planos ou informativos. Remova esses vínculos antes de excluí-lo." };
  console.error("Erro no catálogo de turmas:", error);
  return { result: "erro", details: "Não foi possível concluir a operação. Tente novamente." };
}

function refreshCatalogo() {
  revalidatePath("/dashboard/plans");
  revalidatePath("/dashboard/newsletter");
}

export async function listTurmasCatalogo(): Promise<CatalogoResult> {
  try {
    const supabase = await createClientServer();
    const guard = await assertAdmin(supabase);
    if (!guard.ok) return { result: "erro", details: guard.details };
    const [categorias, horarios] = await Promise.all([
      supabase.from("turmas_categoria").select("id, nome, ordem").order("ordem").order("nome"),
      supabase.from("turmas_horarios").select("id, categoria_id, nucleo, titulo, valor, ordem").order("ordem").order("valor"),
    ]);
    if (categorias.error) throw categorias.error;
    if (horarios.error) throw horarios.error;
    return { result: "sucesso", categorias: categorias.data as CategoriaRow[], horarios: horarios.data as HorarioCadastro[] };
  } catch (error) { return failure(error); }
}

export async function listTurmas(): Promise<{ result: "sucesso"; turmas: TurmasByNucleo } | Failure> {
  const res = await listTurmasCatalogo();
  if (res.result === "erro") return res;
  return { result: "sucesso", turmas: groupTurmas(res.categorias, res.horarios) };
}

// The service client is used only AFTER verifying the caller's admin profile.
// Client roles retain read-only database access to the catalogue.
export async function saveCategoria(input: CategoriaInput, id?: string): Promise<MutationResult> {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return { result: "erro", details: guard.details };
    const parsed = categoriaSchema.safeParse(input);
    if (!parsed.success || (id !== undefined && !z.string().uuid().safeParse(id).success))
      return { result: "erro", details: "Confira o nome e a ordem da categoria." };
    const res = id
      ? await supabaseAdm.from("turmas_categoria").update(parsed.data).eq("id", id).select("id").single()
      : await supabaseAdm.from("turmas_categoria").insert(parsed.data).select("id").single();
    if (res.error) throw res.error;
    refreshCatalogo();
    return { result: "sucesso" };
  } catch (error) { return failure(error); }
}

export async function saveHorario(input: HorarioInput, id?: string): Promise<MutationResult> {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return { result: "erro", details: guard.details };
    const parsed = horarioSchema.safeParse(input);
    if (!parsed.success || (id !== undefined && !z.string().uuid().safeParse(id).success))
      return { result: "erro", details: "Confira a categoria, o núcleo, o horário e a ordem." };
    // Existing identifiers never change when display names or times are edited.
    let valor: string | undefined;
    if (!id) {
      const categoria = await supabaseAdm.from("turmas_categoria").select("nome").eq("id", parsed.data.categoria_id).single();
      if (categoria.error) throw categoria.error;
      valor = `${parsed.data.nucleo === "minimundo" ? "MiniMundo " : ""}${categoria.data.nome} ${parsed.data.titulo}`;
    }
    const res = id
      ? await supabaseAdm.from("turmas_horarios").update(parsed.data).eq("id", id).select("id").single()
      : await supabaseAdm.from("turmas_horarios").insert({ ...parsed.data, valor }).select("id").single();
    if (res.error) throw res.error;
    refreshCatalogo();
    return { result: "sucesso" };
  } catch (error) { return failure(error); }
}

export async function deleteCategoria(id: string): Promise<MutationResult> {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return { result: "erro", details: guard.details };
    if (!z.string().uuid().safeParse(id).success) return { result: "erro", details: "Categoria inválida." };
    const res = await supabaseAdm.from("turmas_categoria").delete().eq("id", id).select("id").single();
    if (res.error) throw res.error;
    refreshCatalogo();
    return { result: "sucesso" };
  } catch (error) { return failure(error); }
}

export async function deleteHorario(id: string): Promise<MutationResult> {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return { result: "erro", details: guard.details };
    if (!z.string().uuid().safeParse(id).success) return { result: "erro", details: "Horário inválido." };
    const res = await supabaseAdm.from("turmas_horarios").delete().eq("id", id).select("id").single();
    if (res.error) throw res.error;
    refreshCatalogo();
    return { result: "sucesso" };
  } catch (error) { return failure(error); }
}
