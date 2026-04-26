# Estoque Agro

App de controle de estoque para agropecuária. Lê código de barras pelo
celular, importa planilhas Excel/CSV/Google Sheets e mantém o cadastro de
produtos no próprio dispositivo.

> **v1 (atual)**: cadastro de produtos (com bipagem) + importação de
> planilha. Sem nuvem, sem login — os dados ficam só no celular/navegador
> que está usando o app.

## Como testar (3 caminhos)

### 1. PWA pelo celular (mais rápido — só abrir no navegador)

Depois que o GitHub Pages estiver ligado pro branch atual, com o
diretório `/docs`, é só abrir:

```
https://<seu-usuario>.github.io/html-css/
```

No Chrome do Android, a leitura de código de barras funciona via
`BarcodeDetector` (decodifica EAN-13, EAN-8, Code128, QR, etc.). No
Safari (iOS) o decoder ainda não é suportado em todos os browsers — se
não detectar, dá pra digitar o código manualmente na mesma tela.

**Como ligar o GitHub Pages:** no painel do repositório → `Settings` →
`Pages` → em "Build and deployment", escolher `Source: Deploy from a
branch`, branch `claude/inventory-management-app-Je9TT`, folder `/docs`,
salvar. Em ~1 min o site estará no ar.

### 2. App nativo via Expo Go (recomendado pro celular real)

Numa máquina com Node 20+:

```bash
npm install
npx expo start
```

Aparece um QR code no terminal. No celular, abra o app **Expo Go**
([Android](https://play.google.com/store/apps/details?id=host.exp.exponent),
[iOS](https://apps.apple.com/app/expo-go/id982107779)) e escaneie. O app
abre direto. Aqui o leitor de código de barras é nativo (`expo-camera`),
mais rápido e estável que a versão web.

### 3. App nativo no navegador (ambiente de dev local)

```bash
npm run web
```

Abre `http://localhost:8081`. Útil pra desenvolver sem celular por perto.

## Stack

- **Expo SDK 54** + **React Native 0.81** + **TypeScript**
- **expo-router** (roteamento por arquivos em `app/`)
- **expo-camera** (leitor nativo de código de barras)
- **BarcodeDetector API** (leitor web nativo dos browsers Chromium)
- **@react-native-async-storage/async-storage** (storage local — funciona
  em web e em nativo, é o mesmo código)
- **xlsx (SheetJS)** + **expo-document-picker** (importar planilha)
- **react-hook-form** + **zod** (validação)

## Estrutura

```
app/                       # rotas (expo-router)
  _layout.tsx              # stack + tema
  index.tsx                # Home (lista de produtos)
  produto/novo.tsx         # cadastro
  produto/[id].tsx         # edição
  scanner.tsx              # bipagem (escolhe Native ou Web)
  importar.tsx             # importar planilha em 4 passos

src/
  domain/produto.ts        # tipo Produto + validação zod
  db/produtos.ts           # repositório (AsyncStorage)
  scan-bus.ts              # canal de comunicação scanner → form
  importer/parseSheet.ts   # xlsx → linhas
  importer/mapColumns.ts   # auto-mapeamento de colunas
  components/
    Scanner.native.tsx     # usa expo-camera
    Scanner.web.tsx        # usa BarcodeDetector + getUserMedia
    Scanner.d.ts           # tipo compartilhado
    ProdutoForm.tsx
    Button.tsx Field.tsx

docs/                      # build web pronto pra GitHub Pages
```

## Formato da planilha de importação

Aceita `.xlsx`, `.xls` e `.csv`. A primeira aba é usada. As colunas são
**reconhecidas automaticamente** pelo nome (em qualquer ordem) — se
errarmos, dá pra corrigir manualmente na própria tela de importação.

| Campo       | Sinônimos aceitos                          | Obrigatório |
|-------------|--------------------------------------------|-------------|
| Código      | `codigo`, `cod barras`, `ean`, `gtin`      | Não         |
| Nome        | `nome`, `produto`, `descricao`             | **Sim**     |
| Unidade     | `unidade`, `un`, `und`                     | Não (default `un`) |
| Saldo       | `saldo`, `estoque`, `qtd`, `quantidade`    | Não (default `0`) |
| Preço       | `preco`, `preco venda`, `valor`            | Não         |
| Agranel     | `agranel`, `granel`, `fracionado` (Sim/Não)| Não         |
| Observação  | `observacao`, `obs`, `nota`                | Não         |

> Linhas com código já cadastrado são **atualizadas**. Linhas com código
> novo (ou sem código) são **inseridas**. Linhas sem nome ou com saldo
> não-numérico são **ignoradas** com aviso no fim.

**Google Sheets:** a planilha precisa estar exportada localmente. Abra
ela → `Arquivo` → `Fazer download` → `.xlsx` ou `.csv` → suba o arquivo
baixado.

## Roadmap (próximas versões)

- v2: entrada/saída por bipagem, ajuste de estoque, histórico.
- v3: sincronização em nuvem (Firebase/Supabase) + multi-loja +
  transferências entre lojas.

## Notas

- Os dados ficam **apenas no dispositivo** (AsyncStorage no nativo,
  localStorage no navegador). Limpar dados do app/site = perder os
  produtos cadastrados. Faça backup pela tela de importar/exportar
  planilha (export é v2).
- **Renomear o repositório** e **torná-lo privado** precisam ser feitos
  no painel do GitHub: `Settings → General → Repository name` e
  `Danger Zone → Change visibility`. Não dá pra fazer pela ferramenta de
  push.
