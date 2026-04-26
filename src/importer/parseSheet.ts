import * as XLSX from 'xlsx';
import { ColumnMapping } from './mapColumns';
import { ImportRow } from '../db/produtos';

export type SheetData = {
  headers: string[];
  rows: Record<string, unknown>[];
};

export function parseSheetFromArrayBuffer(buffer: ArrayBuffer): SheetData {
  const wb = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = wb.SheetNames[0];
  if (!firstSheetName) return { headers: [], rows: [] };
  const ws = wb.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: null, raw: true });
  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
  return { headers, rows };
}

export function parseSheetFromBase64(base64: string): SheetData {
  const wb = XLSX.read(base64, { type: 'base64' });
  const firstSheetName = wb.SheetNames[0];
  if (!firstSheetName) return { headers: [], rows: [] };
  const ws = wb.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: null, raw: true });
  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
  return { headers, rows };
}

export type RowError = {
  linha: number;
  motivo: string;
};

export type MappedRows = {
  validas: ImportRow[];
  erros: RowError[];
};

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string') {
    const cleaned = value.replace(/\./g, '').replace(',', '.').trim();
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function toBool(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const v = value.trim().toLowerCase();
    return v === 'sim' || v === 's' || v === 'true' || v === '1' || v === 'x';
  }
  return false;
}

function toStr(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  return s.length > 0 ? s : null;
}

export function mapRows(rows: Record<string, unknown>[], mapping: ColumnMapping): MappedRows {
  const validas: ImportRow[] = [];
  const erros: RowError[] = [];

  rows.forEach((row, i) => {
    const linha = i + 2;
    const nome = mapping.nome ? toStr(row[mapping.nome]) : null;
    if (!nome) {
      erros.push({ linha, motivo: 'Nome ausente' });
      return;
    }
    const unidade = (mapping.unidade ? toStr(row[mapping.unidade]) : null) ?? 'un';
    const saldoRaw = mapping.saldo ? row[mapping.saldo] : 0;
    const saldoNum = toNumber(saldoRaw);
    if (saldoRaw !== null && saldoRaw !== undefined && saldoRaw !== '' && saldoNum === null) {
      erros.push({ linha, motivo: `Saldo inválido: "${String(saldoRaw)}"` });
      return;
    }
    const precoRaw = mapping.preco ? row[mapping.preco] : null;
    const precoNum = precoRaw === null || precoRaw === '' ? null : toNumber(precoRaw);
    const codigo = mapping.codigo ? toStr(row[mapping.codigo]) : null;
    const agranel = mapping.agranel ? toBool(row[mapping.agranel]) : unidade === 'kg' || unidade === 'g' || unidade === 'l' || unidade === 'ml';
    const observacao = mapping.observacao ? toStr(row[mapping.observacao]) : null;

    validas.push({
      codigo,
      nome,
      unidade,
      agranel,
      saldo: saldoNum ?? 0,
      preco: precoNum,
      observacao,
    });
  });

  return { validas, erros };
}
