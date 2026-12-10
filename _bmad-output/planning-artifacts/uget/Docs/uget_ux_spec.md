15---
documentType: UX Design Specification
productName: uGet — O Aplicativo de Alerta de Benefícios
version: "1.5"
date: "2026-12-06"
prdReference: "./uget_prd.md"
designSystemReference: "../ugetds/index.html (ugetds v1.3)"
status: "v1.5 — Especificação Sincronizada com o MVP"
---

# Especificação de UX (UX Design Specification) — uGet

## 1. Visão & Princípios de Experiência (UX Principles)

O **uGet** é utilizado majoritariamente **em movimento (na rua, no shopping, no intervalo do almoço)** e em momentos rápidos de decisão de compra. Toda decisão de interface deve obedecer a 4 princípios inegociáveis:

1. **Pró-atividade sem Intrusão:** O alerta só aparece quando há valor real imediato (clube ativo + raio configurado + horário válido + fora do cooldown). Nunca parecer spam.
2. **Do Alerta à Ação em ≤ 2 Toques:** Tocar na notificação push abre diretamente a ficha do benefício com as ações principais (*Traçar Rota*, *Ligar*, *Usar Benefício / Carteirinha*) imediatamente acima da dobra.
3. **Legibilidade em Movimento (Clareza Revolut + Marca uGet):** Alto contraste (`#03223A` sobre `#FFFFFF`/`#F4F7FA`), selos de desconto em `uGet Berry (#9B246D)`, distâncias em `JetBrains Mono` (`120m`) e alvos de toque mínimos de `48×48px`.
4. **Controle Transparente de Privacidade:** O usuário enxerga claramente quais clubes estão ativos, qual o raio de busca e pode pausar alertas com 1 toque.

---

## 2. Arquitetura de Informação (Sitemap & Navegação)

### 2.1 App do Usuário (Mobile-First / PWA / iOS & Android)
Navegação principal via **Bottom Tab Bar** fixa (4 itens claros com ícones autorais `ugetds`):

```mermaid
flowchart TD
    Launch["Splash / Entrada"] --> Check{"Primeiro acesso?"}
    Check -- "Sim" --> Onb["Onboarding (3 Passos)\n1. Cadastro · 2. Clubes · 3. GPS & Push"]
    Check -- "Não" --> Home
    Onb --> Home

    subgraph Tabs["Bottom Navigation (4 Abas)"]
        Home["1. Explorar / Perto\n(Radar + Destaques + Próximos)"]
        Catalog["2. Benefícios\n(Catálogo + Busca + Filtros)"]
        Alerts["3. Alertas\n(Histórico de Push + Raio)"]
        Pass["4. Carteirinha\n(uGet Pass 3D + Clubes + Config)"]
    end

    Home --> Detail["Detalhe do Benefício & Parceiro\n(Deep Link de Push)"]
    Catalog --> Detail
    Alerts --> Detail
    Detail --> Action["Traçar Rota / Ligar / Site / Usar QR"]
    Action --> Survey["Micro-pesquisa Pós-Visita\n(Bottom Sheet 10s)"]
```

### 2.2 Portal Web B2B (Clubes, Associações & Parceiros — Desktop)
Sidebar lateral fixa com 4 áreas principais no MVP:
1. **Visão Geral (KPIs):** Alertas enviados, taxa de abertura, cliques em rota/telefone e NPS dos convênios.
2. **Benefícios & Convênios:** Criação, edição, vigência, regras e janelas de horário (ex.: almoço/jantar).
3. **Unidades & Geofences:** Mapa interativo para posicionar coordenadas (`lat/lon`) de cada loja/filial.
4. **Avaliações & Auditoria:** Feed de feedbacks pós-visita com alertas automáticos caso algum parceiro não honre o benefício.

---

## 3. Fluxos Críticos de Usuário

### 3.1 Fluxo 1 — Onboarding em < 60 Segundos (`US-01`)
Objetivo: Maximizar a taxa de ativação de GPS e Push (meta ≥ 70%) sem fricção.

1. **Tela de Boas-vindas (Mist `#DCE6EE` + Chevrons 45° + Logo `uGet`):**
   - Headline: *"Nunca mais perca um benefício por não saber que ele estava ao seu lado."*
   - CTA: **Criar conta rápida** (E-mail ou Login Social Google/Apple).
2. **Seleção de Clubes e Instituições (`RF-02`):**
   - Campo de busca instantânea + grid de chips/cards com logos (OAB, ABM, CROBA, Clubes, Programas locais).
   - Seleção múltipla com contador dinâmico no botão inferior: *"Continuar com 2 clubes"*.
3. **Priming Contextual de Permissões (`RF-03`):**
   - Antes do popup nativo do SO, exibe ilustração do **Radar uGet** explicando em 2 linhas:
     - *Localização:* "Só usamos para avisar quando você passar perto de um desconto."
     - *Notificações:* "Alertas limpos, no horário certo e sem spam."
   - Botão primário **Ativar Alertas Inteligentes** → dispara permissões nativas.
   - Link secundário **Agora não (usar só o catálogo)** → garante acesso imediato mesmo sem GPS.

### 3.2 Fluxo 2 — Ciclo do Alerta Inteligente (`US-02` + `US-03`)
```mermaid
sequenceDiagram
    participant U as Usuário (Na Rua)
    participant G as Motor Geofence (App/SO)
    participant B as Backend uGet
    participant P as Ficha do Benefício

    U->>G: Entra no raio configurado (ex: 250m)
    G->>B: Verifica clube ativo + horário válido + cooldown
    B-->>U: Dispara Push Inteligente ("Drogaria Vida · 25% OFF · 120m")
    U->>P: Toca na notificação (Deep Link < 1s)
    P-->>U: Exibe benefício, regras, Rota, Telefone e uGet Pass
    U->>P: Clica em "Traçar Rota" ou "Usar Benefício"
    Note over U,P: 2 horas depois (se houve intenção)
    B-->>U: Micro-pesquisa rápida: "O parceiro honrou o desconto?"
```

---

## 4. Anatomia da Notificação Inteligente (Push Copywriting)

A notificação push é a **principal interface do uGet**. Ela precisa ser compreendida em **menos de 2 segundos** na tela bloqueada:

| Elemento | Regra de UX / Copy | Exemplo Real |
| :--- | :--- | :--- |
| **Título (máx. 42 chars)** | `[Benefício em destaque] · [Nome do Parceiro]` | `25% OFF · Drogaria Vida` |
| **Corpo (máx. 95 chars)** | `[Clube/Convênio] a [Distância] de você. [Gatilho contextual]` | `Seu convênio OAB a 120m. Toque para ver rota e usar no caixa.` |
| **Horário (Gatilho Temporal)** | Restaurantes só notificam em janelas de refeição (`11:15–14:30` / `18:30–22:00`); farmácias/varejo no horário comercial. | Evita push de almoço às 23h |
| **Cooldown Anti-Fadiga** | Máx. 1 alerta por estabelecimento a cada 24h (ou 7 dias se ignorado 2x seguidas). | Previne desinstalação |
| **Ação ao Toque** | Deep link direto para `T03 — Detalhe do Benefício` (nunca abre apenas a home genérica). | Zero fricção |

---

## 5. Especificação Tela a Tela & Mapeamento para `ugetds`

### T01 — Explorar / Perto de Você (Home Principal)
- **Header compacto (Sticky):** Logo `uGet` à esquerda; pílula de status GPS (`● Raio: 500m · Salvador`) clicável para ajuste rápido à direita.
- **Busca Inteligente (`uget-input-wrap`):** Placeholder *"Buscar farmácia, restaurante, convênio..."* + botão inline `Perto` (`data-uget-icon="compass"`).
- **Mini-Radar Interativo (`uget-radar-box` compactado ou toggle Mapa/Lista):** Mostra visualmente quantos benefícios existem no raio atual (ex.: *"4 benefícios a menos de 500m"*).
- **Carrossel "Destaques Próximos" (Scroll horizontal):** Cards `uget-card-navy` (destaque VIP em Deep Navy) e `uget-card` brancos com `uget-flashlight`, exibindo:
  - Badge do Clube (`uget-badge-purple`) + Badge de Desconto (`uget-badge-berry uget-mono`, ex.: `25% OFF`)
  - Nome do Parceiro + Categoria
  - Rodapé com distância (`120m` com `pin-uget`) e status de funcionamento (`Aberto agora`).
- **Chips de Categorias:** Todos, Saúde, Gastronomia, Bem-Estar, Educação, Serviços, Varejo.

### T02 — Catálogo Completo de Benefícios (`RF-10`)
- Lista filtrável de **todos** os benefícios dos clubes do usuário (mesmo fora do raio atual).
- **Barra de Filtros (Bottom Sheet):** Filtrar por Clube/Associação, Categoria, Distância máxima e Ordenação (*Mais próximo*, *Maior desconto*, *Melhor avaliado*).
- **Toggle Lista / Mapa:** Alternância suave entre cards verticais e mapa com pins roxos (`#6B2F8F`) + clusterização.

### T03 — Detalhe do Benefício & Parceiro (`RF-09` — Destino do Deep Link)
- **Topo Visual:** Capa/banner do parceiro (ou gradiente `uget-gradient-navy` com chevrons sutis caso não haja foto) + botão Voltar e Favoritar (`data-uget-icon="heart"`).
- **Bloco Principal (Card elevado `radius: 28px`):**
  - Selo do desconto em destaque (`uget-badge-berry`, ex.: `25% OFF`) + selo do clube (`Convênio OAB`) + nota média (`★ 4.8`).
  - Nome do estabelecimento, endereço completo e distância atual (`120m · 2 min a pé`).
- **Barra de Ações Rápidas (3 botões pill/ícone lado a lado):**
  1. **Traçar Rota** (`compass`) → abre seletor nativo (Google Maps / Waze / Apple Maps).
  2. **Ligar / WhatsApp** → ação direta de contato.
  3. **Site / Redes** → abre link externo.
- **Descrição & Regras Claras:**
  - *O que está incluso* (bullet points escaneáveis).
  - *Como utilizar* (ex.: "Apresente seu uGet Pass no caixa antes do fechamento").
  - *Horários válidos* (ex.: Seg a Sex, 11h30 às 15h).
- **CTA Fixo Inferior (Sticky Bottom Bar):** Botão **1px Shimmer Beam (`uget-btn-beam`)** ou `uget-btn-brand`: **"Usar Benefício (Abrir Carteirinha)"**.

### T04 — Carteirinha Digital `uGet Pass` & Perfil (`US-03` + `US-04`)
- **Cartão Digital 3D (`uget-member-card` com `data-uget-tilt`):**
  - Estética Revolut Metal em Deep Navy + gradiente Purple/Berry + Chevrons 45°.
  - Exibe nome do titular, instituição selecionada, status `ATIVO` e ID/QR Code de validação (toque para ampliar QR com brilho máximo na tela).
- **Seletor de Clubes Ativos:** Lista de associações vinculadas com toggle liga/desliga e botão **+ Adicionar Clube**.
- **Controle de Alertas & Raio (`RF-04` / `RF-07`):**
  - Slider tátil de raio: `250m` · `500m` · `1 km` · `2 km` · `3 km`.
  - Toggle **Modo Não Perturbe** (com opção de agenda: ex. silenciar após 21h).
- **Central de Privacidade & LGPD (`RF-17` / `RNF-08`):**
  - Toggles granulares e independentes de consentimento (*Geolocalização para alertas*, *Notificações Push*, *Micro-pesquisas de qualidade*) exibindo data/hora do consentimento ativo.
  - Botão **Exportar meus dados (JSON)** (portabilidade LGPD) e **Excluir / Anonimizar minha conta** com modal de confirmação dupla explicando de forma clara que os dados pessoais serão anonimizados irreversivelmente.
  - Indicador discreto de saúde do Push (`Notificações Ativas · Dispositivo sincronizado`) com ação de **Reconectar alertas** caso o token do SO/navegador tenha sido revogado.

### T05 — Central de Alertas (`RF-11`)
- Lista cronológica (Hoje / Esta semana) dos alertas de proximidade recebidos, para o usuário resgatar uma oferta mesmo depois de passar pelo local.
- Cada item usa `uget-alert-geo` compacto com badge de distância, horário do alerta e ação direta para `T03`.

### T06 — Micro-pesquisa Pós-Visita (`RF-12` — Bottom Sheet)
- Disparada de forma gentil após uso/resgate (nunca interrompendo uma ação):
  1. *"A Drogaria Vida honrou o benefício de 25% OFF?"* → Botões pill **Sim, tudo certo** / **Tive problema**.
  2. *Avaliação rápida (1 a 5 estrelas)* + campo opcional curto.
  3. Se o usuário marcar **"Tive problema"**, exibe opções rápidas (*Desconto negado*, *Valor diferente*, *Estabelecimento fechado*) e envia alerta automático de auditoria para o Clube gestor no Portal B2B.

---

## 6. Mapeamento Direto para o Design System (`ugetds`)

| Elemento de UX | Classe / Token `ugetds` | Observação de Uso |
| :--- | :--- | :--- |
| **Fundo de Onboarding / Hero** | `--uget-mist (#DCE6EE)` + `.uget-chevron-surface` | Usar chevrons 45° e watermark do Pin `G` |
| **Fundo Geral das Telas** | `--uget-bg-canvas (#F4F7FA)` | Contraste limpo com cards brancos `#FFFFFF` |
| **CTA Principal de Alto Valor** | `.uget-btn-beam` ou `.uget-btn-brand` | Usar apenas 1 por tela (ex.: Ativar Alertas, Usar Benefício) |
| **Ação Secundária / Navegação** | `.uget-btn-navy` / `.uget-btn-soft` / `.uget-btn-outline` | Botões pill `9999px` com micro-scale `0.97` no toque |
| **Card de Benefício Padrão** | `.uget-card.uget-flashlight` | `border-radius: 28px`, padding `24–28px` |
| **Card de Benefício VIP / Destaque** | `.uget-card.uget-card-navy.uget-flashlight.is-dark` | Destaque para maiores descontos ou campanhas |
| **Selo de Desconto (`25% OFF`)** | `.uget-badge.uget-badge-berry.uget-mono` | Sempre em Berry `#9B246D` para escaneabilidade imediata |
| **Selo de Clube / Categoria** | `.uget-badge.uget-badge-purple` | Roxo suave `#F3ECF8` com texto `#4E1F6B` |
| **Carteirinha Digital** | `.uget-member-card` (`data-uget-tilt`) | Inclinação 3D suave no desktop/giroscópio |
| **Tabs (Navegação por Abas)** | `.uget-tabs`, `.uget-tab-list`, `.uget-tab`, `.uget-tab-panel` (`data-uget-tabs`) | Segmented Pill Revolut + revelação Gemini + ARIA e setas do teclado |
| **Menu Unificado de Conta e Produtos** | `.uget-account-menu`, `.uget-account-trigger`, `.uget-account-popover` (`account-menu.js`) | Popover alinhado à direita no header, responsivo (`calc(100vw - 24px)`), ARIA + `Esc` |
| **Notificação Flutuante / Toast** | `UgetDS.toast({ variant, ... })` / `UgetDS.geoNotify({...})` (`.uget-geo-toast`) | Variantes semânticas `success` (verde + check), `warning` (âmbar + alerta), `error` (vermelho + X) e `geo` (Deep Navy) |
| **Accordion Expansível** | `.uget-accordion`, `.uget-accordion-trigger`, `.uget-accordion-panel` (`data-uget-accordion`) | Inicialmente fechado ou aberto via `aria-expanded`, com rotação suave do chevron |
| **Modal & Dialog de Confirmação** | `.uget-modal-backdrop`, `.uget-modal-sheet`, `.uget-modal-body`, `.uget-modal-footer` | Cabeçalho Deep Navy, rolagem interna segura, fechamento via `Esc` e rodapé alinhado à direita |
| **Stepper Multi-Step** | `.uget-stepper`, `.uget-step-pill` (`.is-active`, `.is-done`) | Navegação entre etapas com indicador numérico e retorno clicável sem perda de estado |
| **Switch Toggle** | `.uget-switch`, `.uget-switch-track` | Controle booleano acessível (`role="switch"`) para privacidade e preferências |
| **Menu de Ações (3 Pontinhos)** | `.uget-kebab-btn` + `.uget-action-menu` (`UgetDS.openActionMenu`) | Gatilho circular `36×36px` com `more-vertical` e dropdown `position: fixed` (padrão único em Convênios, Clubes e Parceiros) |
| **Tooltip Info & Chips de Link** | `.uget-info-tip`, `.uget-chip-list`, `.uget-link-chip`, `UgetDS.createLinkImporter` | Tooltip acessível (`hover`/`focus`) e chips com quebra automática (`flex-wrap: wrap`) + botão `×` para links de convênios |
| **Ícones** | `[data-uget-icon="..."]` (`ugetds.js`) | **32 ícones SVG autorais** (`pin-uget`, `geo-radar`, `bell-smart`, `qr-redeem`, `plus`, `info`, `link`, `check-circle`, `alert-triangle`, `x-circle`, `more-vertical`, `edit`, `trash`, etc.) |

---

## 7. Estados de Interface (Edge Cases & Resiliência)

| Cenário | Comportamento de UX Esperado |
| :--- | :--- |
| **GPS Recusado ou Desativado** | Banner suave (`.uget-alert-geo`) no topo da Home explicando que os alertas automáticos estão pausados + botão **"Ativar GPS"**; o catálogo completo e a busca por cidade/bairro continuam 100% utilizáveis. |
| **Nenhum Benefício no Raio Atual** | Empty state amigável com ícone `geo-radar`: *"Nenhum parceiro a 250m daqui"* + botão rápido **"Ampliar raio para 1 km"** e lista dos 3 benefícios mais próximos da cidade. |
| **Nenhum Clube Selecionado** | Card de boas-vindas convidando a escolher pelo menos 1 associação/clube para destravar ofertas. |
| **Carregamento (Loading)** | Skeleton screens com bordas arredondadas (`20px–28px`) preservando a geometria exata dos cards (zero layout shift). |
| **Modo Offline (Sem Internet)** | Exibe último catálogo em cache + **Carteirinha `uGet Pass` acessível offline** para não deixar o usuário na mão no caixa! |
| **Token de Push Expirado / Permissão Revogada** | Renovação silenciosa em segundo plano (`RF-18`); caso a permissão tenha sido revogada nas configurações do SO, exibe um banner discreto na aba Alertas com atalho de 1 toque para reativar sem interromper a navegação. |
| **Acesso Restrito / Sessão Expirada (RBAC)** | Redirecionamento seguro para reautenticação silenciosa (refresh token) ou tela de login com aviso claro, sem expor dados sensíveis em tela nem detalhes técnicos de erro. |

---

## 8. Acessibilidade & Motion Responsável

- **Contraste:** Todos os pares texto/fundo do `ugetds` atendem **WCAG 2.1 AA** (≥ 4.5:1). Nunca usar texto cinza claro sobre `#DCE6EE`.
- **Áreas de Toque:** Mínimo de `44×44px` (padrão `48px` nos botões pill `.uget-btn`).
- **Movimento Reduzido:** Todas as animações (`.uget-animate-on-scroll`, `.uget-radar-ring`, `.uget-btn-beam-orbit`, `.uget-marquee-track`) respeitam automaticamente `@media (prefers-reduced-motion: reduce)`.
- **Responsividade:** Mobile-first (`360px–430px` com Bottom Tab Bar) escalando para Tablet/Desktop (`≥ 1024px` com Header fixo + grid de 2–3 colunas no catálogo e layout split no Portal B2B).

---

## 9. Atualizações de UX & Arquitetura de Interface (v1.2–v1.4)

### 9.1. Menu Unificado de Conta e Produtos (Header Global)
Substitui botões soltos de troca de produto e o botão "Sair" avulso no `<header class="uget-header">` das três interfaces (`app_beneficiarios.html`, `portal_clubes_parceiros.html`, `portal_cadastro_admin.html`):
- **Estado Autenticado:** pill com avatar circular (iniciais), nome curto (oculto `< 640px`) e chevron. Abre popover com:
  1. **Identidade:** avatar, nome, e-mail e badge de papel + instituição (`Gestor de Clube · OAB-BA`, `Parceiro · Drogaria Vida`, `Super Admin · uGet`, `Beneficiário`).
  2. **Minha Conta:** modais dedicados para **Meus dados** (nome/telefone editáveis; e-mail somente leitura), **Dados do clube / parceiro** (ou atalho **Meus clubes** no App do Beneficiário), **Alterar senha** (com validação de força mínima) e **Privacidade e dados**.
  3. **Produtos uGet:** lista os 3 produtos com ícone, título, subtítulo curto e selo `Atual` no produto ativo (com suporte a filtro por papel em produção).
  4. **Rodapé:** link **Manual de uso** (`uget_manual_uso.html` em nova aba) + divisor + **Sair** em destaque sutil de encerramento.
- **Estado Não Autenticado (telas de login):** botão discreto com ícone de grade + `Produtos`, exibindo apenas a lista de produtos e o link para o Manual de uso.
- **Acessibilidade:** `aria-haspopup="menu"`, `aria-expanded`, `role="menu"`, `role="menuitem"`, fechamento via clique externo ou tecla `Esc` (restaurando o foco ao gatilho).

### 9.2. Login Progressivo no Portal de Clubes e Parceiros
- Na tela de acesso de `portal_clubes_parceiros.html`, o usuário vê primeiro a orientação *"Selecione um clube ou parceiro para fazer login."* seguida do select **"Clubes e parceiros"** (agrupado entre *Clubes e Associações* e *Estabelecimentos Parceiros* e sincronizado com a Central de Cadastros).
- Os campos **E-mail corporativo**, **Senha** e o botão **Entrar no Portal** aparecem progressivamente abaixo do select apenas após a escolha de uma instituição.

### 9.3. Central de Cadastros (`portal_cadastro_admin.html`)
- Nova interface administrativa vestida 100% com `ugetds` e organizada em 2 abas oficiais (`.uget-tabs`): **Clubes e Associações** e **Estabelecimentos Parceiros**, com KPIs no topo, cadastro com criação opcional do acesso do gestor e tabela de ativação/pausa imediata.

### 9.4. Diretriz de UX Writing (Linguagem Simples e Acolhedora)
- **Regra obrigatória de microcopy:** não exibir códigos internos de requisitos/telas (`RN-01`, `T03`, `RF-06`) nem siglas técnicas (`RBAC`, `OWASP`, `PII`, `HMAC`, `DND`, `B2B`, `LGPD Art. 18`) em rótulos voltados ao usuário final.
- **Substituições padrão adotadas:** *"seus dados estão protegidos"*, *"segurança reforçada"*, *"benefício corporativo"*, *"acesso por perfil"*, *"alertas e privacidade"*, *"carteirinha pronta sem internet"* e *"horário de silêncio"*.

### 9.5. Fluxo Multi-Step de Convênios com Beneficiários (`portal_clubes_parceiros.html`)
- **Ação principal na listagem:** no cabeçalho de *"Seus Convênios Cadastrados"*, ao lado do contador de itens, fica o botão primário **`Criar novo convênio`** (com ícone `plus` `+`). O antigo formulário inline foi removido, equilibrando o card *"Validar uGet Pass do Cliente"* em largura total.
- **Modal Multi-Step (2 etapas com `.uget-stepper`):**
  1. **Step 1 — Dados do Convênio:** Clube (filtrado por tenant para `CLUB_MANAGER`), Parceiro (filtrado para `PARTNER_MANAGER`), Título da Oferta, Desconto e Regras de Uso. Rodapé com **Cancelar** e **Prosseguir** (com validação antes de avançar).
  2. **Step 2 — Cadastro de Beneficiários:** permite voltar ao Step 1 clicando no indicador do passo 1 sem perder dados. Contém:
     - **Accordion inicialmente fechado** com rótulo **"Novo beneficiário"** (`.uget-accordion`), expandindo os campos *Nome completo*, *Data de nascimento*, *CPF* (máscara `000.000.000-00`), *Endereço*, *Telefone* (máscara), *E-mail* e *Senha* (obrigatória na criação; opcional na edição) + botão **"Salvar beneficiário"**.
     - **Lista de beneficiários adicionados** (*Nome*, *Telefone*, *E-mail*, *Data de cadastro* e *Ações*):
       - **Editar:** abre o accordion preenchido, exibe **Data de cadastro** em modo somente leitura e troca a ação por **Cancelar** e **Salvar**.
       - **Excluir:** abre dialog de confirmação sobreposto com a mensagem `"Deseja seguir com a exclusão deste beneficiário?"` e botões **Não** / **Sim**.
     - Rodapé com **Cancelar** e **Salvar convênio** (ou **Salvar alterações** no modo edição).
- **Feedback de Conclusão:** fecha o modal, atualiza a tabela e KPIs imediatamente e exibe o **toast verde com ícone de check** (`UgetDS.toast({ variant: 'success' })`): **`"Convênio adicionado com sucesso"`**.

### 9.6. Menu de Ações (3 Pontinhos) na Tabela de Convênios
- Substitui botões soltos por linha por um menu contextual `.uget-kebab-btn` (`...`) alinhado à direita em cada convênio cadastrado, com fechamento ao clicar fora ou pressionar `Esc`:
  - **Pausar / Reativar:** alterna o status imediatamente com feedback por toast semântico (`warning` ao pausar, `success` ao reativar).
  - **Editar:** reabre o modal multi-step preenchido com os dados do convênio e os beneficiários vinculados.
  - **Excluir:** solicita confirmação via dialog sobreposto e remove permanentemente o convênio.

### 9.7. Evolução do `ugetds` v1.1–v1.2 (Feedback Semântico & Novos Componentes)
- **Toasts Semânticos:** suporte nativo a `success` (verde + `check-circle`), `warning` (âmbar + `alert-triangle`), `error` (vermelho + `x-circle`) e `geo` (Deep Navy) via `UgetDS.toast(...)`.
- **Menu Dropdown de Ações Oficial (`UgetDS.openActionMenu`):** componente centralizado (`.uget-kebab-btn` + `.uget-action-menu` com `.uget-menu-item`, `.uget-menu-divider` e `.is-danger`) aplicado de forma idêntica nas listagens de **Convênios**, **Clubes e Associações** e **Parceiros**.
- **Componentes & Ícones:** promoção de **Accordion**, **Modal**, **Stepper**, **Switch** e **Menu de Ações 3 pontinhos** para o core do `ugetds`, além da expansão da iconografia autoral para **30 ícones SVG** documentados e copiáveis em [ugetds/index.html](../ugetds/index.html).

### 9.8. Padronização das Listagens Administrativas (`portal_cadastro_admin.html`)
- **Estrutura uniforme nas 3 listagens do ecossistema:** tabelas em 100% da largura do card, cabeçalho com **título + badge contador (`X item` / `X itens`) à esquerda** e **botão primário `uget-btn-brand` com ícone `+` à direita**:
  - Convênios: *Seus Convênios Cadastrados* + **`+ Criar novo convênio`**
  - Clubes: *Clubes e Associações cadastradas* + **`+ Adicionar novo Clube ou associação`**
  - Parceiros: *Parceiros cadastrados* + **`+ Adicionar novo parceiro`**
- **Modais de Cadastro/Edição & Confirmação:** formulários de Clube e Parceiro migrados para modais `ugetds` (`.uget-modal-backdrop` / `.uget-modal-sheet`) com toasts verdes de sucesso (`"Clube ou associado salvo com sucesso"` e `"Parceiro salvo com sucesso"`), menu de ações 3 pontinhos (`Editar`, `Pausar`/`Reativar`, divisor e `Excluir`) e dialog de confirmação sobreposto (`Não` / `Sim`).

### 9.9. Tela de Login & Cadastro no App de Conveniados (`app_beneficiarios.html`)
- **Entrada unificada nas 3 interfaces:** o App do Beneficiário agora inicia na tela de autenticação `#appAuthView` (padrão Mist + Chevrons 45° do `ugetds`), mantendo o topo limpo (apenas logo + botão `Produtos` no Menu Unificado) até o login.
- **Alternância Entrar / Criar conta:** segmented pill permitindo acesso com conta existente (incluindo beneficiários cadastrados pelo clube ou conta demo `associado@uget.app`) ou criação rápida de conta.
- **Transição e Logout:** após autenticação, libera os controles de localização/GPS no header, exibe o app completo (`#appMainShell`) com o titular sincronizado no `uGet Pass 3D` e permite retorno limpo à tela de login ao clicar em **Sair**.

### 9.10. Importação Automática de Convênios via Link (IA) — `ugetds v1.3`
- **Componente Reutilizável (`UgetDS.createLinkImporter`):**
  - **Modo Accordion (Central de Cadastros — Modal de Clube):** inicialmente fechado com rótulo **"Adicionar via link"** e ícone `info` exibindo o tooltip *"Adicione convênios e promoções automaticamente inserindo apenas o link da página de promoções de onde você deseja extraí-los. OBS: você só pode adicionar os convênios referentes ao seu clube ou associação."*
  - **Campos:** URL (`https://...`), **Apelido do link** (com ícone `info` *"Dê um apelido para o seu link. Ex.: Nossos parceiros"*) e botão **Adicionar** (valida URL, impede duplicidade e limpa os inputs).
  - **Chips em linha com quebra automática:** `.uget-chip-list` (`flex-wrap: wrap; gap: 8px`) exibindo cada link como `.uget-link-chip` com apelido, URL completa no `title` e botão `×` acessível.
- **Modo Modal (Portal de Clubes e Parceiros):** botão **"Adicionar via link"** (`.uget-btn-outline`) ao lado de **"+ Criar novo convênio"** abre `#clubLinksModal` já preenchido com os links da Central de Cadastros. Ao clicar em **Salvar e sincronizar links**, absorve novos convênios e exibe toast verde (`success`).
- **Identificação de Origem na Tabela:** convênios extraídos exibem o selo discreto `.uget-link-origin-badge` com o apelido do link e são gerenciáveis normalmente pelo menu `⋮`.

---

## 10. Checklist de Entrega do MVP
- [x] PRD aprovado e atualizado ([uget_prd.md](./uget_prd.md))
- [x] Design System `ugetds` v1.3 validado com Toasts Semânticos, Menu Dropdown de Ações, Accordion, Modal, Stepper, Switch, Tooltip Info, Link Chips (`UgetDS.createLinkImporter`), Tabs, Menu Unificado e 32 ícones SVG ([ugetds](../ugetds/index.html))
- [x] Arquitetura de informação, fluxos, telas, estados e diretrizes de UX Writing especificados (`uget_ux_spec.md`)
- [x] MVP completo implementado (Módulos 1 a 7 + Importação via Link + Persistência em disco/localStorage + Manual Interativo [uget_manual_uso.html](./uget_manual_uso.html) + 42/42 testes E2E passando).
