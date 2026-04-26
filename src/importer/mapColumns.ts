function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

const PATTERNS: Record<string, string[]> = {
  codigo: ['codigo', 'codbarras', 'codigobarras', 'ean', 'gtin', 'cod', 'codigodebarras', 'barras', 'codprod'],
  nome: ['nome', 'produto', 'descricao', 'descricaoproduto', 'item', 'mercadoria'],
  unidade: ['unidade', 'un', 'und', 'unid', 'umedida', 'unidademedida'],
  saldo: ['saldo', 'estoque', 'qtd', 'quantidade', 'qtde', 'qtdestoque', 'qtdatual', 'qtdtotal'],
  preco: ['preco', 'precovenda', 'valor', 'precounitario', 'precounit', 'valorvenda'],
  agranel: ['agranel', 'granel', 'fracionado'],
  observacao: ['observacao', 'obs', 'comentario', 'nota'],
};

export type ColumnMapping = {
  codigo?: string;
  nome?: string;
  unidade?: string;
  saldo?: string;
  preco?: string;
  agranel?: string;
  observacao?: string;
};

export function autoMap(headers: string[]): ColumnMapping {
  const result: ColumnMapping = {};
  const used = new Set<string>();
  const normalizedHeaders = headers.map((h) => ({ raw: h, norm: normalize(h) }));
  for (const [field, patterns] of Object.entries(PATTERNS)) {
    for (const pattern of patterns) {
      const found = normalizedHeaders.find(
        (h) => !used.has(h.raw) && (h.norm === pattern || h.norm.includes(pattern)),
      );
      if (found) {
        result[field as keyof ColumnMapping] = found.raw;
        used.add(found.raw);
        break;
      }
    }
  }
  return result;
}
