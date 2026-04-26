import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { ProdutoForm } from '../../src/components/ProdutoForm';
import * as produtos from '../../src/db/produtos';
import { Produto } from '../../src/domain/produto';
import { colors, fontSize, spacing } from '../../src/theme';

export default function EditProdutoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [produto, setProduto] = useState<Produto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      const data = await produtos.getById(id);
      if (active) {
        setProduto(data);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!produto) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFound}>Produto não encontrado</Text>
      </View>
    );
  }

  return <ProdutoForm initial={produto} />;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  notFound: { fontSize: fontSize.lg, color: colors.textMuted },
});
