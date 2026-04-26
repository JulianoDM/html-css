import { z } from 'zod';

export const produtoSchema = z.object({
  id: z.string(),
  codigo: z.string().trim().nullable(),
  nome: z.string().trim().min(1, 'Nome é obrigatório'),
  unidade: z.string().trim().min(1, 'Unidade é obrigatória'),
  agranel: z.boolean(),
  saldo: z.number().finite(),
  preco: z.number().finite().nullable(),
  observacao: z.string().nullable(),
  criadoEm: z.string(),
  atualizadoEm: z.string(),
});

export type Produto = z.infer<typeof produtoSchema>;

export const produtoFormSchema = produtoSchema
  .omit({ id: true, criadoEm: true, atualizadoEm: true })
  .extend({
    codigo: z.string().trim().nullable().optional().transform((v) => (v ? v : null)),
    preco: z.number().finite().nullable().optional().transform((v) => (v ?? null)),
    observacao: z.string().nullable().optional().transform((v) => (v ? v : null)),
  });

export type ProdutoForm = z.infer<typeof produtoFormSchema>;

export const UNIDADES = ['un', 'kg', 'g', 'l', 'ml', 'sc', 'cx', 'pct', 'm'] as const;
