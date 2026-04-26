import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import * as produtos from '../db/produtos';
import { Produto, UNIDADES } from '../domain/produto';
import { scanBus } from '../scan-bus';
import { colors, fontSize, radius, spacing } from '../theme';
import { Button } from './Button';
import { Field } from './Field';

type Props = {
  initial?: Produto;
};

type State = {
  codigo: string;
  nome: string;
  unidade: string;
  agranel: boolean;
  saldo: string;
  preco: string;
  observacao: string;
};

function fromProduto(p: Produto | undefined): State {
  return {
    codigo: p?.codigo ?? '',
    nome: p?.nome ?? '',
    unidade: p?.unidade ?? 'un',
    agranel: p?.agranel ?? false,
    saldo: p?.saldo != null ? String(p.saldo).replace('.', ',') : '',
    preco: p?.preco != null ? String(p.preco).replace('.', ',') : '',
    observacao: p?.observacao ?? '',
  };
}

function parseNumber(s: string): number | null {
  const cleaned = s.trim().replace(/\./g, '').replace(',', '.');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function ProdutoForm({ initial }: Props) {
  const router = useRouter();
  const [state, setState] = useState<State>(fromProduto(initial));
  const [errors, setErrors] = useState<Partial<Record<keyof State, string>>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setState(fromProduto(initial));
  }, [initial]);

  function update<K extends keyof State>(key: K, value: State[K]) {
    setState((s) => ({ ...s, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function openScanner() {
    scanBus.setListener((code) => {
      setState((s) => ({ ...s, codigo: code }));
    });
    router.push('/scanner');
  }

  async function onSave() {
    const newErrors: Partial<Record<keyof State, string>> = {};
    if (!state.nome.trim()) newErrors.nome = 'Nome é obrigatório';
    if (!state.unidade.trim()) newErrors.unidade = 'Unidade é obrigatória';
    const saldoNum = state.saldo.trim() ? parseNumber(state.saldo) : 0;
    if (saldoNum === null) newErrors.saldo = 'Saldo deve ser um número';
    const precoNum = state.preco.trim() ? parseNumber(state.preco) : null;
    if (state.preco.trim() && precoNum === null) newErrors.preco = 'Preço deve ser um número';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSaving(true);
    try {
      const data = {
        codigo: state.codigo.trim() || null,
        nome: state.nome.trim(),
        unidade: state.unidade.trim(),
        agranel: state.agranel,
        saldo: saldoNum ?? 0,
        preco: precoNum,
        observacao: state.observacao.trim() || null,
      };
      if (initial) {
        await produtos.update(initial.id, data);
      } else {
        await produtos.create(data);
      }
      router.back();
    } catch (e: any) {
      Alert.alert('Erro ao salvar', e?.message ?? 'Erro desconhecido');
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    if (!initial) return;
    const confirm = () =>
      new Promise<boolean>((resolve) => {
        if (Platform.OS === 'web') {
          resolve(window.confirm(`Excluir "${initial.nome}"? Esta ação não pode ser desfeita.`));
        } else {
          Alert.alert(
            'Excluir produto',
            `Excluir "${initial.nome}"? Esta ação não pode ser desfeita.`,
            [
              { text: 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
              { text: 'Excluir', style: 'destructive', onPress: () => resolve(true) },
            ],
          );
        }
      });
    const ok = await confirm();
    if (!ok) return;
    try {
      await produtos.remove(initial.id);
      router.back();
    } catch (e: any) {
      Alert.alert('Erro', e?.message ?? 'Erro ao excluir');
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Field
          label="Código de barras"
          value={state.codigo}
          onChangeText={(v) => update('codigo', v)}
          placeholder="Ex: 7891234567890"
          keyboardType="numeric"
          rightSlot={
            <Pressable onPress={openScanner}>
              <Text style={styles.slotText}>Bipar</Text>
            </Pressable>
          }
          hint="Deixe em branco se for produto agranel sem código fixo"
        />

        <Field
          label="Nome do produto"
          value={state.nome}
          onChangeText={(v) => update('nome', v)}
          placeholder="Ex: Ração Cães Adultos 15kg"
          error={errors.nome}
        />

        <View style={styles.row2}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Unidade</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {UNIDADES.map((u) => {
                const selected = state.unidade === u;
                return (
                  <Pressable
                    key={u}
                    onPress={() => update('unidade', u)}
                    style={[styles.chip, selected && styles.chipSelected]}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{u}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            {errors.unidade ? <Text style={styles.errorText}>{errors.unidade}</Text> : null}
          </View>
        </View>

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Vendido a granel</Text>
            <Text style={styles.hint}>Ex: ração no balde, sementes, etc.</Text>
          </View>
          <Switch
            value={state.agranel}
            onValueChange={(v) => update('agranel', v)}
            thumbColor={state.agranel ? colors.primary : '#fff'}
            trackColor={{ false: colors.border, true: colors.primaryLight }}
          />
        </View>

        <Field
          label={`Saldo atual (${state.unidade})`}
          value={state.saldo}
          onChangeText={(v) => update('saldo', v)}
          placeholder="0"
          keyboardType="decimal-pad"
          error={errors.saldo}
        />

        <Field
          label="Preço de venda (opcional)"
          value={state.preco}
          onChangeText={(v) => update('preco', v)}
          placeholder="Ex: 79,90"
          keyboardType="decimal-pad"
          error={errors.preco}
        />

        <Field
          label="Observação (opcional)"
          value={state.observacao}
          onChangeText={(v) => update('observacao', v)}
          placeholder="Notas adicionais"
          multiline
          numberOfLines={3}
          style={{ minHeight: 80, paddingTop: spacing.md }}
        />

        <Button title={initial ? 'Salvar alterações' : 'Cadastrar produto'} onPress={onSave} loading={saving} />

        {initial ? (
          <Button title="Excluir produto" onPress={onDelete} variant="danger" style={{ marginTop: spacing.md }} />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingBottom: spacing.xxl },
  slotText: { fontWeight: '700', color: colors.primaryDark },
  label: { fontSize: fontSize.sm, color: colors.textMuted, marginBottom: spacing.xs, fontWeight: '500' },
  hint: { fontSize: fontSize.xs, color: colors.textMuted },
  errorText: { fontSize: fontSize.xs, color: colors.danger, marginTop: spacing.xs },
  row2: { marginBottom: spacing.md },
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
});
