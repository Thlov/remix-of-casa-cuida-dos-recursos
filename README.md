# Remix of Casa Cuida Dos Recursos

# NexoCasa — app mobile-first (PWA) "painel de saúde da casa"

Crie o aplicativo completo **NexoCasa**: monitoramento residencial modular inteligente de **Água (NexoAqua)**, **Energia (NexoPower)** e **Gás (NexoGas)**, pensado para dispositivos ESP32 + Cloud. Experiência mobile-first com sensação de app nativo, instalável em iOS e Android como PWA. Todos os textos, rótulos, alertas, gráficos e estados em **Português do Brasil**, naturais e diretos. O app abre direto no painel, com dados vivos simulados.

## REGRAS DE ESCOPO (importantes)
- É um projeto escolar/de demonstração. **NÃO crie** login, cadastro de conta, perfil de usuário, saldo, carteira, pagamentos, Stripe, Supabase ou qualquer banco de dados/backend. Nada de autenticação.
- Todo o estado fica no frontend (store global + persistência em localStorage para configurações, alertas resolvidos, checklist e preferências).
- O "NexoCasa+" é só um card informativo/demonstrativo: o botão "Testar grátis por 30 dias" apenas ativa um **modo demonstração** (sem cobrança, sem formulário de pagamento) que destrava o histórico mensal completo.
- Nenhum botão pode ser "morto": toda ação deve ter efeito real no estado ou um feedback claro (toast/sheet).
- Código organizado: componentes, hooks, e um módulo separado para o motor de estado/simulação.

## PRINCÍPIO DO PRODUTO
Fluxo: **MEDIR (sensor/ESP32) → INTERPRETAR (padrão/contexto) → ALERTAR (sinal claro com horário) → PREVENIR (ação antes do prejuízo)**. Mantra visual e funcional: **"Sinais → contexto → ação."** O app não é um mostrador de gráficos técnicos: sempre explica o que está acontecendo e o que fazer.

Dois modos alternáveis pelo usuário (controle segmentado no drawer "Testar cenários" e em Ajustes):
1. **Casa ao Vivo / Simulação Interativa** (padrão): testa cenários reais em tempo real para demonstrações.
2. **Dispositivo Real (estrutura pronta)**: crie uma camada de dados abstrata `TelemetrySource` com duas implementações, `SimulatedSource` e `RealDeviceSource` (esqueleto para MQTT sobre WebSocket / WebSocket / REST). Em Ajustes, campos de configuração (URL do broker/endpoint, tópico base `nexocasa/{casaId}/{modulo}`, intervalo) e botão "Testar conexão". No modo real sem dispositivo conectado, mostre um estado vazio elegante "Aguardando telemetria do ESP32…" com um exemplo do JSON esperado. Documente o contrato de telemetria em comentários no código.

## DESIGN SYSTEM
- Dark mode premium, alta legibilidade. Fundo `#0B1218` (gradiente sutil até `#0F172A`), superfície de cards `#131E29`, bordas sutis `#1E2D3D`, texto principal `#F2F7FA`, texto secundário `#97AFBD`.
- Cores semânticas rigorosas: Normal/Seguro **`#10B981`**; NexoAqua **`#3B82F6`**; NexoPower e aviso moderado **`#F59E0B`**; NexoGas e alerta crítico **`#EF4444`**. Cor de marca (logo, CTAs neutros) **`#1FC8B0`** (verde-água).
- Tipografia: **Sora** (títulos e números grandes) + **Inter** (texto), via Google Fonts. `font-variant-numeric: tabular-nums` obrigatório em horários (`03:18`), percentuais (`+8%`), vazão (`L/min`), potência (`W`/`kWh`) e gás (`ppm`).
- Microinterações: pulso suave no indicador de status online; animação de ondas/fluxo quando há consumo ativo de água; barra de potência animada; feedback visual claro e háptico (`navigator.vibrate`) ao reconhecer/resolver alertas; transições suaves entre abas; respeitar `prefers-reduced-motion`.
- Ícones: lucide-react. Gráficos: Recharts. Componentes: shadcn/ui (Drawer/Sheet, Switch, Slider, Tabs, Toast/Sonner).
- Container do app com largura máxima de 430px, centralizado no desktop (leve borda/sombra e fundo escuro ao redor, estilo celular), altura `100dvh`, respeitando safe-area (notch/home indicator). Responsividade impecável de 375px a 430px.
- `index.html`: `lang="pt-BR"`, título "NexoCasa — Painel de saúde da casa", `theme-color` `#0B1218`.

## NAVEGAÇÃO
Bottom tab bar fixa com 4 abas: **Início**, **Histórico**, **Módulos**, **Ajustes**. Rotas: `/` (Início), `/evento/:id` (detalhe do alerta), `/historico`, `/modulos`, `/ajustes`, `/baixar` (página de instalação, ver seção PWA). Sem tela de login.

## TELA 1 — INÍCIO (painel de saúde da casa)
- Cabeçalho: logo NexoCasa + seletor de imóvel (abre um sheet com "Minha Casa" selecionada e uma opção desabilitada "+ Adicionar imóvel — em breve"). Badge de status global dinâmico: `• tudo normal` (verde) / `• 1 alerta ativo` (âmbar; vermelho pulsante se crítico; plural correto para vários). Botão "Testar cenários" (ícone de frasco) no topo.
- **Card principal de alerta contextual** (em destaque no topo quando há anomalia): ícone do módulo + `ALERTA • 03:18` (horário exato do início, tabular-nums), título humano e diagnóstico, botão **"Ver detalhes"** (abre `/evento/:id`) e ação rápida **"Já verifiquei / Resolver"**.
  - Água: "Detectamos fluxo contínuo fora do padrão. Verifique torneiras e tubulações."
  - Energia: "Consumo 8% acima do padrão esperado para este horário. Possível aparelho ligado em standby ou pico contínuo."
  - Gás: "Presença anormal de gás detectada na cozinha. Sirene local acionada. Ventile o ambiente imediatamente."
  Sem anomalia, mostre um card verde tranquilo: "Casa dentro do padrão" com contexto do que foi verificado.
- **Cards dos 3 módulos** (clicáveis; abrem o detalhe do módulo em um sheet/tela com leitura ao vivo, gráfico das últimas 24h e status):
  1. NexoAqua: ícone de gota azul, status (`normal` / `fluxo contínuo`), leitura atual (`0,0 L/min` / `2,4 L/min`), mini-indicador de atividade das últimas 24h (barras pequenas).
  2. NexoPower: ícone de raio âmbar, variação vs padrão (`normal` / `+8%`), potência instantânea (`420 W`), mini-barra de tendência.
  3. NexoGas: ícone de chama coral, status (`normal` / `ATENÇÃO`), nível do sensor em ppm + status da sirene local (`armada` / `acionada`).
  Se um módulo não estiver instalado, mostre um card elegante com cadeado suave e CTA "Adicionar módulo" (leva ao fluxo de pareamento em Módulos) — upsell natural.
- **Drawer "Simulador em Tempo Real (Demo)"** (botão "Testar cenários"): disparo instantâneo de:
  - `[03:18] Vazamento silencioso de água (NexoAqua)`
  - `[19:45] Pico anormal de energia +8% (NexoPower)`
  - `[21:10] Vazamento crítico de gás + Sirene (NexoGas)`
  - `[Agora] Restaurar casa para Tudo Normal`
  Mostre também o relógio da casa e o controle segmentado de modo (Simulação / Dispositivo Real).

## TELA 2 — DETALHE DO EVENTO (`/evento/:id`)
- **Linha do tempo do incidente** (Água): `03:15` início de fluxo contínuo de `1,8 L/min` (horário atípico de madrugada); `03:18` sistema confirmou padrão anormal (não é descarga nem uso rápido) e disparou o alerta; `Agora` duração acumulada ao vivo (ex.: `24 min`) e desperdício estimado (ex.: `~43 litros evitáveis`). Crie linhas do tempo equivalentes e coerentes para Energia (início do desvio, confirmação, duração e kWh excedente estimado) e Gás (primeira leitura acima do limite, sirene acionada, ppm atual).
- **Gráfico de zoom do evento**: linha pontilhada do comportamento normal daquela hora vs. curva real da anomalia, com marcador do horário do alerta.
- **Checklist de ação guiada** com checkboxes interativos (persistidos). Água: "Verifique torneiras pingando ou abertas.", "Confira válvulas de descarga e caixa acoplada.", "Observe o hidrômetro com os registros internos fechados." Energia: "Verifique aparelhos em standby (TV, carregadores, ar-condicionado).", "Desligue aparelhos de alto consumo que não estejam em uso.", "Confira chuveiro elétrico, forno e ferro de passar." Gás: "Abra portas e janelas para ventilar o ambiente.", "Não acione interruptores elétricos nem acenda chamas.", "Se for seguro, feche o registro do botijão ou do gás.", "Saia do local e acione a distribuidora ou os Bombeiros (193)."
- Botões de encerramento: **"Problema resolvido"** (marca o alerta como resolvido, registra no histórico o prejuízo evitado, ex.: "~43 litros evitados", normaliza o módulo; no gás, o ppm cai gradualmente e a sirene desliga) e **"Foi uso normal meu"** (alerta resolvido como uso normal; toast "Padrão da casa recalibrado" e o baseline do módulo sobe levemente). Ambos com feedback háptico e retorno ao Início.

## TELA 3 — HISTÓRICO
- Seletor de módulo: `Todos | Água | Energia | Gás`. Seletor de período: `Diário | Semanal | Mensal`.
- Gráfico interativo principal (Recharts) comparando **Seu consumo real** vs **Média padrão da casa** (linha pontilhada), com tooltip e **marcadores clicáveis** nos horários/dias de alertas ou picos (abrem um sheet com o resumo do evento). Em "Todos", normalize/mostre os três módulos de forma legível (small multiples ou índice).
- Card de resumo de economia e prevenção: "Alertas antecipados no mês", "Tempo médio de resposta" e "Estimativa de desperdício evitado" (valores alimentados pelos alertas resolvidos + dados simulados).
- Lista dos alertas passados (resolvidos), com horário, módulo e prejuízo evitado.
- **Gatilho de monetização (NexoCasa+)**: no plano gratuito, exibe só os últimos 7 dias; no período Mensal os dias anteriores aparecem desfocados/bloqueados com um banner elegante de upgrade (histórico mensal completo, exportação de relatório PDF/CSV para condomínio/inquilino, comparação inteligente mês a mês). O botão leva ao card NexoCasa+ em Ajustes. Com o modo demonstração do NexoCasa+ ativo, tudo é liberado e os botões "Exportar CSV" (gera e baixa um CSV real dos dados exibidos) e "Exportar PDF" (pode usar impressão do navegador) funcionam.

## TELA 4 — MÓDULOS (hardware ESP32 + expansão)
- **Lista de dispositivos pareados**: para cada módulo instalado (NexoAqua, NexoPower, NexoGas) mostre status de conexão Wi-Fi/Cloud, sinal RSSI do ESP32 (dBm + barras), última sincronização ao vivo (`há 3 segundos`, atualizando), versão de firmware (ex.: `v1.2.0`) e botão **"Testar comunicação"** (animação de ping → "Resposta em 84 ms"). No NexoGas, também **"Testar sirene"** (sirene visual + beep curto via WebAudio acionado só por clique do usuário).
- **Fluxo de pareamento de novo módulo (wizard em 3 passos)**: 1) escolher módulo (Água, Energia ou Gás); 2) conectar ao Wi-Fi do dispositivo ESP32 / QR Code (simulado, com busca de rede e QR ilustrativo); 3) calibração inicial de 30 segundos para aprender o "zero" da casa (contagem regressiva com anel de progresso e opção "Pular na demo"). Ao concluir, o módulo passa a `installed: true` e aparece no Início.
- **Vitrine de expansão** com o título **"Comece por uma dor. Expanda depois."**: para módulos não instalados, descrição clara do problema que resolvem (Aqua: conta de água alta e vazamentos silenciosos; Power: picos e aparelhos fora do padrão; Gas: dúvida e alerta de presença anormal de gás) e botão "Solicitar / Adicionar à minha casa" (abre o pareamento).
- Em Ajustes, um interruptor de demonstração "Simular casa só com NexoAqua" (piloto) para mostrar o upsell com os módulos bloqueados.

## TELA 5 — AJUSTES (limites, preferências, NexoCasa+)
- **Sensibilidade e limites**: Água — tempo máximo de fluxo contínuo antes de alertar (ex.: `15 min` de dia e `5 min` na madrugada, janela `00:00`–`05:30`, ajustáveis); Energia — percentual de desvio para alertar (opções `+8%` / `+15%`, ajustável) e meta mensal de kWh; Gás — alerta crítico instantâneo e sem atraso (mostrar como travado/sempre ativo) + teste remoto da sirene. Os limites devem realmente influenciar a lógica de detecção do motor de simulação.
- **Preferências de notificação**: push crítico (fura o modo silencioso em caso de gás), resumo diário, alerta de madrugada. Notificações são apenas preferências salvas (pode usar a Notification API se o usuário permitir, sem backend).
- **Card NexoCasa+**: benefícios (histórico ilimitado, relatórios inteligentes, múltiplos usuários da família na mesma casa, detecção preditiva avançada) e botão "Testar grátis por 30 dias" que ativa o modo demonstração (e permite desativar).
- Seção de modo de dados (Simulação / Dispositivo Real) e configuração do dispositivo real.
- Rodapé "Sobre": "NexoCasa é um projeto em fase de MVP e validação. O NexoGas não substitui detectores certificados nem instalação profissional. Os dados do simulador são ilustrativos."

## MOTOR DE ESTADO E LÓGICA DE DETECÇÃO
Crie um motor de estado global (Zustand ou Context+useReducer) com tick de 1 s e dados simulados realistas, contendo:
- `houseStatus`: `'normal' | 'warning' | 'critical'` (derivado dos módulos/alertas ativos).
- `modules.aqua`: `{ installed, online, status: 'normal' | 'alert', flowRateLpm, dailyLiters, baselineLiters }`
- `modules.power`: `{ installed, online, status: 'normal' | 'warning', currentWatts, deltaPercent, dailyKwh }`
- `modules.gas`: `{ installed, online, status: 'normal' | 'critical', ppm, sirenActive }`
- `alerts`: array de `{ id, module, severity, timestamp: '03:18', title, description, recommendationSteps[], resolved, estimatedSavingsText }`.
- `historyData`: séries temporais para `daily` (24h hora a hora), `weekly` (7 dias) e `monthly` (30 dias) para cada módulo, com `real` e `baseline`, geradas de forma determinística (seeded) e realista (picos de manhã e noite, madrugada baixa).
- Relógio da casa (`houseClock`): no estado normal acompanha o horário real; ao disparar um cenário, salta para o horário do cenário e avança **1 minuto simulado por segundo real**, para a linha do tempo se desenrolar ao vivo.
- Cenários: **água** (relógio vai a 03:15; fluxo contínuo de 1,8 a 2,4 L/min; alerta emitido às 03:18; desperdício = minutos × 1,8 L, ex.: 24 min ≈ 43 L); **energia** (19:45; potência sobe de ~390 W para ~420 W, `deltaPercent` +8; aviso âmbar); **gás** (21:10; ppm sobe de ~3 para ~420 em cerca de 20 s; `sirenActive` true; crítico vermelho pulsante com vibração e faixa persistente até o usuário resolver); **normal** (restaura tudo). Estado normal: vazão `0,0 L/min` com pequenos usos curtos ocasionais, potência entre 250 e 450 W com variação suave, gás entre 0 e 6 ppm com sirene `armada`.
- Baselines por hora/dia devem alimentar os gráficos tracejados e as comparações.

## PWA E PÁGINA /baixar (importante)
- App **instalável**: `manifest.webmanifest` (name "NexoCasa", short_name "NexoCasa", `display: standalone`, `start_url: "/"`, `theme_color` e `background_color` `#0B1218`, `lang: pt-BR`), ícones PNG 192×192 e 512×512 (incluindo maskable) e `apple-touch-icon` 180×180 em `/public` (fundo `#0B1218`, casa em `#1FC8B0` com uma gota azul `#3B82F6`), meta tags `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style` e `apple-mobile-web-app-title`. Service worker com cache offline básico, registrado **apenas em produção e fora de iframes** (não registrar no preview do editor, para não quebrar o preview).
- Crie a rota **`/baixar`**: página de instalação, mobile-first, no estilo do app. Conteúdo: logo e título "Baixe o NexoCasa"; saudação opcional se existir `?nome=` na URL ("Obrigado pelo interesse, {nome}!"); botão principal **"Instalar app"** que usa o evento `beforeinstallprompt` (Android/Chrome/desktop); detecção de plataforma — no **iPhone/iPad (Safari)** mostre o passo a passo "Toque em Compartilhar → Adicionar à Tela de Início"; no **Android** sem prompt disponível, "Menu ⋮ → Instalar app / Adicionar à tela inicial"; se já estiver instalado (`display-mode: standalone`), mostre "App instalado ✓". Inclua um **QR code** (qrcode.react) apontando para `${origin}/baixar` com o texto "Abra no seu celular", botão "Copiar link" e botão secundário **"Abrir o app agora"** que leva a `/`. Sem bottom tab bar nessa página.

## QUALIDADE
- Nenhum erro de console. Teste mentalmente cada cenário, resolver alerta, "uso normal", pareamento, limites alterando a detecção, modo NexoCasa+ e a rota `/baixar`.
- Acessibilidade: rótulos aria, foco visível, contraste alto, alvos de toque ≥ 44px.
- Estados vazios, carregamento e erros tratados de forma elegante.
- Entregue o app **completo e pronto para demonstração**, abrindo diretamente no painel com dados vivos.

## Instalação e downloads

### Site publicado
O site definitivo está em **https://nexocasa-thlov.nexocasa-thlov.workers.dev** (Cloudflare Workers). O Lovable continua como editor, mas o domínio gratuito `*.lovable.app` responde `/sw.js` com 404; por isso o service worker, o cache offline e o prompt de instalação PWA só funcionam na URL da Cloudflare.

### PWA (celular e navegador)
A página `/baixar` mostra o passo a passo conforme a plataforma detectada, um QR code apontando para ela, o botão “Copiar link” e a saudação opcional via `?nome=`. O service worker é registrado apenas no site publicado, fora de prévias/iframes. Depois da primeira visita, as páginas já abertas ficam disponíveis offline.

### Aplicativo desktop
O diretório `electron/` contém um invólucro online do site publicado (não armazena dados localmente). Ele usa sandbox, `contextIsolation`, bloqueia permissões do navegador e abre links externos no navegador padrão. Defina `NEXOCASA_URL` para apontar para outro endereço sem recompilar.

```sh
cd electron
npm install
npm start          # abre o wrapper
npm run dist       # instalador para o sistema atual
```

Os artefatos ficam em `electron/release/`. O workflow `.github/workflows/desktop.yml` gera instaladores para Windows (NSIS), macOS (DMG, x64 e arm64) e Linux (AppImage e .deb) em cada tag `v*`. A release `v1.0.0` contém todos os instaladores, e a página `/baixar` traz links diretos para cada arquivo. Os binários **não são assinados**: Windows SmartScreen e macOS Gatekeeper podem exigir confirmação manual na primeira abertura (detalhes em `electron/LEIA-ME.txt`).

### Verificação local
Use Node 22 ou superior.

```sh
npm test            # 22 testes
npm run test:coverage
npm run lint
npm run build
```

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2dec6aff-acca-44ad-895e-df7593f075b8).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
