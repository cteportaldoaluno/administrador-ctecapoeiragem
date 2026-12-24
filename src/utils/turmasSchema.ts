import { z } from "zod";

const ordem = z.number().int().min(0).max(9999);
export const categoriaSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome da categoria.").max(100),
  ordem,
});
export const horarioSchema = z.object({
  categoria_id: z.string().uuid("Selecione uma categoria válida."),
  nucleo: z.enum(["matriz", "minimundo"]),
  titulo: z.string().trim().min(1, "Informe os dias e o horário.").max(200),
  ordem,
});
export type CategoriaInput = z.infer<typeof categoriaSchema>;
export type HorarioInput = z.infer<typeof horarioSchema>;
