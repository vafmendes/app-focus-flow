# FocusFlow

Aplicativo mobile de foco, organização de tarefas e acompanhamento de produtividade construído com **React Native**, **Expo**, **Expo Router** e **TypeScript**.

A interface foi pensada para ser minimalista, calma e objetiva — ajudando a escolher uma tarefa por vez, conduzir blocos de foco com pausas curtas e acompanhar a consistência semanal sem depender de conta, servidor ou conexão com a internet.

## Funcionalidades

- **Início (`index`)**: saudação contextual, resumo do progresso de hoje e da semana, cartão da próxima tarefa (ou selecionada) e atalho rápido para iniciar uma sessão de foco.
- **Tarefas (`tasks`)**: criação, edição, conclusão, reabertura e exclusão com confirmação, filtros (`Todas`, `Pendentes`, `Concluídas`), validação de título e prioridade indicada por ícone, rótulo textual e cor.
- **Foco (`focus`)**: timer circular em SVG, duração configurável (presets de 15, 25, 45 e 60 min com ajuste fino de 5 min), associação opcional a uma tarefa, pausa, retomada, conclusão antecipada, cancelamento e sugestão de pausa curta após concluir uma sessão.
- **Estatísticas (`statistics`)**: minutos focados hoje, total nos últimos 7 dias, sessões concluídas, sequência atual de dias ativos, gráfico semanal em SVG, grade de consistência de 28 dias e histórico recente — tudo calculado diretamente a partir do histórico de sessões concluídas.
- **Persistência local**: tarefas, histórico de sessões, configurações de duração e estado do timer são salvos localmente com `AsyncStorage` em chaves versionadas (`focusflow:v1:*`).

## Stack utilizada

- **React Native** + **Expo SDK 58**
- **Expo Router** (`src/app/`)
- **TypeScript** em modo estrito (`strict: true`)
- **Zustand** para gerenciamento de estado compartilhado
- **AsyncStorage** (`@react-native-async-storage/async-storage`) para persistência offline
- **React Native SVG** (`react-native-svg`) para o timer circular e o gráfico semanal
- **Jest** + **jest-expo** para testes unitários e de fluxo

## Estrutura do projeto

```text
src/
  app/
    _layout.tsx              # Hidratação inicial, tema, runner único do timer e abas
    index.tsx                # Tela Início
    tasks.tsx                # Tela Tarefas
    focus.tsx                # Tela Foco
    statistics.tsx           # Tela Estatísticas
  components/
    ConsistencyGrid.tsx      # Grade visual de consistência (28 dias)
    EmptyState.tsx           # Estados vazios acessíveis
    FocusTimer.tsx           # Anel circular SVG e leitura tabular do tempo
    ScreenContainer.tsx      # SafeArea, banner de erro e estado de carregamento
    StatCard.tsx             # Cartões de métricas
    TaskCard.tsx             # Cartão de tarefa com ações e acessibilidade
    TaskFormModal.tsx        # Modal de criação/edição com validação
    TaskPickerModal.tsx      # Seletor de tarefa para associar ao foco
    WeeklyChart.tsx          # Gráfico de barras dos últimos 7 dias
  constants/
    theme.ts                 # Tokens de cores (claro/escuro), tipografia e espaçamento
  features/
    focus/                   # Tipos, regras de domínio, store e hook do timer
    statistics/              # Cálculo puro de estatísticas a partir do histórico
    tasks/                   # Tipos, validação/ordenação e store de tarefas
  storage/
    storage.ts               # Wrapper seguro para leitura/escrita no AsyncStorage
  utils/
    date.ts                  # Helpers de data local (ISO 8601) e formatação
    id.ts                    # Geração confiável de identificadores
```

## Como executar

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Inicie o servidor de desenvolvimento Expo:

   ```bash
   npx expo start
   ```

3. Abra no **Expo Go** (lendo o QR Code no Android/iOS) ou execute diretamente em um emulador/navegador:

   ```bash
   npm run android
   npm run ios
   npm run web
   ```

## Verificações e testes

```bash
npm run typecheck   # Verificação estrita de tipos (tsc --noEmit)
npm test            # Suíte Jest (tarefas, timer, suspensão, estatísticas e persistência)
npm run lint        # Verificação de lint do Expo
```

## Decisões técnicas

- **Confiabilidade do timer (`endAtMs`)**: em vez de usar `setInterval` como fonte de verdade, o timer armazena o timestamp absoluto de término (`endAtMs`). O intervalo apenas atualiza a interface enquanto o app está ativo, e o tempo restante é recalculado via `endAtMs - Date.now()` nas transições de `AppState` (`active` / `background` / `inactive`) e na reabertura do app.
- **Fonte única de verdade nas estatísticas**: nenhuma métrica é duplicada ou incrementada manualmente em contadores separados; todos os totais diários, semanais, sequências e gráficos são derivados de `FocusSession[]` filtrando `status === "completed"`. Sessões canceladas ou pausas curtas não inflam as estatísticas de foco.
- **Persistência resiliente**: falhas de leitura ou gravação no `AsyncStorage` são capturadas na camada de armazenamento e exibidas como aviso discreto sem travar a interface. O estado transitório de modais não é persistido.

## Limitações conhecidas

- **Notificações / execução contínua em segundo plano**: nesta primeira versão, o app não agenda notificações locais nem mantém execução contínua em segundo plano via serviço nativo; caso o app vá para segundo plano, o tempo restante (ou a conclusão da sessão) é recalculado automaticamente assim que o usuário retorna ao aplicativo.
- **Sincronização**: os dados permanecem exclusivamente no dispositivo local, sem autenticação ou backup em nuvem.
