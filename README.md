# Mês de Boa — Planejamento financeiro

Versão **0.7.4**: nova identidade Mês de Boa, com símbolo M fluido e ajustes de cores nos temas claro e escuro. O domínio continua https://dashboard-financeiro-liart.vercel.app/. Consulte as [notas da entrega e validações](RELEASE-0.7.4.md). O pacote Android e a publicação na Google Play são etapas distintas.

Um painel completo, interativo e extremamente polido para controle financeiro pessoal. Projetado com foco em usabilidade de alto nível, este dashboard permite planejar metas de economia, acompanhar receitas/gastos e monitorar despesas reais versus o planejado em tempo real. Ele implementa uma lógica financeira inteligente que preserva os objetivos de poupança programada mesmo com variações de receita.

O [roadmap do projeto](ROADMAP.md) reúne o que já está implementado e as próximas metas: integração com bancos brasileiros, tutoriais, nome e divulgação.

A [preparação para a Google Play (Sprint 5)](PLAY-STORE.md) inclui candidato Android 0.5.1 assinado e instalado separadamente, com Firebase Google de distribuição configurado. Por decisão do titular, o Firebase permanece no plano Spark gratuito e a exclusão usa [atendimento por e-mail](EXCLUSAO-ATENDIMENTO.md); Cloud Functions não foram ativadas. A versão de teste existente e seus dados foram preservados. Cadastro Play, links públicos HTTPS, validação administrativa do atendimento e assinatura/teste pela loja continuam pendentes; o candidato ainda não está liberado para produção.

O Mês de Boa também pode ser instalado pelo navegador. **Configurações → Aplicativo** reúne instalação, instruções para iPhone/Android/computador e atualizações. Consulte [PWA.md](PWA.md) para funcionamento offline, dados locais e validação. A conta Google e o banco Firebase são compartilhados com a versão web.

O [aplicativo Android com Capacitor](ANDROID.md) tem compilação separada, login Google na mesma conta do site, cópia local interna, consulta da conta sem internet após carregá-la e backups por arquivo/compartilhamento. Na versão de teste 0.4.0, restaurar um backup exige confirmação e altera somente a cópia local. A versão 0.4.0 foi validada no Moto G75 5G/Android 16, incluindo arquivos, persistência e retomada offline/reconexão; as alterações ainda não foram publicadas.

A versão Android local **0.6.1** acrescenta [proteção opcional por biometria ou bloqueio do celular](BIOMETRIA.md), em **Configurações → Privacidade → Proteção no celular**. Com a opção ativa, a confirmação aparece diretamente ao bloquear o app; cancelar mantém o conteúdo protegido. O usuário confirmou a abertura direta e seus dados no aparelho. O navegador continua usando o fluxo web.

Os [vencimentos e lembretes](LEMBRETES.md) incluem boleto/Pix com prazo, fechamento e vencimento por cartão, cartão principal para a virada e avisos no sino 3 dias antes e no dia do vencimento, sem bloco de pendências na página principal. A leitura dos avisos visíveis é automática; as notificações Android são opcionais e usam os mesmos dois momentos. Dados e backups anteriores permanecem compatíveis; registros antigos não recebem datas inventadas.

A **Central de tutoriais** está em `/#/tutoriais`, com acesso pelo link **Tutoriais** no rodapé e em **Configurações → Ajuda e contato**. Inclui sete guias em texto, busca e filtros por assunto. Os espaços para vídeos do YouTube estão preparados; confira [como adicionar os vídeos](TUTORIAIS.md) depois de gravar.

O painel recomenda um passeio guiado no primeiro acesso de cada conta/uso local neste navegador. São cinco passos sobre mês, entradas, despesas, resumo e lançamentos, sem criar transações. Concluir ou dispensar evita repetir a recomendação; **Ajuda e contato → Refazer passeio** permite rever. O logo e o nome Mês de Boa retornam à Visão geral.

---

## 🎨 Interface Sereno

* **Três visões**: **Visão geral** reúne resumo mensal, planejamento, gastos e limites, distribuição por categoria e histórico do ano. **Lançamentos do mês** mantém busca, filtros, pagamento individual e quitação de faturas por cartão e competência. **Visão do ano** permite escolher o ano e abrir os lançamentos de um mês pela tabela.
* **Aparência**: em **Configurações → Aparência**, escolha Claro, Escuro ou Automático. Sem uma preferência salva, o padrão é Automático: acompanha o tema do sistema e suas mudanças durante o uso. Escolhas existentes de Claro ou Escuro são preservadas. O tema escuro usa azul mineral (`#0d141c`/`#151e29`). A escolha só é persistida quando as preferências opcionais forem autorizadas.
* **Tipografia local**: Manrope é servida pelo próprio aplicativo em `public/fonts/`, com licença SIL OFL incluída. Não há requisição ao Google Fonts na navegação.
* **Cadastro em formulário**: os botões **Adicionar entrada** e **Adicionar despesa** abrem os formulários completos em uma janela, incluindo recorrência, parcelamento e cartões. Os filtros dos lançamentos são preservados ao alternar as visões.
* **Cores dos gráficos**: categorias usam cores vivas e estáveis nos dois temas. Passar o mouse ou tocar nas fatias da pizza mostra categoria, valor e percentual, sem desbotar as demais fatias. A lista fica disponível pelo botão abaixo do gráfico, com valor e percentual em colunas separadas.
* **Entrada dos gráficos**: as barras crescem, a pizza se forma e o histórico é revelado da esquerda para a direita ao carregar os dados. A visão anual também anima sua primeira exibição. As animações são curtas, não reiniciam ao consultar valores e respeitam a preferência de movimento reduzido do dispositivo.

---

## 🚀 Funcionalidades Principais

### 1. 📂 Gerenciamento Geral de Lançamentos (Despesas e Receitas)
* **Saídas (Gastos)**: Permite cadastrar despesas especificando descrição, categoria (Alimentação, Transporte, Lazer, etc.), valor, data e método de pagamento.
* **Entradas (Rendimentos)**: Permite o registro detalhado de múltiplas fontes de entradas financeiras reais no mês.
* **Parcelamento Automático**: Ao lançar despesas parceladas, o sistema propaga automaticamente as parcelas subsequentes pelos meses seguintes.
* **Aviso de Exclusão Inteligente**: Ao tentar excluir uma despesa associada a um parcelamento, um modal de aviso dinâmico alerta sobre a remoção automática e permanente de todas as parcelas associadas àquela compra.

### 2. 🧠 Lógica de Orçamento Inteligente (A Regra da Poupança Ideal)
* **Meta para guardar**: O percentual configurado é aplicado às entradas reais registradas no mês. Sem entradas, a meta é zero.
* **Limite mensal**: Entradas reais menos a meta para guardar. A margem é esse limite menos as despesas lançadas, incluindo pendentes. O cálculo usa centavos e não desconta parcelas futuras novamente.
* **KPI Cards Interativos**:
  * **Saldo Geral**: O balanço real do mês (Receitas Totais - Gastos Reais).
  * **Resumo único**: Entradas, despesas e saldo, com meta, limite, margem e parcelas futuras em tamanho menor na mesma faixa. O ícone de informação explica os cálculos.
  * **Controle de Teto**: Exibe se há margem restante ou se o orçamento estourou de forma automatizada e adaptável ao saldo flexível.

### 3. 🍩 Gráfico de pizza interativo e Orçamento por Categorias
* **Donut interativo de Alta Resolução**: Exibe a distribuição exata dos gastos em gráficos pizza/donut aumentados e otimizados, exibindo detalhes visuais e proporções percentuais ao passar o cursor sobre as fatias.
* **Legendas Legíveis**: Legendas com fonte ampliada e legível, facilitando a identificação imediata das maiores categorias de consumo.
* **Visualização alternativa**: alterna entre pizza e lista de valores e percentuais. O gráfico **Gastos e limites** usa colunas verticais: cada categoria tem seu próprio limite como referência de 100%. A coluna preenche até 100%; excessos são destacados com o percentual completo. A partir de 200% do teto, a barra e o percentual usam vermelho mais forte, também na edição de limites. Categorias sem limite ficam identificadas, e os valores em reais aparecem ao consultar a coluna.
* **Gráfico compacto e telas grandes**: as colunas são finas, com nomes inclinados e percentuais acima. Em computadores, 10 a 14 categorias cabem sem rolagem; listas maiores mantêm a rolagem quando necessária. A partir de 1600 px de largura, o painel, cabeçalho e rodapé ficam centralizados e limitados a 65% da tela, incluindo monitores Quad HD e 4K.
* **Categorias personalizadas**: as categorias dos lançamentos e os limites já salvos formam uma lista compartilhada pelo comparativo, pela edição de limites e pelos formulários. Com limite zerado e sem gastos, a categoria aparece como **Sem limite**. Qualquer gasto positivo com limite zerado preenche a barra em vermelho e mostra **>100%** como indicação de limite excedido, sem dividir por zero. Defina um teto em **Ajustar limites** para calcular o percentual real. Categorias antigas continuam disponíveis em outros meses, com suas cores consistentes entre pizza, lançamentos e resumo anual.
* **Arquivar categorias**: em **Ajustar limites**, o botão de arquivo retira categorias personalizadas das opções para novos lançamentos e dos tetos ativos. A alteração só é aplicada ao salvar. Despesas existentes, incluindo parcelas e recorrências futuras já cadastradas, mantêm sua categoria, seus valores e datas. Gráficos e filtros continuam mostrando os gastos históricos. A aba **Arquivadas** permite restaurar uma categoria e seu limite anterior. O estado é preservado no navegador, na sincronização do perfil e nos backups. As categorias padrão permanecem disponíveis.

### 4. 📈 Gráficos de Evolução e Históricos
* **Histórico de gastos no ano**: mostra o total lançado em cada um dos 12 meses do ano selecionado, incluindo meses sem despesas. O valor aparece diretamente junto ao ponto, ao passar o mouse, tocar ou usar as setas do teclado. O gráfico mantém 190 px de altura e não soma anos diferentes.
* **Histórico de Entrada x Saída**: Gráficos de barra que traçam a comparação geral mês a mês para análises de tendências financeiras a longo prazo.

---

## 🔐 Armazenamento local e conta Google

* **Modo local**: os dados financeiros ficam neste navegador e podem ser usados sem uma conta Google.
* **Modo nuvem**: ao entrar com Google, o aplicativo carrega os dados associados à conta. Um perfil novo começa com as configurações padrão, sem importar os dados do navegador automaticamente.
* **Transferência manual**: para copiar os dados locais para a conta conectada, abra **Configurações → Dados e backups → Enviar dados do navegador**. Confirme a conta de destino antes do envio. Dados existentes na nuvem podem ser substituídos; a cópia local é mantida.
* **Ao sair da conta**: o aplicativo volta ao modo local e carrega os dados deste navegador.

### Topo compacto e preferências

O topo reúne a navegação mensal, o botão de ocultar valores, as configurações e o perfil. O perfil abre um cartão compacto para conectar ou sair da conta, com atalhos para os dados, backups e privacidade. As configurações abrem em uma janela sobre o dashboard, com fundo escurecido, rolagem interna e ações fixas. Feche pelo X, pela tecla Esc ou pelo fundo para voltar à mesma posição da página. A janela organiza orçamento e cartões, dados e backups, privacidade, aparência e ajuda, sem repetir as ações de login. A opção **Apagar cópia local** exige confirmação e limpa somente os dados financeiros deste navegador, preservando a sessão, as preferências e os dados da nuvem.

Ao ocultar valores, os gráficos continuam nítidos e interativos, com categorias, meses e percentuais visíveis. Os valores monetários, inclusive os detalhes ao passar o mouse, são substituídos por asteriscos (****); a escala numérica dos gráficos fica oculta. Campos de valor são revelados durante a edição. Essa opção altera somente a apresentação na tela.

Os dados de atendimento são configurados em `src/config/appContact.ts`; o canal de email só aparece quando um contato for definido. A exclusão da conta e dos dados da nuvem ainda não está implementada.

### Lançamentos mensais recorrentes

No cadastro de despesas, escolha **Único**, **Parcelado** ou **Recorrente mensal**. Nos rendimentos, escolha **Único** ou **Recorrente mensal**. A recorrência repete o valor inteiro a cada mês, sem dividi-lo em parcelas.

Informe a duração de 1 a 120 meses, incluindo o primeiro lançamento, ou use os atalhos de 3, 6, 12 meses e **Até dezembro**. O formulário mostra a quantidade, o valor mensal e o período antes de salvar. Despesas recorrentes começam como não pagas; em meses sem o dia escolhido, o lançamento usa o último dia do mês.

Ao editar ou excluir um lançamento mensal, escolha **Somente este mês** ou **Este mês e os próximos**. A identificação da série preserva os registros anteriores, o status de pagamento de cada mês e a separação entre séries com nomes iguais. Os dados da série também são mantidos ao exportar/importar backups e no envio manual para a nuvem.

Para verificar: `npm test`, `npm run lint` e `npm run build`. As regras em `firestore.rules` incluem a validação dos campos de recorrência e devem acompanhar a implantação das regras do projeto Firebase.

---

## 🛠️ Tecnologias Utilizadas

* **React 18+ & Vite** — Ferramental moderno e compilação rápida para desenvolvimento web.
* **TypeScript** — Tipagem estática rígida garantindo consistência e segurança contra bugs comuns.
* **Tailwind CSS** — Estilização robusta focada em classes utilitárias e design responsivo nativo.
* **Recharts & D3** — Biblioteca modular instalada para plotagem de gráficos de área, barras e donuts interativos.
* **Lucide React** — Conjunto elegante de ícones para interfaces profissionais.
* **Motion (Framer Motion)** — Micro-animações e transições no DOM.

---

## 📥 Instalação e Execução Local

```bash
# 1. Clone o repositório para o seu ambiente local
git clone https://github.com/seu-usuario/seu-repositorio.git

# 2. Navegue até a pasta do projeto
cd seu-repositorio

# 3. Instale as dependências externas do arquivo package.json
npm install

# 4. Inicie o servidor de desenvolvimento local
npm run dev

# 5. Para compilar a aplicação para produção
npm run build
```

---

## 📝 Resumo dos Ajustes Visuais Recentes
1. **Otimização do Gráfico Pizza**: O diâmetro do donut e da fiação do gráfico pizza foi aumentado, enquanto o label descritivo central foi reposicionado para maior harmonia espacial.
2. **Qualidade Textual**: Aumentado o tamanho da fonte da legenda de proporções em aproximadamente 50%, proporcionando excelente leitura mesmo à distância.
3. **Casamento de Layout e Bento-Grid**: A altura dos cards foi calibrada em conjunto (`h-[569px]` e `h-[235px]`) para que o gráfico pizza de categorias e os gráficos temporais se alinhem perfeitamente na grade horizontal, evitando estouros indesejados e mantendo o contorno retangular limpo.
4. **Precisão dos cálculos**: Meta e limite mensal usam exclusivamente as entradas reais, com arredondamento em centavos. A renda planejada deixou as telas e os cálculos; campos de backups antigos são preservados somente por compatibilidade.

### Demonstração local com dados fictícios

Com o servidor de desenvolvimento aberto, acesse `http://127.0.0.1:3000/?demo=2026` para visualizar despesas, receitas, cartões e orçamentos de janeiro a dezembro. Essa demonstração só funciona em desenvolvimento: não inicializa o Firebase e mantém as alterações apenas na memória, sem substituir os dados salvos no navegador. Atualizar a página restaura os exemplos; o link **Voltar aos meus dados** abre o uso normal.

### Gráfico da visão geral

O Sankey é o padrão também no uso normal e no build de produção. No cabeçalho do próprio gráfico, use **Fluxo** ou **Pizza e limites** para alternar sem sair da visão geral. Os dois modos compartilham um único painel e cabeçalho: seletor e **Ajustar limites** mantêm a posição ao trocar. Pizza e barras aparecem lado a lado no computador e empilhadas no celular. A mesma escolha está em **Configurações → Aparência → Gráfico da visão geral**, sincronizada com o seletor do painel. A escolha não altera lançamentos, metas ou dados da conta. Ela é lembrada neste navegador somente com autorização das preferências opcionais; ao revogar, o registro é removido. Na demonstração, permanece apenas em memória.

O fluxo mostra **Entradas → Despesas / Guardar e investir → Categorias das despesas**. Toda diferença positiva entre entradas e despesas é uma projeção para guardar e investir, sem registrar um aporte nem descontar a meta duas vezes. Quando faltam entradas, **Falta cobrir** mostra a diferença sem aumentar a renda. Percentuais dos destinos usam entradas como base; categorias usam o total das despesas. O teto de cada categoria é independente do limite mensal e aparece nos detalhes, acessíveis por mouse, teclado ou toque. **Ajustar limites** permanece no gráfico.

Valores seguem a opção de privacidade. No celular, o fluxo principal aparece acima do detalhamento por categoria, sem rolagem horizontal. A alternativa Pizza mantém as barras e a distribuição anteriores. Esta entrega não inclui simulação de planos, publicidade, cobrança, cupons ou o piloto bancário.

### Cookies e armazenamento

O aviso inicial oferece rejeição dos opcionais, aceite e personalização, sem bloquear o planejamento nem considerar a navegação como consentimento. Os opcionais começam desativados. A área **Privacidade → Gerenciar escolhas** e o link **Cookies e preferências** no rodapé permitem rever ou revogar a decisão.

A categoria opcional controla somente `app-theme`, `overview-chart` e `hide-mobile-budgets`. Sem autorização válida, essas preferências funcionam durante a visita, sem leitura ou gravação persistente. A revogação remove apenas essas chaves e é respeitada pelas demais abas. O planejamento financeiro, a sessão, o modo local/nuvem e a escolha de ocultar valores não são apagados.

A decisão é registrada localmente em `financas10-cookie-choice`, com finalidade, origem da escolha, versão do aviso, data e validade de 180 dias (prazo adotado pelo aplicativo, não prazo legal obrigatório). Mudanças de finalidades devem atualizar `COOKIE_POLICY_VERSION` e exigir nova escolha. A demonstração mantém as decisões apenas em memória. O aplicativo não inclui ferramentas de publicidade ou análise de audiência; novas integrações precisam de avaliação e bloqueio efetivo antes de qualquer consentimento aplicável.

A implementação usa como referência o [Guia de Cookies da ANPD](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia_orientativo_cookies_e_protecao_de_dados_pessoais). O aviso não substitui a definição das bases legais do tratamento, a identificação do responsável, o atendimento aos titulares ou as demais medidas de adequação à LGPD.
