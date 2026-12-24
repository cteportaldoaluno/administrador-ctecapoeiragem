export interface TurmaOption {
  label: string;
  value: string;
}

export interface TurmaGroup {
  categoria: string;
  horarios: TurmaOption[];
}

export type Nucleo = "matriz" | "minimundo";

export const NUCLEO_LABELS: Record<Nucleo, string> = {
  matriz: "Matriz",
  minimundo: "MiniMundo",
};

export type TurmasByNucleo = Record<Nucleo, TurmaGroup[]>;

export interface CategoriaRow {
  id: string;
  nome: string;
  ordem: number;
}

export interface HorarioRow {
  categoria_id: string;
  nucleo: Nucleo;
  titulo: string;
  valor: string;
  ordem: number;
}

export function groupTurmas(categorias: CategoriaRow[], horarios: HorarioRow[]): TurmasByNucleo {
  const result: TurmasByNucleo = { matriz: [], minimundo: [] };
  for (const nucleo of Object.keys(result) as Nucleo[]) {
    for (const categoria of [...categorias].sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome))) {
      const options = horarios
        .filter((h) => h.categoria_id === categoria.id && h.nucleo === nucleo)
        .sort((a, b) => a.ordem - b.ordem || a.valor.localeCompare(b.valor))
        .map((h) => ({ label: h.titulo, value: h.valor }));
      if (options.length) result[nucleo].push({ categoria: categoria.nome, horarios: options });
    }
  }
  return result;
}

export function turmaDisplayLabel(catalogo: TurmasByNucleo, valor: string): string {
  for (const groups of Object.values(catalogo)) {
    for (const group of groups) {
      const horario = group.horarios.find((h) => h.value === valor);
      if (horario) return `${group.categoria} ${horario.label}`;
    }
  }
  return valor;
}
