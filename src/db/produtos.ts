import AsyncStorage from '@react-native-async-storage/async-storage';
import { Produto, produtoSchema } from '../domain/produto';

const STORAGE_KEY = '@estoque/produtos:v1';

function newId(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

async function readAll(): Promise<Produto[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const produtos: Produto[] = [];
    for (const item of parsed) {
      const result = produtoSchema.safeParse(item);
      if (result.success) produtos.push(result.data);
    }
    return produtos;
  } catch {
    return [];
  }
}

async function writeAll(produtos: Produto[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(produtos));
}

export async function list(): Promise<Produto[]> {
  const all = await readAll();
  return all.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

export async function search(query: string): Promise<Produto[]> {
  const q = query.trim().toLowerCase();
  if (!q) return list();
  const all = await list();
  return all.filter(
    (p) => p.nome.toLowerCase().includes(q) || (p.codigo ?? '').toLowerCase().includes(q),
  );
}

export async function getById(id: string): Promise<Produto | null> {
  const all = await readAll();
  return all.find((p) => p.id === id) ?? null;
}

export async function getByCodigo(codigo: string): Promise<Produto | null> {
  const c = codigo.trim();
  if (!c) return null;
  const all = await readAll();
  return all.find((p) => p.codigo === c) ?? null;
}

export async function create(input: Omit<Produto, 'id' | 'criadoEm' | 'atualizadoEm'>): Promise<Produto> {
  const all = await readAll();
  if (input.codigo) {
    const dup = all.find((p) => p.codigo === input.codigo);
    if (dup) {
      throw new Error(`Já existe um produto com o código ${input.codigo}: ${dup.nome}`);
    }
  }
  const now = nowIso();
  const produto: Produto = { ...input, id: newId(), criadoEm: now, atualizadoEm: now };
  all.push(produto);
  await writeAll(all);
  return produto;
}

export async function update(id: string, patch: Partial<Omit<Produto, 'id' | 'criadoEm'>>): Promise<Produto> {
  const all = await readAll();
  const idx = all.findIndex((p) => p.id === id);
  if (idx === -1) throw new Error('Produto não encontrado');
  if (patch.codigo) {
    const dup = all.find((p) => p.codigo === patch.codigo && p.id !== id);
    if (dup) {
      throw new Error(`Já existe um produto com o código ${patch.codigo}: ${dup.nome}`);
    }
  }
  const updated: Produto = { ...all[idx], ...patch, atualizadoEm: nowIso() };
  all[idx] = updated;
  await writeAll(all);
  return updated;
}

export async function remove(id: string): Promise<void> {
  const all = await readAll();
  const next = all.filter((p) => p.id !== id);
  await writeAll(next);
}

export type ImportRow = {
  codigo: string | null;
  nome: string;
  unidade: string;
  agranel: boolean;
  saldo: number;
  preco: number | null;
  observacao: string | null;
};

export type ImportResult = {
  inseridos: number;
  atualizados: number;
};

export async function upsertMany(rows: ImportRow[]): Promise<ImportResult> {
  const all = await readAll();
  const byCodigo = new Map<string, number>();
  all.forEach((p, idx) => {
    if (p.codigo) byCodigo.set(p.codigo, idx);
  });
  let inseridos = 0;
  let atualizados = 0;
  for (const row of rows) {
    if (row.codigo && byCodigo.has(row.codigo)) {
      const idx = byCodigo.get(row.codigo)!;
      all[idx] = {
        ...all[idx],
        nome: row.nome,
        unidade: row.unidade,
        agranel: row.agranel,
        saldo: row.saldo,
        preco: row.preco,
        observacao: row.observacao,
        atualizadoEm: nowIso(),
      };
      atualizados++;
    } else {
      const now = nowIso();
      const produto: Produto = {
        id: newId(),
        codigo: row.codigo,
        nome: row.nome,
        unidade: row.unidade,
        agranel: row.agranel,
        saldo: row.saldo,
        preco: row.preco,
        observacao: row.observacao,
        criadoEm: now,
        atualizadoEm: now,
      };
      all.push(produto);
      if (produto.codigo) byCodigo.set(produto.codigo, all.length - 1);
      inseridos++;
    }
  }
  await writeAll(all);
  return { inseridos, atualizados };
}

export async function clearAll(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}
