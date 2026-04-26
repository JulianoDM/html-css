import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '../src/components/Button';
import * as produtos from '../src/db/produtos';
import { autoMap, ColumnMapping } from '../src/importer/mapColumns';
import { mapRows, parseSheetFromArrayBuffer, parseSheetFromBase64, RowError, SheetData } from '../src/importer/parseSheet';
import { colors, fontSize, radius, spacing } from '../src/theme';

type Step = 'pick' | 'map' | 'review' | 'done';

const FIELD_LABELS: Record<keyof ColumnMapping, string> = {
  codigo: 'Código de barras',
  nome: 'Nome do produto *',
  unidade: 'Unidade',
  saldo: 'Saldo / quantidade',
  preco: 'Preço',
  agranel: 'Agranel (Sim/Não)',
  observacao: 'Observação',
};

const FIELDS: (keyof ColumnMapping)[] = ['codigo', 'nome', 'unidade', 'saldo', 'preco', 'agranel', 'observacao'];

export default function ImportarScreen() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('pick');
  const [sheet, setSheet] = useState<SheetData | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ inseridos: number; atualizados: number; erros: RowError[] } | null>(null);

  const preview = useMemo(() => {
    if (!sheet) return null;
    return mapRows(sheet.rows.slice(0, 10), mapping);
  }, [sheet, mapping]);

  const fullValidation = useMemo(() => {
    if (!sheet) return null;
    return mapRows(sheet.rows, mapping);
  }, [sheet, mapping]);

  async function pickFile() {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: [
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-excel',
          'text/csv',
          '.xlsx',
          '.xls',
          '.csv',
        ],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (res.canceled || !res.assets || res.assets.length === 0) return;
      const asset = res.assets[0];
      let parsed: SheetData;
      if (Platform.OS === 'web') {
        const file = (asset as any).file as File | undefined;
        if (!file) {
          Alert.alert('Erro', 'Não foi possível ler o arquivo.');
          return;
        }
        const buf = await file.arrayBuffer();
        parsed = parseSheetFromArrayBuffer(buf);
      } else {
        const base64 = await FileSystem.readAsStringAsync(asset.uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        parsed = parseSheetFromBase64(base64);
      }
      if (parsed.headers.length === 0) {
        Alert.alert('Planilha vazia', 'Não encontramos linhas na primeira aba do arquivo.');
        return;
      }
      setSheet(parsed);
      setMapping(autoMap(parsed.headers));
      setStep('map');
    } catch (e: any) {
      Alert.alert('Erro ao ler arquivo', e?.message ?? 'Erro desconhecido');
    }
  }

  function setField(field: keyof ColumnMapping, header: string | null) {
    setMapping((m) => {
      const next = { ...m };
      if (header === null) {
        delete next[field];
      } else {
        next[field] = header;
      }
      return next;
    });
  }

  async function confirmImport() {
    if (!fullValidation) return;
    if (fullValidation.validas.length === 0) {
      Alert.alert('Nada a importar', 'Nenhuma linha válida foi encontrada.');
      return;
    }
    setImporting(true);
    try {
      const res = await produtos.upsertMany(fullValidation.validas);
      setResult({ ...res, erros: fullValidation.erros });
      setStep('done');
    } catch (e: any) {
      Alert.alert('Erro ao importar', e?.message ?? 'Erro desconhecido');
    } finally {
      setImporting(false);
    }
  }

  if (step === 'pick') {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Importar produtos</Text>
        <Text style={styles.body}>
          Aceita planilhas Excel (.xlsx, .xls) e CSV. {'\n\n'}
          Para Google Sheets: abra a planilha → Arquivo → Fazer download → escolha .xlsx ou .csv → suba aqui.
        </Text>
        <View style={styles.exampleBox}>
          <Text style={styles.exampleTitle}>Colunas que reconhecemos automaticamente:</Text>
          <Text style={styles.exampleItem}>• Código (ou EAN, Cod barras)</Text>
          <Text style={styles.exampleItem}>• Nome (ou Produto, Descrição) *obrigatório</Text>
          <Text style={styles.exampleItem}>• Unidade (un, kg, l, sc...)</Text>
          <Text style={styles.exampleItem}>• Saldo (ou Estoque, Qtd)</Text>
          <Text style={styles.exampleItem}>• Preço (opcional)</Text>
          <Text style={styles.exampleItem}>• Agranel (Sim/Não, opcional)</Text>
        </View>
        <Button title="Escolher arquivo" onPress={pickFile} />
      </ScrollView>
    );
  }

  if (step === 'map' && sheet) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>2. Confira o mapeamento</Text>
        <Text style={styles.body}>
          Detectamos {sheet.rows.length} linhas. Toque em cada campo abaixo para escolher a coluna
          correspondente. O nome é obrigatório.
        </Text>

        {FIELDS.map((field) => (
          <View key={field} style={styles.mapRow}>
            <Text style={styles.mapLabel}>{FIELD_LABELS[field]}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              <Pressable
                onPress={() => setField(field, null)}
                style={[styles.chip, !mapping[field] && styles.chipSelected]}
              >
                <Text style={[styles.chipText, !mapping[field] && styles.chipTextSelected]}>— ignorar —</Text>
              </Pressable>
              {sheet.headers.map((h) => {
                const selected = mapping[field] === h;
                return (
                  <Pressable
                    key={h}
                    onPress={() => setField(field, h)}
                    style={[styles.chip, selected && styles.chipSelected]}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{h}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ))}

        <Text style={styles.previewTitle}>Pré-visualização (primeiras 10 linhas):</Text>
        {preview && preview.validas.length > 0 ? (
          preview.validas.map((row, i) => (
            <View key={i} style={styles.previewItem}>
              <Text style={styles.previewName}>{row.nome}</Text>
              <Text style={styles.previewSub}>
                {row.codigo ? `Cod ${row.codigo} · ` : ''}
                {row.unidade} · saldo {row.saldo}
                {row.preco != null ? ` · R$ ${row.preco}` : ''}
              </Text>
            </View>
          ))
        ) : (
          <Text style={styles.muted}>Nenhuma linha válida com o mapeamento atual.</Text>
        )}
        {preview && preview.erros.length > 0 ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorTitle}>Linhas com problema na pré-visualização:</Text>
            {preview.erros.map((er, i) => (
              <Text key={i} style={styles.errorLine}>
                Linha {er.linha}: {er.motivo}
              </Text>
            ))}
          </View>
        ) : null}

        <View style={{ height: spacing.md }} />
        <Button
          title={fullValidation ? `Importar ${fullValidation.validas.length} produto(s)` : 'Importar'}
          onPress={() => setStep('review')}
          disabled={!mapping.nome || (fullValidation?.validas.length ?? 0) === 0}
        />
        <Button title="Voltar" variant="ghost" onPress={() => setStep('pick')} style={{ marginTop: spacing.md }} />
      </ScrollView>
    );
  }

  if (step === 'review' && fullValidation) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>3. Confirmar importação</Text>
        <View style={styles.summaryBox}>
          <Text style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Linhas válidas: </Text>
            <Text style={styles.summaryStrong}>{fullValidation.validas.length}</Text>
          </Text>
          <Text style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Linhas com erro: </Text>
            <Text style={[styles.summaryStrong, fullValidation.erros.length > 0 && { color: colors.danger }]}>
              {fullValidation.erros.length}
            </Text>
          </Text>
        </View>
        <Text style={styles.body}>
          Linhas com código já cadastrado serão atualizadas. Linhas novas serão inseridas. As
          linhas com erro serão ignoradas.
        </Text>
        {fullValidation.erros.length > 0 ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorTitle}>Erros que serão ignorados:</Text>
            {fullValidation.erros.slice(0, 20).map((er, i) => (
              <Text key={i} style={styles.errorLine}>
                Linha {er.linha}: {er.motivo}
              </Text>
            ))}
            {fullValidation.erros.length > 20 ? (
              <Text style={styles.errorLine}>… e mais {fullValidation.erros.length - 20}</Text>
            ) : null}
          </View>
        ) : null}
        <Button title="Confirmar e importar" onPress={confirmImport} loading={importing} />
        <Button title="Voltar" variant="ghost" onPress={() => setStep('map')} style={{ marginTop: spacing.md }} />
      </ScrollView>
    );
  }

  if (step === 'done' && result) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Importação concluída</Text>
        <View style={styles.summaryBox}>
          <Text style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Inseridos: </Text>
            <Text style={styles.summaryStrong}>{result.inseridos}</Text>
          </Text>
          <Text style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Atualizados: </Text>
            <Text style={styles.summaryStrong}>{result.atualizados}</Text>
          </Text>
          <Text style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Ignorados (erro): </Text>
            <Text style={[styles.summaryStrong, result.erros.length > 0 && { color: colors.danger }]}>
              {result.erros.length}
            </Text>
          </Text>
        </View>
        <Button title="Voltar para o estoque" onPress={() => router.replace('/')} />
      </ScrollView>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingBottom: spacing.xxl },
  title: { fontSize: fontSize.xl, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  body: { fontSize: fontSize.md, color: colors.textMuted, lineHeight: 22, marginBottom: spacing.lg },
  exampleBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  exampleTitle: { fontSize: fontSize.sm, fontWeight: '600', marginBottom: spacing.sm, color: colors.text },
  exampleItem: { fontSize: fontSize.sm, color: colors.textMuted, lineHeight: 22 },
  mapRow: { marginBottom: spacing.md },
  mapLabel: { fontSize: fontSize.sm, fontWeight: '600', marginBottom: spacing.xs, color: colors.text },
  chips: { gap: spacing.xs, paddingVertical: spacing.xs },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginRight: spacing.xs,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text, fontWeight: '600' },
  chipTextSelected: { color: '#fff' },
  previewTitle: { fontSize: fontSize.md, fontWeight: '700', marginTop: spacing.lg, marginBottom: spacing.sm, color: colors.text },
  previewItem: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.sm,
    marginBottom: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
  },
  previewName: { fontSize: fontSize.md, fontWeight: '600', color: colors.text },
  previewSub: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 },
  muted: { color: colors.textMuted, fontStyle: 'italic' },
  errorBox: {
    backgroundColor: '#FFF4F2',
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  errorTitle: { fontSize: fontSize.sm, fontWeight: '700', color: colors.danger, marginBottom: spacing.sm },
  errorLine: { fontSize: fontSize.sm, color: colors.danger, lineHeight: 20 },
  summaryBox: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.lg,
    gap: spacing.xs,
  },
  summaryRow: { fontSize: fontSize.md, color: colors.text },
  summaryLabel: { color: colors.textMuted },
  summaryStrong: { fontWeight: '700', color: colors.text },
});
