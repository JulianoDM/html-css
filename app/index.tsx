import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as produtos from '../src/db/produtos';
import { Produto } from '../src/domain/produto';
import { colors, fontSize, radius, spacing } from '../src/theme';

export default function HomeScreen() {
  const router = useRouter();
  const [items, setItems] = useState<Produto[]>([]);
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async (q: string) => {
    const data = await produtos.search(q);
    setItems(data);
    setLoaded(true);
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload(query);
    }, [reload, query]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await reload(query);
    setRefreshing(false);
  }, [reload, query]);

  return (
    <SafeAreaView edges={['bottom']} style={styles.safe}>
      <View style={styles.searchBar}>
        <TextInput
          value={query}
          onChangeText={(t) => {
            setQuery(t);
            reload(t);
          }}
          placeholder="Buscar por nome ou código"
          placeholderTextColor={colors.textMuted}
          style={styles.search}
          autoCorrect={false}
          autoCapitalize="none"
        />
        <Pressable
          onPress={() => router.push('/importar')}
          style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.iconBtnText}>Importar</Text>
        </Pressable>
      </View>

      <FlatList
        data={items}
        keyExtractor={(p) => p.id}
        contentContainerStyle={items.length === 0 ? styles.emptyContent : styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: '/produto/[id]', params: { id: item.id } })}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle} numberOfLines={1}>
                {item.nome}
              </Text>
              <Text style={styles.rowSub}>
                {item.codigo ? `Cod ${item.codigo}` : 'Sem código'} · {item.unidade}
                {item.agranel ? ' · agranel' : ''}
              </Text>
            </View>
            <View style={styles.saldoBox}>
              <Text style={styles.saldo}>{formatNumber(item.saldo)}</Text>
              <Text style={styles.saldoLabel}>{item.unidade}</Text>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          loaded ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>Nenhum produto ainda</Text>
              <Text style={styles.emptyText}>
                Toque em <Text style={{ fontWeight: '700' }}>+ Novo</Text> para cadastrar manualmente
                {'\n'}ou em <Text style={{ fontWeight: '700' }}>Importar</Text> para subir uma planilha
                Excel/CSV.
              </Text>
            </View>
          ) : null
        }
      />

      <Pressable
        onPress={() => router.push('/produto/novo')}
        style={({ pressed }) => [styles.fab, pressed && { opacity: 0.85 }]}
      >
        <Text style={styles.fabText}>+ Novo</Text>
      </Pressable>
    </SafeAreaView>
  );
}

function formatNumber(n: number): string {
  if (Number.isInteger(n)) return n.toString();
  return n.toFixed(2).replace(/\.00$/, '').replace('.', ',');
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  searchBar: {
    flexDirection: 'row',
    padding: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  search: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.md,
    color: colors.text,
    backgroundColor: colors.background,
  },
  iconBtn: {
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
  },
  iconBtnText: { color: colors.primaryDark, fontWeight: '600' },
  listContent: { padding: spacing.md, paddingBottom: 100 },
  emptyContent: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl },
  empty: { alignItems: 'center', gap: spacing.md },
  emptyTitle: { fontSize: fontSize.lg, fontWeight: '700', color: colors.text },
  emptyText: { fontSize: fontSize.md, color: colors.textMuted, textAlign: 'center', lineHeight: 22 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  rowTitle: { fontSize: fontSize.md, fontWeight: '600', color: colors.text },
  rowSub: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 },
  saldoBox: { alignItems: 'flex-end' },
  saldo: { fontSize: fontSize.lg, fontWeight: '700', color: colors.primary },
  saldoLabel: { fontSize: fontSize.xs, color: colors.textMuted },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  fabText: { color: '#fff', fontSize: fontSize.md, fontWeight: '700' },
});
