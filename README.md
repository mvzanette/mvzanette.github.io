# Marcos Zanette — Engenharia Mecânica

Site institucional estático (HTML + CSS + JS, sem servidor) para captação de clientes: laudo NR-12 de equipamentos móveis, gestão e eletrificação de frotas, manutenção industrial, laudos NR-13, PMOC e ART. O formulário de proposta chega por e-mail.

Custo: **R$ 0** (hospedagem no GitHub Pages; formulário gravado no Supabase, com aviso por e-mail pelo Resend, ambos gratuitos).

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `config.js` | **Dados de contato** (e-mail, WhatsApp, CREA). Edite só este arquivo para trocar contatos. |
| `ferramentas/gerar_site.py` | **Todos os textos das páginas.** Gera os arquivos `.html` (ver "Alterar textos"). |
| `index.html`, `projetos.html`, `laudo-nr12.html`, `laudo-nr13.html`, `pmoc.html`, `obrigado.html`, `politica-de-privacidade.html` | Páginas geradas pelo script acima. Não edite à mão. |
| `tos-mecanica.js` | Tabela de Obras e Serviços (TOS) do CREA, área 16 (Mecânica), usada no formulário. |
| `styles.css` | Visual do site (fundo branco, grafite e amarelo industrial). |
| `main.js` | Menu do celular e formulário. Não precisa mexer. |
| `img/` | Fotos do site (ver "Fotos"). |
| `area-restrita.html`, `area/` | **Área restrita**: login, início com os módulos (Profissional e Pessoal), usuários e permissões (ver seção própria abaixo). |
| `supabase/schema.sql` | Estrutura do banco de dados da área restrita. |
| `ferramentas/alertas-art.mjs`, `.github/workflows/alertas-art.yml` | Rotina diária que envia por e-mail os alertas de ART, os prazos das demandas e os recebimentos em atraso. |
| `ferramentas/versionar_area.py` | Põe a versão nos endereços dos arquivos da área restrita (rode depois de alterar a área; ver "Testes locais"). |

## Fotos

Enquanto uma foto não existir, o site mostra um espaço reservado com um ícone. Para colocar a foto, salve o arquivo **com o nome exato abaixo** na pasta indicada. Uma mesma foto pode ser usada em mais de um lugar (basta copiar com outro nome).

| Arquivo | Onde aparece | Formato ideal |
| --- | --- | --- |
| `img/hero.jpg` | Faixa do topo da página inicial, à direita (o texto fica sobre o fundo preto, à esquerda) | Horizontal, 1600 px ou mais |
| `img/perfil.jpg` | Card "Sobre o profissional" (enquadrada no rosto; no celular aparece acima do texto) | Vertical (retrato) |
| `img/equipamentos.jpg` | Foto ao lado da lista "Equipamentos atendidos" (enquanto não existir, usa `img/servicos/insumos.jpg`) | Vertical ou quadrada |
| `img/projetos.jpg` | Faixa do topo da página Projetos (foto do pátio) | Horizontal, 1600 px ou mais |
| `img/servicos/laudo-nr12.jpg` | Destaque do Laudo NR-12 (página inicial e página Projetos) | Horizontal ou quadrada |
| `img/servicos/gestao-ativos.webp`, `treinamento-linha-amarela.webp`, `projeto-fabricacao.webp` | Cards de "Projetos" na página inicial (Consultoria em gestão de ativos: motoniveladora em campo; Treinamento linha amarela: turma do seminário; Projeto e fabricação técnica: pátio) e faixa larga de cada seção na página Projetos. Fotos próprias do Marcos, convertidas para WebP (1440 px, sem dados de GPS). Para trocar, salve a nova foto com o mesmo nome; o enquadramento de cada card fica em `AREAS_INICIO`, em `ferramentas/gerar_site.py` | Horizontal (16:9) |
| `img/servicos/eletrificacao.jpg` | Faixa larga da seção Eletrificação de frotas na página Projetos | Horizontal |
| `img/servicos/laudo-nr12.jpg`, `laudo-nr13.jpg`, `pmoc.jpg` | Faixa do topo das páginas Laudo NR-12, Laudo NR-13 e PMOC (gere as páginas de novo depois de incluir a foto) | Horizontal, 1600 px ou mais |

**Ilustrações:** `eletrificacao.jpg` (seção Eletrificação de frotas) e as antigas `consultoria-frotas.jpg` e `manutencao-industrial.jpg` (hoje fora das páginas, guardadas para uso futuro) são ilustrações originais, desenhadas para o site (sem direitos de terceiros). Os desenhos editáveis ficam em `ferramentas/ilustracoes/` (SVG). Para gerar o JPG de novo a partir do SVG: `node ferramentas/ilustracoes/renderizar.cjs ferramentas/ilustracoes/eletrificacao.svg img/servicos/eletrificacao.jpg` (precisa do Playwright e do ImageMagick).

Use apenas fotos com direito de uso (próprias, com autorização, ou de bancos de imagem com licença comercial), de preferência sem logos de fabricantes ou placas em destaque.

**Nunca publique** laudos, fotos de laudos, números de série, placas ou códigos internos de clientes. Na foto do pátio (`img/projetos.jpg`), o número de frota do equipamento foi desfocado antes da publicação. A seção "Experiência" traz apenas descrições do tipo de trabalho, sem nomes de clientes.

## Alterar textos

Os textos ficam em `ferramentas/gerar_site.py`. Depois de editar, gere as páginas de novo, na pasta do site:

```
python3 ferramentas/gerar_site.py
```

Cabeçalho, formulário e rodapé são iguais em todas as páginas e saem do mesmo lugar no script.

## Formulário de proposta

- **Lista de serviços** (`SERVICOS_FORM` no script): cada opção leva o código TOS do CREA correspondente, que chega no e-mail junto com o pedido.
- **"Outro serviço – escolher na lista do CREA"** abre a lista completa da área de Mecânica em cascata (subárea → obra/serviço → complemento), a partir de `tos-mecanica.js` (Árvore TOS do CREA-RJ).
- Obrigatórios: nome, e-mail, WhatsApp, cidade, estado e serviço.

## 1. Publicar de graça no GitHub Pages

1. O repositório precisa ser **público** (no plano gratuito do GitHub).
2. Nome do repositório: `mvzanette.github.io` (*Settings → General → Repository name → Rename*). Com o nome igual ao usuário do GitHub seguido de `.github.io`, o site fica no endereço curto, sem pasta no fim.
3. No GitHub: **Settings → Pages → Build and deployment**.
4. Em *Source*, escolha **Deploy from a branch**, selecione a branch principal do repositório (hoje `claude/exciting-curie-vngk32`) e a pasta `/ (root)`. Clique em **Save**.
5. Em 1 ou 2 minutos o site estará no ar em `https://mvzanette.github.io/`.

A cada alteração enviada para essa branch, o GitHub publica a nova versão sozinho (leva 1 ou 2 minutos).

**Endereço ainda mais curto:** use um domínio próprio (passo 3). Ao trocar o endereço do site, atualize também o *Site URL* e as *Redirect URLs* do Supabase ("Ativar de verdade", passo 1) e a variável `ALERTA_LINK` do GitHub.

### Ver o site no computador, sem publicar

1. No GitHub: **Code → Download ZIP** e descompacte.
2. Dê dois cliques em `index.html`: o site abre no navegador como um arquivo comum.

Nesse modo o formulário não envia e a área restrita não abre (o navegador bloqueia os módulos dela em arquivos locais). Para testar tudo, use o endereço do GitHub Pages.

## 2. Ativar o formulário (uma única vez)

Cada pedido do formulário de contato segue por dois caminhos ao mesmo tempo, e basta um dar certo:

- **E-mail pelo Web3Forms** (gratuito, até 250 pedidos por mês): chega em `mvszanette@gmail.com` com o assunto **ALERTA DE CONTATO NA PLATAFORMA – <nome>**, o resumo do pedido, todos os campos e os próximos passos (o que pedir ao cliente conforme o serviço, a proposta e a ART). *Responder* responde direto ao cliente.
- **Registro na plataforma** (Supabase, tabela `contatos`): o site só consegue gravar, e só o administrador vê os pedidos.

Se os dois falharem, o formulário oferece o WhatsApp com o pedido já escrito.

**E-mail (já ligado):** a chave do Web3Forms de `mvszanette@gmail.com` está em `web3formsChave`, no `config.js`. Para trocar, crie outra em web3forms.com (digite o e-mail e clique em *Create Access Key*; a chave chega por e-mail) e cole no lugar. Essa chave pode ficar pública: ela só envia para o e-mail dono dela.

**Ligar o registro na plataforma:** no Supabase, abra o *SQL Editor*, cole a parte do `supabase/schema.sql` que começa em `-- ===… contatos do site` (até o fim do arquivo) e clique em *Run*. Os pedidos aparecem em *Table Editor → contatos*. Contra robôs, o formulário tem um campo escondido, e o banco aceita no máximo 5 pedidos por hora do mesmo e-mail e 30 por hora no total.

**Resend (já ligado):** a chave de envio (`re_…`, conta de `mvszanette@gmail.com`) fica no cofre do Supabase com o nome `resend_api_key` e é usada no informativo diário, em HTML com banner. Para trocar, rode no SQL Editor `select vault.update_secret((select id from vault.secrets where name = 'resend_api_key'), 're_…');`. O alerta de cada contato continua saindo do site pelo Web3Forms (o banco não manda outro, para não chegar em dobro).

## 3. Domínio próprio (recomendado, ~R$ 40/ano)

1. Registre o domínio em [registro.br](https://registro.br) (ex.: `marcoszanette.eng.br` ou `.com.br`).
2. No GitHub: **Settings → Pages → Custom domain**, digite o domínio e salve.
3. No registro.br, configure o DNS conforme a [documentação do GitHub Pages](https://docs.github.com/pt/pages/configuring-a-custom-domain-for-your-github-pages-site).
4. Marque **Enforce HTTPS**.

## 4. Para aparecer no Google

- **Perfil da Empresa no Google** (gratuito): [google.com/business](https://www.google.com/business/), com o link do site.
- **Google Search Console** (gratuito): [search.google.com/search-console](https://search.google.com/search-console), para indexar o site mais rápido.
- Link do site no LinkedIn, no WhatsApp Business e na assinatura de e-mail.

---

# Área restrita

Endereço: `area-restrita.html` (link discreto no rodapé do site; não aparece no Google).

## Como funciona

1. **Login** (`area-restrita.html`): usuário (e-mail) e senha. Tem "Esqueci a senha", que envia um link para criar uma senha nova. O link do convite do cliente também volta aqui, com a tela "Bem-vindo! Crie sua senha".
2. **Início** (`area/index.html`): o índice da área, com saudação, data do último acesso e um card para cada módulo liberado ao perfil, em divisões:
   - **Profissional** (as funções da engenharia e as empresas onde você trabalha): Painel gerencial, Controle de ART, Controle financeiro, Finanças de cada empresa cadastrada e Controle de demandas;
   - **Pessoal**: Finanças pessoais (gastos e investimentos, de cada pessoa);
   - **Administração** (só o administrador): Usuários e permissões;
   - **Sua conta**: Minha conta.

   Cada card mostra o que pede atenção (ARTs que precisam de baixa ou ação, alertas de ART, recebimentos em atraso, prazos vencidos, lançamentos a classificar, contas aguardando liberação).

   **Tarefas pendentes:** ao entrar no sistema, uma janela mostra o que espera uma decisão de quem está usando, cada item com o botão para a página onde se resolve: **lançamentos a classificar** e **gastos a pagar já vencidos** no próprio painel de finanças (vale para cada pessoa, inclusive quem só tem as finanças), **ARTs que precisam de baixa ou ação** e **documentos do caixa a aprovar**. Ela abre uma vez por sessão do navegador sempre que houver alguma tarefa (fechou o navegador, abre de novo na próxima entrada) e não aparece quando não há nada. Uma faixa no início lembra as tarefas e reabre a janela. A página de finanças também abre a janela quando a pessoa entra direto nela.
3. **Menu** no alto de todas as páginas da área, com as mesmas divisões, "Voltar ao site" e **Sair**.
4. Qualquer página da área aberta sem login volta para a tela de login e, depois de entrar, retorna para a página pedida. Página de um módulo não liberado volta para o início com um aviso.

Módulos:

| Divisão | Módulo | Página |
| --- | --- | --- |
| Profissional | Painel gerencial | `area/painel.html` |
| Profissional | Controle de ART | `area/art.html` |
| Profissional | Controle financeiro (da engenharia) | `area/financeiro.html` |
| Profissional | Finanças das empresas (uma entrada por empresa) | `area/empresas.html` |
| Profissional | Controle de demandas | `area/demandas.html` |
| Profissional | Clientes (base de clientes) | `area/clientes.html` |
| Seus serviços (cliente) | Meus pedidos | `area/pedidos.html` |
| Seus serviços (cliente) | Arquivos e ARTs | `area/arquivos.html` |
| Pessoal | Finanças pessoais | `area/financas.html` |
| Administração | Usuários e permissões | `area/usuarios.html` |
| Sua conta | Minha conta | `area/conta.html` |

**Para incluir um módulo novo:** acrescente um item em `area/modulos.js` e crie a página na pasta `area/` (use `area/financeiro.html` como modelo: o cabeçalho, o menu, o login e a checagem de permissão vêm de `area/sessao.js`). Se o módulo guardar dados, crie a tabela e a política de acesso em `supabase/schema.sql`.

## Usuários e permissões

Perfis de acesso:

| Perfil | Para quem | O que acessa |
| --- | --- | --- |
| **Administrador** | você | Tudo, inclusive Usuários e permissões |
| **Pessoal** | família e pessoas próximas | Os módulos que você liberar; por padrão, Finanças pessoais |
| **Cliente** | clientes da engenharia | Os módulos que você liberar, **nunca** os profissionais (o banco bloqueia) |

- Os módulos profissionais mostram **os mesmos dados** para todos que têm permissão (não existe cópia separada por pessoa). Ex.: liberando o Controle financeiro para alguém, a pessoa vê os lançamentos da engenharia.
- No cadastro de quem usa as finanças pessoais, **Finanças em casal com** liga duas pessoas: cada uma passa a ver e alterar as finanças pessoais da outra. Vale nos dois sentidos; "Ninguém" desliga para os dois.
- A página **Usuários e permissões** tem quatro partes: **Usuários** (lista com perfil, módulos, situação, último acesso e número de visitas, com busca e filtros), **Perfis e permissões** (quadro do que cada perfil acessa), **Tarefas pendentes** e **Histórico de acessos** (data, hora, página e aparelho de cada acesso, dos últimos 180 dias).
- **Tarefas pendentes por pessoa:** um quadro com cada pessoa e cada tipo de tarefa (lançamentos a classificar, gastos a pagar vencidos, ARTs que precisam de baixa ou ação, demandas em andamento e documentos do caixa a aprovar), para marcar o que cada uma recebe na janela ao entrar, na faixa do início e nos avisos que abrem sozinhos (resumo dos vencimentos das ARTs e acompanhamento das demandas; os botões continuam abrindo para todos). Os módulos liberados não mudam: muda só o aviso. As tarefas das finanças são sempre do próprio painel (cada um classifica as próprias faturas). Sem nada marcado, a pessoa recebe as tarefas de todos os módulos liberados; sem o módulo, a caixa fica apagada. Hoje: a Maria recebe só os lançamentos a classificar e os gastos a pagar dela; ARTs, demandas e caixa ficam com o administrador.
- **Situações:** ativo; aguardando 1º acesso (cadastrado, ainda não entrou); aguardando liberação (conta criada no Supabase sem cadastro no site); inativo (perde o acesso na hora). Sempre fica pelo menos um administrador ativo.
- Na primeira vez que o banco é usado, quem entra primeiro vira o administrador.

**Cadastrar alguém:**

1. Na área, **Usuários e permissões → Novo usuário**: nome, e-mail, perfil e módulos.
2. No Supabase, **Authentication → Users → Add user → Create new user**: o mesmo e-mail, uma senha provisória e **Auto Confirm User** marcado. O site mostra o botão que abre essa tela e uma mensagem pronta para enviar à pessoa (sem a senha, que vai em separado).
3. No primeiro acesso, a pessoa troca a senha em **Minha conta**.

**Se alguém esquecer a senha:** o "Esqueci a senha" só envia e-mail para quem faz parte da equipe do projeto no Supabase (o envio para outros endereços exige configurar um servidor de e-mail próprio, SMTP: depois de "Ligar o portal", passo 3, funciona para todos). Para os demais, exclua a conta da pessoa em **Authentication → Users** e crie de novo com o mesmo e-mail e uma senha provisória: o cadastro dela no site (perfil, módulos e histórico) se liga de novo sozinho no próximo acesso.

## Finanças pessoais

Separado do Controle financeiro da engenharia: é o **painel do projeto Financeiro** dentro da área, com as quatro abas do painel original (**visão geral** do mês, **gastos do dia a dia**, **cartão e faturas** e **investimentos**) e os mesmos cálculos.

- **Cada pessoa vê só o próprio painel**, a não ser quem forma casal nas finanças (abaixo). Os dados ficam no banco, protegidos pelo login e pelas regras de acesso, e nunca no código do site (que é público).
- **Finanças em casal:** com o casal ligado em Usuários e permissões, aparece no topo a escolha do painel: **o seu**, **o da outra pessoa** e **Casal**.
  - No painel de cada um, os dois veem tudo e podem alterar tudo: lançar gastos, Pix e entradas, importar extrato, processar faturas, classificar, mudar categorias, desejos e PDFs. O que se faz ali vale para o dono do painel.
  - **Casal** mostra o mês dos dois lado a lado, com os mesmos cálculos e a classificação de cada painel: entradas, investimento, cartão, gastos fora do cartão, fixos e saldo de cada um e do casal. Transferências entre os dois (como o investimento na conta conjunta) contam como saída de quem transfere.
    - **Números do topo clicáveis** (entradas, saídas, saldo e investimentos): cada um abre uma janela com a origem do valor. Entradas: as de cada um, uma a uma. Saídas: por tipo (fatura, Pix, fixos, investimento) e por pessoa, as maiores categorias e cada saída. Saldo: o balanço resumido (entradas recebidas e previstas, gastos, investimento e saldo) e quanto das entradas está comprometido.
    - **De quem é cada investimento:** a conta de cada investimento diz de quem ele é: **Conjunto (dos dois)** (conta do casal), **Só de** quem cadastrou (conta pessoal) ou **Só de** a outra pessoa (quando cadastrado no painel dela). A janela dos investimentos do casal abre com quatro quadros (Tudo, Conjunto, Só de cada um, mesmo zerado), a parte de cada um contando o conjunto meio a meio, e cada quadro escolhe o que o resto da janela mostra; a lista um a um vem separada por dono. Na aba Investimentos do painel de cada um, o filtro "De quem é" usa os mesmos nomes, e os conjuntos cadastrados no painel da outra pessoa aparecem só para ver (os saldos deles são atualizados no painel de quem cadastrou).
    - **Investimentos do casal:** a carteira conjunta e os investimentos de cada um (cadastrados na aba Investimentos): valor atual, rendimento do último mês e do ano, aporte mensal previsto, por titular, por classe e por indexador, a evolução e a rentabilidade dos últimos 12 meses (aparece conforme os saldos de cada mês são atualizados), a previsão em 1, 5, 10 e 20 anos (com a taxa e a inflação da carteira do projeto, ou 10% e 4,5% ao ano), a lista um a um (tipo, taxa, vencimento, titular, valor, rendimento) e indicadores: concentração, garantia do FGC por instituição, parte isenta de IR, vencimentos dos próximos 12 meses, prazo médio, reserva de emergência e rendimento do mês. A análise da carteira do projeto Financeiro aparece no fim, quando houver.
    - **Entradas do casal** numa lista só (data, de quem, recebida ou prevista) e **gastos pagos do casal** unificados, com o resumo de essencial e por conta, em três visões: **por categoria** (os dois lado a lado; cada categoria abre nas subcategorias e nos lançamentos), **por descrição** (a mesma loja ou serviço dos dois junto) e **todos os lançamentos** (com filtro por pessoa, categoria e busca).
- **Visão geral de cada mês, numa base só: o que entra e sai da conta.**
  - **Balanço do mês:** o dinheiro que entra e sai da conta, pela data em que entra ou sai, separado em **realizado** (com data até hoje) e **previsto**: entradas, **gastos pagos no mês** (a fatura do cartão que vence no mês, com o período das compras dela, Pix, débito, dinheiro e fixos fora do cartão) e **investimento**. Para o mês atual, mostra quanto entrou e saiu até hoje.
    - Entradas: pela data do recebimento.
    - Fatura do cartão: inteira, na data de vencimento. As compras no cartão só mexem no caixa quando a fatura é paga; as de outubro entram na fatura que vence em novembro.
    - Pix, débito e dinheiro: na data do gasto.
    - Também saem os fixos fora do cartão, os pagamentos recorrentes ainda não pagos e o investimento do mês. O que é lançado na categoria **Investimentos** (o Pix para a corretora, por exemplo) sai como investimento, não como gasto, e a previsão de investimento do projeto conta só no que ainda não foi lançado.
    - A fatura que ainda não fechou é prevista pelas parcelas agendadas, pelas compras no cartão lançadas no mês da compra e pelos fixos. A aberta vem do print do app ou da prévia importada. Sem a data, o vencimento é o dia de vencimento da última fatura.
    - **Saldo em conta no início do mês:** você informa o saldo da conta no dia 1º de um mês. Os meses seguintes continuam a partir dele (saldo do fim do mês anterior), e dá para corrigir qualquer mês. Sem ele, o caixa mostra só as entradas e as saídas do próprio mês.
    - As entradas marcadas como **repete todo mês** ficam previstas nos meses seguintes, no mesmo dia do mês, até a próxima ser lançada.
    - **✓ Recebida:** a entrada prevista (a que repete todo mês, a lançada com data depois de hoje e a estimativa do projeto) vira realizada com um clique, com o valor previsto; **Mudar e confirmar** abre o formulário para corrigir o valor ou a data antes. Cada entrada lançada tem **Editar** (todos os campos: descrição, data, bruto, descontos, líquido, conta, recebimento, mês de trabalho e se repete).
    - **Janela das entradas e das saídas:** dois cliques no grupo **Entradas**, **Gastos pagos** ou **Investimento** do balanço (ou em **abrir e editar**, ou nos quadros "Entradas no caixa" e "Saídas do caixa" dos gastos do dia a dia) abrem a lista completa do mês, com os totais recebido/pago e previsto, filtro e os botões de cada item: dar como recebida, editar e apagar entradas; pagar, editar ou classificar gastos; marcar como pago e editar fixos; ver os lançamentos da fatura; mudar a previsão do investimento. A janela se atualiza depois de cada mudança.
  - **Gastos pagos no mês:** a mesma conta do balanço, sem o investimento, por forma de pagamento e por categoria. A fatura que vence no mês entra com os lançamentos dela, com as mesmas categorias da aba Cartão e faturas (inclusive as parcelas de compras antigas). Da fatura que ainda não fechou, entram as compras no cartão do mês da compra, as parcelas agendadas e os fixos no cartão que vão cair; o que o total visto no app tem a mais fica como **não detalhado**, até a fatura ou a prévia ser importada com os lançamentos. Cada categoria abre nas subcategorias, e cada subcategoria nos gastos dela (**Expandir tudo** abre todas).
  - **Comprado no mês:** tudo o que foi comprado no mês, pela data da compra e pelo valor inteiro. A compra parcelada entra com o total (10x de R$ 100 = R$ 1.000), com a lista das parceladas (quantas parcelas, de quanto e a fatura da primeira). O que foi no cartão vai para a fatura seguinte e entra nos gastos pagos do mês em que ela vence. Um **ajuste** do projeto Financeiro (compras no cartão somadas sem o detalhe) aparece com um aviso.
  - **Pagamentos recorrentes:** os gastos fixos do projeto Financeiro e os cadastrados no site (aluguel, condomínio, escola, assinaturas), com o nome, o valor de todo mês, o dia do vencimento, a forma de pagamento, a categoria, a conta, o primeiro e o último mês. Em cada mês eles ficam **pendentes** até serem marcados como pagos: a marca abre o lançamento do gasto já preenchido (valor, data e forma para conferir) e, ao lançar, o pagamento fica marcado. Desmarcar apaga esse gasto. O valor de um recorrente do site dá para mudar só num mês (a conta de luz, por exemplo), sem mudar os outros meses. No cartão, a cobrança que aparece nos lançamentos com o mesmo nome conta como lançada sozinha. Os recorrentes também ficam na aba Cadastros, para criar, editar e apagar. Os fixos do projeto também têm **Editar**: ao salvar, viram um recorrente do site com os valores escolhidos (o do projeto sai da lista, e os pagamentos já marcados continuam ligados); **Tirar** só tira o fixo da lista, e dá para restaurar nos Cadastros.
- **Fechamento do mês (aba Gastos do dia a dia):** começa pelo valor em R$ que **ainda pode gastar** no Pix, no débito e no dinheiro, que é o saldo previsto do caixa no fim do mês, com quanto cabe por dia. Logo abaixo vêm:
  - as entradas e as saídas do caixa (pagas e previstas) e as compras do mês (pela data, como na lista de lançamentos);
  - a barra das saídas por tipo, com a marca de 85%;
  - o aviso da fatura em que entram as compras no cartão do mês;
  - o gráfico **Saldo na conta, dia a dia**: realizado até hoje e previsto tracejado, com os valores de cada dia ao passar o mouse (ou com as setas do teclado) e uma tabela.

  No gráfico de gasto por dia, a linha tracejada mostra quanto cabe por dia até o fim do mês. Depois vêm os alertas: **caixa negativo**, saídas a partir de **85%** do que há no caixa e os do cartão (fatura acima ou perto da sua previsão). Os mesmos alertas aparecem na visão geral. A previsão dos próximos meses, a comparação com a sua previsão e a visão do casal usam o mesmo caixa: em cada mês sai a fatura que vence nele.
- **Lançar gasto ou Pix:** pelo botão no topo da página (em qualquer aba) ou na aba Gastos, com valor, descrição, data, categoria, forma de pagamento (cartão, Pix, débito, dinheiro ou boleto) e, se quiser, essencial ou não. Na mesma visita, o próximo lançamento já abre na forma de pagamento do anterior. Os gastos lançados pelo site somam com os do projeto Financeiro (aparecem com a marca "lançado no site", com o botão **Editar**):
  - **no cartão**, o gasto entra na fatura do mês; **parcelado**, cada parcela cai numa fatura e a compra aparece em "Compras parceladas a vencer";
  - Pix, débito e dinheiro saem do saldo do mês na data;
  - **Já foi pago / Ainda vou pagar** (fora do cartão): o gasto com data depois de hoje começa como **a pagar** (dá para trocar). O gasto a pagar fica previsto no balanço do mês, com a marca "a pagar" na lista, até o botão **Pagar**, que abre o gasto para conferir o valor e a data do pagamento (hoje, se não mudar). Gasto a pagar com a data já chegada vira tarefa pendente ("gasto a pagar já vencido");
  - **Editar** abre o gasto com todos os campos (valor, data, categoria, forma, conta, essencial, observação, pago ou a pagar) e o botão **Apagar**;
  - **Pagamento recorrente** (ao lançar ou editar): marcando "Repete todo mês", aparecem o **dia do vencimento** e o **primeiro mês** (vindos do gasto), o **último mês** e o **nº de parcelas**: preencher um calcula o outro, contando o primeiro mês, com o resumo "de nov/26 a abr/27: 6 parcelas de R$ 300,00 (total R$ 1.800,00)"; os dois em branco, sem data para terminar. O gasto vira um pagamento recorrente (com o nome, o valor, a forma e a categoria dele) e fica como o pagamento do mês. Não aparece no parcelado do cartão (as parcelas já caem uma em cada fatura). O cadastro de pagamento recorrente também tem o nº de parcelas, ligado ao último mês;
  - se o mesmo gasto (mesma data e mesmo valor) já estiver no projeto Financeiro, ele não conta duas vezes.

  Os lançados aqui ficam no site e continuam valendo depois de cada importação; o projeto Financeiro no Claude não os recebe sozinho.
- **Lançar entrada:** pelo botão no topo ou na visão geral. A entrada conta no caixa do mês da data em que entrou: depois de lançar, a visão geral vai para esse mês e o aviso diz o mês do caixa e o mês de trabalho (ex.: salário de 05/11 no caixa de nov, trabalho de out).
  - **Salário (holerite):** o bruto e cada desconto com o nome e o valor (INSS, IRRF, plano de saúde, coparticipação, previdência etc.; os mais comuns já vêm com o nome). O líquido é calculado e dá para corrigir se o holerite tiver outro valor.
  - **Outro recebimento:** recebimentos por fora, com a conta (de quem é o dinheiro) quando houver mais de uma.
  - **Como é esse recebimento?** O formulário pergunta como é cada entrada:
    - **trabalho o mês e recebo depois:** como o salário, que cai até o dia 10 do mês seguinte; o mês de trabalho é o anterior ao recebimento;
    - **recebo antes e uso no mês:** como o ticket alimentação, que cai no dia 1º; o mês de trabalho é o próprio;
    - **avulso:** sem mês de trabalho.

    O mês de trabalho dá para trocar, e **repete todo mês** põe a entrada na previsão dos meses seguintes. No fluxo de caixa, cada entrada lançada tem a mesma caixa de seleção para corrigir depois.

  A entrada soma no caixa do mês em que entrou. O salário lançado substitui o do projeto Financeiro no mesmo mês (que às vezes é só uma estimativa); outro recebimento igual a um do projeto no mesmo mês não conta duas vezes, e, se o do projeto era uma estimativa, o lançado no site fica no lugar dela. Na visão geral, o salário lançado aparece com o bruto e os descontos, e cada entrada lançada pelo site pode ser apagada.
- **Importar extrato:** traz de uma vez os Pix, débitos, boletos e saques do mês. Use o arquivo **OFX** que o app ou o internet banking do banco exporta (em Extrato, "Exportar" ou "Salvar em OFX") ou o **CSV da conta do Nubank**. O arquivo é lido no navegador e não fica guardado. Antes de gravar, a lista mostra cada saída com a forma de pagamento e a categoria sugerida, e dá para desmarcar o que não for gasto. Já vêm desmarcados:
  - o pagamento da fatura do cartão (as compras já estão na fatura);
  - aplicações e investimentos;
  - transferências entre contas próprias;
  - o que já está no painel (mesmo valor, com até um dia de diferença), inclusive um Pix lançado à mão, e as saídas de um extrato que já foi importado.

  As entradas do extrato não entram. As saídas marcadas viram gastos lançados pelo site, que podem ser classificados ou apagados depois. O extrato em PDF ainda não é lido.
- **PDFs das faturas e relatórios:** na aba Cartão e faturas, **Enviar PDF** guarda o arquivo em armazenamento privado, numa pasta de cada pessoa (só PDF, até 20 MB; o site confere se o arquivo é mesmo um PDF antes de enviar). A lista tem **Processar**, **Abrir** (link temporário, válido por 10 minutos) e **Apagar**.
- **Faturas do Nubank e do Itaú em PDF:** botão **Importar fatura do cartão** (menu **+ Mais** e topo da aba Cartão e faturas). Se o PDF tiver senha, a janela pede a senha; ela só abre o arquivo no navegador e não é enviada nem guardada (o PDF fica guardado como veio, com senha). O site lê a fatura no próprio navegador e atualiza o cartão. Ao enviar o PDF, a leitura já abre; depois, o botão **Processar** lê de novo. Antes de gravar, uma prévia mostra:
  - o mês, o vencimento, o período das compras e o total;
  - se a soma dos lançamentos confere com o total;
  - as parcelas a vencer, os pontos de atenção e a lista dos lançamentos com a categoria sugerida.

  O cartão é escolhido pelo nome do titular (o seu ou o da outra pessoa do painel), e o administrador pode atualizar junto o painel dessa pessoa. A leitura monta a análise da fatura igual à do projeto Financeiro:
  - à vista, parcelas e encargos (o IOF e os juros do Pix ou boleto pagos no crédito);
  - categorias, sugeridas pelo que a pessoa já classificou no mesmo estabelecimento e, sem isso, por regras genéricas;
  - postos de combustível;
  - pontos de atenção: cobrança repetida, várias no mesmo dia, juros no crédito e compra parcelada nova;
  - compras parceladas a vencer e o quanto já está comprometido em cada fatura seguinte.

  A fatura do mesmo mês é substituída, e a classificação feita no site continua valendo, inclusive nas próximas parcelas da mesma compra. Na fatura seguinte (PDF ou fatura parcial), cada lançamento ainda sem classificação no site pega a da fatura anterior: a próxima parcela da mesma compra leva a categoria, a subcategoria, o essencial, a conta e o complemento; uma compra nova no mesmo estabelecimento leva a categoria, a subcategoria, o essencial e a conta. A prévia avisa quantos lançamentos herdaram a classificação. Na lista de PDFs, o arquivo já lido aparece com a fatura que gerou. Faturas de outros bancos continuam vindo do projeto Financeiro (cada banco novo precisa de um PDF de exemplo para ganhar leitor).
- **Fatura parcial (CSV ou OFX do app):** a fatura que ainda não fechou, e as próximas, entram por **Importar fatura parcial**, no quadro de PDFs. No app do Nubank, abra a fatura e exporte em CSV ou OFX. O arquivo é lido no navegador e não fica guardado. A prévia mostra o período das compras, o total até agora, o que é compra à vista ou primeira parcela e o que são parcelas de compras anteriores. A fatura vem do vencimento no nome do arquivo (dá para trocar), e o cartão é escolhido pelo banco. Um arquivo do Nubank não entra no cartão de outro banco, porque o painel guarda um cartão por pessoa. A prévia vira a fatura aberta da aba Cartão e faturas, com os gastos no cartão lançados depois dela. As próximas faturas aparecem na linha do tempo do cartão, e as parcelas de cada mês passam a vir da prévia. Quando a fatura fecha e o PDF é lido, a prévia sai. O extrato da conta recusa o CSV e o OFX do cartão e indica este botão.
- **Conferência dos gastos do dia a dia com o cartão:** cada compra das faturas conhecidas (as fechadas e as prévias) é procurada nos gastos do dia a dia, pelo mesmo valor e com até 3 dias de diferença. Um gasto lançado em outra forma conta só se for do mesmo dia e tiver o nome parecido. A compra que não está lá entra nos gastos do mês da compra, marcada **da fatura** e com a classificação da fatura. As parcelas de compras antigas ficam nas parcelas do mês, não nos gastos. Na lista de lançamentos aparecem marcados:
  - **não achado na fatura:** o gasto no cartão dentro do período de uma fatura que não aparece nela;
  - **está na fatura:** o lançado como Pix, débito ou dinheiro que está na fatura do cartão;
  - **vai entrar na fatura:** o gasto no cartão lançado depois da última compra conhecida;
  - **conferido na fatura:** o gasto que bate com a fatura.

  O quadro **Conferência com o cartão** mostra o que cada fatura trouxe e os avisos do mês, com **Ver na lista**; o filtro **Conferência** separa cada grupo. O ajuste de "gastos no cartão não anotados" de um período que a fatura detalha sai, porque a fatura traz cada compra.
- **Para atualizar os dados:** em Finanças pessoais, **Atualizar dados** e escolha o arquivo HTML do painel gerado pelo projeto Financeiro (o mesmo arquivo do painel; se precisar, peça no chat do projeto). O site lê os dados do arquivo, mostra um resumo e grava. A lista de arquivos do computador e as anotações internas do arquivo não são importadas. As faturas lidas pelo site que o arquivo não traz continuam no painel; se o arquivo trouxer o mesmo mês, vale o do arquivo. Esse botão não recebe PDF (para PDFs, use Enviar PDF).
- **Faturas de outra pessoa e carteira conjunta:** quando o arquivo traz as faturas de alguém da família, o administrador escolhe na importação o painel dessa pessoa; ela passa a ver só o próprio cartão e as próprias faturas, sem nenhum dado do dono do painel. Nesse painel, a pessoa também lança os próprios recebimentos (salário e outros), gastos e Pix, e pode importar o extrato da conta dela: com isso aparecem a visão geral do mês e os gastos do dia a dia, calculados só com o que ela lançou e com o cartão dela. Com **"Mostrar também a carteira de investimentos"** marcado, a carteira conjunta (com os aportes mensais de cada um) vai junto e aparece na aba Investimentos dessa pessoa.
- **Abrir no Claude** (opcional): a leitura das faturas que o site não lê continua no painel original. Cadastre o link do painel no Claude no cadastro da pessoa, em Usuários e permissões.

**Classificar os lançamentos.** Cada lançamento (gastos do dia a dia, lançamentos das faturas e gastos lançados no site) tem o botão **Classificar**, sempre com a lista de opções. Na visão geral, cada lançamento das categorias de "Gastos pagos" e da lista de "Comprado em" tem o botão **Editar**, que abre a mesma classificação: depois de salvar, a categoria nova abre com o lançamento em destaque.

- **Categoria e subcategoria** (ex.: Saúde › Farmácia), escolhidas na lista da pessoa; "Nova categoria…" e "Nova subcategoria…" acrescentam na hora;
- **Essencial**, **não essencial** ou o padrão (o que veio do projeto ou, sem isso, o padrão da categoria);
- **Conta**, de quem é o dinheiro: **pessoal** de quem é o painel, **pessoal da outra pessoa** do casal, **compartilhado do casal**, **engenharia (autônomo)**, uma das **empresas** cadastradas ou empresas **unidas numa conta só** (aba Cadastros);
- **Observação**: um texto livre, por exemplo "PlayStation 5 comprado no Mercado Livre" para uma cobrança que aparece na fatura só como MERCADOLIVRE. Ela aparece embaixo do lançamento nas listas.

A classificação fica no site e continua valendo depois de cada importação (o arquivo do projeto Financeiro não muda). "Voltar ao original" desfaz. As análises usam os valores ajustados: por categoria (com as subcategorias), essencial e não essencial, e o total por conta quando há lançamentos fora da conta pessoal. Na mesma compra parcelada, a classificação vale para todas as parcelas.

- **Nenhum lançamento em "Outros":** a categoria fica só para o ajuste de gastos no cartão não detalhados. O que vem sem categoria ou em Outros (da fatura, do projeto ou lançado no site) aparece como **A classificar**, com a marca "a classificar" nas listas, e não dá para escolher Outros ao classificar nem ao lançar.
- **Compra e gasto com a mesma classificação:** a compra da fatura e o gasto do dia a dia conferido com ela são o mesmo lançamento. Classificar um vale para o outro (as duas classificações são gravadas), e um gasto lançado no site já classificado classifica a compra da fatura quando ela chega.
- **Lançamentos a classificar:** no topo da página, a lista de tudo o que está a classificar no painel aberto, cada lançamento uma vez só. Escolha a categoria e a subcategoria e salve um por um ou **Salvar os escolhidos**; **Mais opções** abre o diálogo completo. Quando a lista zera, aparece "Tudo classificado". As tarefas pendentes levam direto para ela (`financas.html#classificar`).

**Cadastros.** Última aba do menu, ao lado de Visão geral, Gastos do dia a dia, Cartão e faturas, Investimentos e Lista de desejos (os botões **Categorias** das abas Gastos e Cartão levam para ela):
- **Categorias e subcategorias:** a lista de cada painel. Dá para renomear (os lançamentos já classificados e os que vêm do projeto com o nome antigo passam para o novo), apagar, criar, acrescentar ou tirar subcategorias e marcar o padrão de cada categoria (essencial, não essencial ou depende). A primeira lista junta uma lista padrão às categorias que aparecem nos dados. As mudanças ficam na tela até **Salvar categorias**; **Desfazer mudanças** volta ao que está salvo. Categoria nova criada ao lançar ou classificar entra na lista na hora.
  - **Juntar categorias numa só:** marque as categorias e escreva a que fica (uma da lista ou uma nova). As marcadas viram subcategorias dela, com as subcategorias que já tinham e com o padrão essencial de cada uma (ex.: Mercado e padaria e Restaurantes dentro de Alimentação). Ao salvar, os lançamentos classificados com elas passam para a que ficou, e os sem subcategoria ganham a subcategoria que a categoria virou; os que vêm do projeto com o nome antigo também.
  - A lista padrão traz **Alimentação** (supermercado, padaria, hortifrúti, açougue, restaurante, almoço, jantar, lanche e café e delivery) e **Investimentos**, com os tipos como subcategorias.
- **Pagamentos recorrentes:** a lista dos cadastrados no site e dos fixos do projeto Financeiro, com **Novo recorrente** e **Editar** (que também apaga). O fixo do projeto editado vira um recorrente daqui; o tirado aparece embaixo, com **Restaurar**. Os pagamentos já marcados continuam nos gastos.
- **Previsões do mês:** o investimento mensal (com o nome) e a previsão da fatura do cartão, que vêm do projeto Financeiro e podem ser trocados aqui (em branco, não usa). O investimento previsto sai no balanço enquanto não houver um investimento lançado no mês. Os links **alterar** da visão geral levam para cá.
- **Contas (de quem é o dinheiro):** pessoal de quem é o painel (sempre aparece), pessoal da outra pessoa do casal, compartilhado do casal, engenharia (autônomo) e as empresas. Desmarcar esconde a conta ao lançar e classificar; os lançamentos antigos continuam com ela. **Unir empresas numa conta só** junta duas ou mais empresas numa conta com nome próprio (que dá para renomear ou **Separar**). A conta unida aparece no lugar delas nos formulários e nos totais por conta, e os lançamentos dela entram em "Pagos com o seu dinheiro" na página de cada empresa unida. Os nomes das pessoas e das empresas vêm do banco.

**Organização da aba Investimentos.** No topo ficam **Novo investimento** e **Atualizar saldos**, o filtro "De quem é" e os quatro números do resumo. O resto vem em grupos que começam fechados e abrem com um clique: **Investimentos** (a lista um a um, com Aplicar, Resgatar e Editar), **Composição da carteira**, **Rendimentos e vencimentos**, **Onde investir cada aporte** e **Carteira conjunta**. Um grupo aberto continua aberto enquanto a página não é recarregada.

**Investimentos individuais.** Na aba Investimentos, cada painel tem os investimentos da própria pessoa, um a um, separados da carteira conjunta do projeto Financeiro (que fica no último grupo, quando existe):

- **Novo investimento:** nome como aparece no banco, tipo, instituição, indexador, taxa, vencimento, conta e o saldo de hoje. O tipo, o indexador, a taxa e o vencimento vêm preenchidos pelo nome (ex.: "LCA BANCO X CDI 90% 25/06/2031"). Tipos: CDB, RDB, LCI, LCA, LC, Letra Financeira, LIG, poupança, conta remunerada, CRA, CRI, debêntures (comuns e incentivadas), Tesouro Selic, Prefixado, IPCA+ (com e sem juros semestrais), Renda+ e Educa+, fundos (renda fixa, multimercado, ações e cambial), previdência PGBL e VGBL, ações, FII, Fiagro, ETF, BDR, COE, criptoativos, ouro e outros. "É uma aplicação nova" lança a saída no caixa.
- **Aplicar e Resgatar:** somam ou tiram do saldo do mês, sem contar como rendimento, e podem lançar no caixa a saída (gasto na categoria Investimentos, com o tipo como subcategoria) ou a entrada do resgate.
- **Atualizar saldos:** todo mês, o saldo de cada investimento copiado do app do banco (dá para informar meses anteriores). O rendimento do mês é a diferença para o saldo anterior, sem as aplicações e os resgates; se o app mostrar quanto rendeu, dá para informar.
- **Painel:** total investido, rendimento do mês (com o % sobre o que estava aplicado) e do ano, a parte isenta de IR, a divisão **por classe** (renda fixa bancária, crédito privado, Tesouro, fundos, previdência, renda variável, cripto e outros), **por tipo** e **por indexador** (com o % de cada um), o gráfico dos **rendimentos mensais** dos últimos 12 meses (com tabela), os **próximos vencimentos** e a lista por classe com o saldo e o rendimento do mês de cada investimento.

**Lista de desejos.** Aba própria, para cada pessoa:

- cada desejo tem valor, prioridade (1 urgente a 5 algum dia), quem compra (você, a outra pessoa ou **em conjunto**, com a sua parte), à vista ou parcelado no cartão, até quando quer comprar, quanto já está guardado, categoria, link e observação;
- **Quanto guardar por mês**: um valor para os seus desejos, um para os em conjunto (os dois juntos) e um para os da outra pessoa. A sugestão usa a previsão do painel: a sobra de cada mês (receitas menos investimento, cartão e gastos fixos) menos o gasto médio fora do cartão;
- **Quando dá para comprar**: na ordem de prioridade, guardando o valor do plano; à vista, quando o guardado alcança o valor; parcelado, quando a parcela cabe no plano. Para cada desejo com data, mostra quanto guardar por mês para chegar lá;
- **Projeção de 12 meses**: o que fica livre em cada mês, as compras previstas e quanto ainda cabe no cartão para ficar na sua previsão, já contando as parcelas das compras planejadas;
- o desejo em conjunto ou da outra pessoa aparece também para ela (só esses; os seus continuam só seus). "Comprei" tira da lista e guarda em "Comprados".

### Regras únicas dos números

- **Investimento não é gasto.** O que é lançado na categoria Investimentos sai do caixa como investimento: fica fora dos gastos pagos, do quadro "Gastos do dia a dia" e da média fora do cartão. O balanço diz quanto entrou, quanto se gastou e quanto se investiu.
- **Pagamento de recorrente é fixo.** O gasto que paga um recorrente (aluguel, escola, assinatura) conta como fixo fora do cartão, não como Pix do dia a dia: no balanço, na previsão, na visão do casal e nos gastos pagos.
- **Sobra (previsão dos próximos meses) = entradas − fatura que vence − investimento − fixos fora do cartão**, a mesma conta em todos os meses. A tabela mostra cada parte, a fatura com o valor que entra na conta (a ainda aberta conta pelo menos a previsão do cartão) e um gráfico de linha da sobra.
- **Uma fonte para cada número.** Aporte previsto de cada um: o plano de aportes (Cadastros); sem plano, a previsão do mês de cada painel (Cadastros); sem ela, o aporte da pessoa na carteira conjunta do projeto. Valor da carteira conjunta: a soma dos investimentos conjuntos cadastrados um a um (a foto do projeto aparece como referência). Data: uma só, "Última atualização", no topo.
- **Média fora do cartão** (lista de desejos): os três últimos meses fechados com gastos ou, sem eles, o mês atual até agora, sem os investimentos e os fixos; sem nenhum gasto, a tela diz isso em vez de mostrar R$ 0,00.
- **Recorrente parcelado:** com o primeiro e o último mês (ou "1/15" no nome e o primeiro mês), a parcela do mês avança sozinha ("parcela 3 de 15"), entra na descrição do pagamento e o recorrente termina na última.
- **Datas:** gasto e entrada só aceitam datas de até 5 anos atrás ou 3 à frente (um ano digitado errado, como 2006, criava um mês perdido).
- **Carteira conjunta:** projeção conservadora por padrão (11% ao ano, líquida de IR e em dinheiro de hoje; a taxa de 2026 fica como opção), com saldo de hoje e aportes em colunas separadas; aviso quando o rendimento do ano não bate com a soma por classe; selo "atualizado há N dias"; os aportes lançados no caixa (categoria Investimentos) aparecem no quadro de aportes com o previsto do mês.
- **Cartão:** pontos de atenção com os de prioridade alta e média no topo e as compras parceladas acima de R$ 1.000; o resto fica recolhido, contado por tipo. "Tarifas, juros e IOF" soma a categoria Tarifas e encargos. A próxima parcela aparece como "2 de 12", e um gráfico mostra quanto das próximas faturas já está comprometido.

### Entradas do mês

Na Visão geral, logo abaixo do Balanço (que fica só com a linha "Entradas"), o quadro **Entradas do mês** (`area/financas-entradas.js`, o mesmo na visão do casal):

- **Resumo:** a renda recebida em número grande; ao lado, o previsto e o que falta entrar; a comparação da renda prevista do mês (o recebido e o que falta entrar) com a média dos três meses anteriores ("↑ 8% acima da média" em verde, "↓ 12% abaixo" em vermelho, "na média" em cinza quando a diferença é menor que 5%); e uma barra por categoria com a legenda.
- **Categorias com cor fixa:** Salário (verde), 13º / bônus / férias (azul), Reembolso ou transferência (cinza) e Dinheiro / outros (amarelo). A categoria é a escolhida pela pessoa na pílula da entrada, lembrada pela descrição (vale para as próximas com a mesma descrição); sem escolha, a do tipo (salário ou o resto). Fica em `financas_preferencias.caixa.categoriasEntrada`; o tipo salário/outro da entrada não muda.
- **Sugestões que a pessoa confirma:** pelo nome (13, décimo, bônus, férias, PLR; reembolso, transferência, consórcio, devolução, estorno) ou por uma entrada que volta a sair no mês como pagamento recorrente do mesmo valor. "Agora não" dispensa a sugestão.
- **Renda sem reembolsos:** reembolsos e transferências ficam fora da renda, em cinza ("+ R$ X em reembolsos/transferências"); o saldo do Balanço continua contando o dinheiro que entrou na conta.
- **Lista:** uma linha por entrada (data · descrição · pílula · valor), em "Recebido" e "Previsto, ainda não caiu" (cinza, valor em itálico, relógio); os detalhes e os botões (✓ Recebida, editar, apagar, como é o recebimento, repete) aparecem ao tocar na linha. No casal, o marcador de cada pessoa (a inicial; com iniciais iguais, o nome mais longo ganha a primeira letra diferente) e o subtotal de cada um.
- **Avisos:** entrada sem data em vermelho-claro com "Informar a data"; mês sem entradas: "Nenhuma entrada lançada ainda"; entrada que repete e ainda não caiu mais de 3 dias depois do dia habitual: "Salário de … ainda não caiu (costuma cair dia X)".
- **Entrada do site igual a uma do projeto Financeiro** (mesmo valor no mês): continua contando só a do projeto até a pessoa decidir — "Usar a do site no lugar" (o total não muda; serve, por exemplo, para dar a data a um recebimento que veio sem data) ou "São diferentes: contar as duas". A decisão fica em `financas_preferencias.caixa.uniaoEntradas`.

### Modo claro e modo escuro

No topo da área restrita, o seletor **Claro | Escuro** muda a aparência de todas as páginas, e a escolha fica lembrada neste navegador (`area/tema.js`; cada página aplica a escolha já no `<head>`, sem piscar). No modo escuro, a faixa preta do topo e as outras faixas pretas continuam pretas; as cores fixas dos estilos viraram variáveis com o mesmo valor do modo claro (`--c-…` em `area.css`), redefinidas no modo escuro, e o texto principal tem contraste de pelo menos 4,5:1. As cores continuam sempre acompanhadas de texto ou ícone (↑ ↓ ✓ relógio).

### Plano de aportes com datas

Em **Cadastros → Plano de aportes**, cada pessoa do casal tem degraus: destino (ex.: conta conjunta), valor por mês e o mês a partir do qual vale. O valor de um mês é, em cada destino, o do degrau com a maior data "a partir de" até aquele mês; os destinos somam e valor zero pausa um destino. Os dois veem e alteram os degraus dos dois (mesma regra de acesso das finanças). Do primeiro degrau em diante, o plano vale no lugar do "Investimento mensal" das Previsões do mês (que continua para quem não tem plano e para os meses antes do plano):

- **Balanço do mês:** a linha "(−) Investimento" prevista é o valor vigente menos o já lançado, com "Aporte de nov/26: R$ 500,00 de R$ 1.250,00 (faltam R$ 750,00)";
- **Previsão dos próximos meses:** cada mês desconta o aporte vigente naquele mês (e, por ela, a sobra da lista de desejos);
- **Projeção da carteira:** "Seguir o plano de aportes" (marcado por padrão) faz os aportes mudarem nas datas dos degraus; desmarcado, simula um valor fixo;
- **Previsto × feito do mês por pessoa** na aba Investimentos e na visão do casal (o feito são os investimentos lançados no caixa de cada painel; o painel da outra pessoa é lido só para o cálculo).

Fica na tabela `planos_aporte` (perfil_id de quem aporta, destino, valor, vigente_desde no dia 1).

### Bancos conectados (saldos e extratos automáticos)

A aba **Bancos** mostra os saldos das contas, o limite usado, a última fatura fechada e o limite disponível dos cartões, os investimentos e o extrato de cada conta, lidos direto dos bancos pelo **Open Finance**, por meio do [Meu Pluggy](https://meu.pluggy.ai) (gratuito para uso pessoal, até 5 conexões). O Meu Pluggy atualiza os bancos uma vez por dia; a rotina do GitHub (`.github/workflows/bancos-pluggy.yml`, com `ferramentas/bancos-pluggy.mjs`) lê tudo às 7h e às 19h (Brasília) e grava no Supabase. Na primeira leitura de cada conexão vêm os últimos 12 meses; depois, os últimos 30 dias de novo (para pegar o que o banco confirmou). Movimentos pendentes só entram quando o banco confirma.

- **Extrato:** filtro por conta, período (últimos 30 ou 90 dias, ou um mês) e busca, com o total de entradas e saídas e a planilha para baixar. Com uma conta escolhida, aparece o saldo depois de cada movimento.
- **Importar extrato sem arquivo:** em **+ Mais → Importar extrato**, o botão **Usar o extrato dos bancos conectados** abre a mesma prévia do arquivo OFX com as saídas das contas que ainda não passaram pela importação (os cartões entram pela fatura). As regras são as mesmas (fatura do cartão, aplicações, transferências entre contas próprias e o que já está no painel vêm desmarcados), reforçadas pela categoria que o banco manda. Ao importar, todos os movimentos da prévia ficam **revisados** e não voltam; sem nada marcado, o botão vira **Marcar como revisados**. Nada vira gasto sozinho.
- **Avisos:** conexão com erro, desatualizada ou com a autorização vencendo em 30 dias aparece em vermelho no alto da aba. A autorização vale um ano.
- **Segurança:** o site só guarda o código de cada conexão (itemId), que sozinho não dá acesso a nada. As chaves do Pluggy ficam só nos secrets do GitHub; o navegador nunca as vê. Do número da conta fica só o final. O log da rotina é público e mostra só contagens.

- **Investimentos atualizados sozinhos:** a rotina lê também cada investimento (CDB, LCI, LCA, CRI, CRA, Tesouro, fundos, previdência, ações), com o saldo líquido, o bruto, a taxa e o vencimento, as aplicações e os resgates de cada um, e grava o saldo do mês em `bancos_posicoes` (a última leitura do mês fica). Na aba **Investimentos**, o aviso **Conferir e ligar** mostra as posições do banco que ainda não estão ligadas: para cada uma, escolhe-se o investimento daqui que é o mesmo (o site sugere pelo vencimento, pela taxa e pelo nome; com vencimentos diferentes, não sugere; a cópia antiga que o banco às vezes manda do mesmo título vem marcada como "Não acompanhar" e não entra no total), cadastra-se como novo (com a conta de quem é o dinheiro) ou deixa-se de fora. Ligado, o investimento ganha a marca **banco**: o saldo de cada mês, o aplicado e o resgatado vêm do banco toda vez que o painel abre, e o rendimento sai da diferença (o imposto conta como rendimento a menos). Os meses de antes da ligação ficam como estavam. Nada é lançado no caixa: o dinheiro que sai da conta entra pela importação do extrato, como antes. Em **Editar**, desmarcar "Atualizar o saldo pelo banco" desliga (o histórico fica). Os investimentos conjuntos ligados aparecem atualizados também no painel da outra pessoa do casal. Cada pessoa liga os bancos dela no próprio painel.

Ficam nas tabelas `bancos_conexoes` (o site cadastra, renomeia e remove), `bancos_contas`, `bancos_movimentos` e `bancos_posicoes` (gravadas pela rotina; o site só lê e marca o "revisado"). Remover uma conexão apaga as contas e o extrato dela do site; os gastos já importados ficam.

### Caixinhas de provisão

A aba **Caixinhas** guarda dinheiro para gastos futuros (IPTU, IPVA, seguro, viagem, casa). Cada caixinha tem nome, de quem é (só de quem cadastrou ou do casal), tipo (recorrente, que repete todo ano, ou meta única), meta, data alvo e saldo (informado de tempos em tempos em **Atualizar saldo**, como os saldos dos investimentos). Nas do casal, a divisão é 50/50, pela renda do mês de cada um (as entradas do mês nos dois painéis) ou um percentual fixo.

- **Aporte mensal fixo (opcional):** em Nova caixinha ou Editar, um valor que vocês querem guardar todo mês. Ele vira o **Por mês** (sem passar do que falta), ou seja, a sugestão de cada mês no painel de cada um (a parte de cada um, nas do casal), até a data alvo; na recorrente, segue no ciclo seguinte. Se com esse valor a caixinha não chega na meta até a data, a tabela avisa ("assim chega a R$ X na data"). Em branco, o site divide o que falta pelos meses.
- **Quem já aportou o dinheiro inicial (nas do casal):** em Nova caixinha ou Editar, quanto cada um já tinha posto antes de lançar no site (na criação, o saldo acompanha a soma). Com isso, a parte de cada um no **Por mês** é proporcional ao que falta a cada um para chegar na sua parte da meta (pela divisão escolhida), descontado o aporte inicial e os depósitos dele desde o início da caixinha. Ex.: meta R$ 3.000, 50/50, Marcos já pôs R$ 1.000, 10 meses: R$ 200 por mês, R$ 50 do Marcos e R$ 150 da Maria; na data, cada um pôs R$ 1.500. **Paguei** começa um ciclo novo e zera o aporte inicial. Sem aporte inicial informado, fica a divisão de sempre.
- **Tabela:** Caixinha | Tem / Meta (com barra e a marca do esperado) | Falta | Até | Por mês | a parte de cada um, com a linha de total. **Por mês** = (meta − saldo no começo do mês) ÷ meses até a data alvo. **Situação:** em dia, atrasada (saldo abaixo do esperado pelo tempo desde o início) ou completa.
- **O por mês é só sugestão, nada é debitado sozinho:** no balanço do mês, cada caixinha aparece em (−) Caixinhas como "sugestão de R$ X", sem mexer no saldo, com o botão **Vou guardar**. Ele abre o Guardar com o valor sugerido já preenchido, que pode ser trocado (mais, menos); quem não for guardar no mês simplesmente não lança. O depósito com data futura fica previsto e só entra no saldo da caixinha nessa data.
- **Botões:** Nova caixinha, Guardar (lança o depósito; valor livre), Atualizar saldo, Paguei (recorrente: zera o saldo e leva a data alvo um ano à frente), Editar e Arquivar (as arquivadas podem ser reativadas).
- **Sem contar em dobro:** o depósito é um gasto na categoria Caixinhas ligado à caixinha e sai do caixa na linha **(−) Caixinhas** do balanço, como o investimento, fora dos gastos. O gasto pago com o dinheiro da caixinha (**Pago com: caixinha X** no Lançar gasto ou Pix; nunca no cartão) não entra nos gastos nem no caixa do mês: só tira do saldo dela. O saldo mostrado é o informado mais os depósitos e menos os gastos pagos com ela lançados depois da data do saldo.
- **Previsão dos próximos meses e lista de desejos:** cada mês desconta só os depósitos lançados nas caixinhas (inclusive os com data futura); a sugestão não entra. A sobra usada pela lista de desejos segue a mesma regra. Um desejo pode ser ligado a uma caixinha: o "já guardado" vem do saldo dela.
- **Casal:** card "Caixinhas do casal: R$ X guardados · R$ Y por mês" com quanto cada um guarda no mês, e a linha (−) Caixinhas na tabela do mês.
- **Alerta:** caixinha atrasada com 3 meses ou menos até a data aparece na aba, no balanço, no casal e na janela de tarefas (tipo "Caixinhas atrasadas perto da data", configurável em Usuários e permissões).

Fica na tabela `caixinhas` (perfil_id de quem cadastrou, dono pessoal ou casal, divisão e `parte` = % de quem cadastrou, `aporte_mensal` fixo opcional e `aportes_iniciais` = { perfil_id: valor }), com a mesma regra de acesso das finanças; o depósito e o gasto pago com ela têm `financas_gastos.caixinha_id`, e o desejo ligado, `financas_desejos.caixinha_id`.

### Investimentos: onde investir cada aporte

Num grupo da aba **Investimentos**, logo abaixo dos investimentos individuais (e num bloco da visão do casal, com os dois), uma ferramenta educativa para decidir onde aplicar cada aporte entre CDB, LCI, LCA, CRI, CRA, Tesouro e ações (`area/financas-onde-investir.js`). Tudo o que se digita fica em `financas_preferencias.investir` de quem está usando.

- **Regras de cálculo:** IR da renda fixa pelos dias corridos até o resgate (22,5% até 180 dias, 20% até 360, 17,5% até 720, 15% acima), só sobre o ganho; LCI, LCA, CRI e CRA isentos; % do CDI pela taxa diária ((1+CDI)^(1/252) − 1) × percentual, composta nos dias úteis (21 por mês); custódia do Tesouro de 0,20% ao ano sobre o que passa de R$ 10 mil; carência de 9 meses (LCA) e 12 meses (LCI); equivalência em CDB por busca binária; rentabilidade real pelo IPCA do período.
- **Premissas editáveis** (padrão Focus de out/2026): Selic hoje 13,75%, fim de 2026 13,25%, 2027 11,75%, 2028 10,25%, 2029 em diante 10%, interpolada mês a mês; CDI = Selic − 0,10; IPCA 5,0% / 4,1% / 3,7% / 3,5%.
- **1. Comparador rápido:** valor, prazo (meses ou dias) e CDI de hoje fixo ou esperado; cada opção com tipo, índice e taxa; resultado com rendimento bruto, IR, líquido final, líquido ao ano, % do CDI líquido e a equivalência em CDB dos isentos; a vencedora em destaque, uma frase com a diferença e o empate, e os alertas (carência, sem FGC).
- **2. Ranking por prazo** (6 meses a 10 anos): ofertas editáveis (as de exemplo marcadas "exemplo, confira no app"), ordenadas pelo líquido ao ano com o CDI esperado, com o líquido acima da inflação, o valor final, a equivalência em CDB e os selos (FGC, isento, resgate diário, taxa travada, protege da inflação, vence antes do prazo, venda antecipada oscila, só libera em X meses). O card **Decisão próxima** mostra o próximo investimento a vencer e leva o valor dele mais o aporte do mês ao comparador.
- **3. Divisão do aporte do mês:** aporte (o previsto), custo essencial (os gastos essenciais do último mês fechado, dos dois), meses de reserva, % do restante no longo prazo e % de ações; a carteira em reserva (liquidez diária: o campo **Resgate** do cadastro ou o tipo e o nome), médio (até 5 anos), longo (mais de 5 anos, previdência e renda variável) e "falta detalhar"; enquanto a reserva não chega à meta, metade do aporte vai para ela. Cada parte traz a melhor oferta do ranking para o prazo dela.
- **4. O que já temos:** para cada investimento com taxa e vencimento, a equivalência em CDB até o vencimento (CDI esperado, já com a isenção), com o selo boa (110% ou mais), razoável (95% a 110%) ou fraca (menos de 95%); previdência: checar a taxa de administração; sem dados: pedir detalhe ao banco. Também o % isento de IR e a concentração por emissor contra o limite do FGC.
- **5. Ações com aportes mensais:** três cenários acima da inflação contra o Tesouro IPCA+ da lista, em dinheiro de hoje e sem IR, num gráfico de barras com a linha "vocês colocam", e as regras curtas (isenção de R$ 20 mil não vale para ETF).
- Rodapé fixo: "Ferramenta educativa, não é recomendação de investimento. Taxas de exemplo; confira as ofertas reais antes de aplicar."

### Lançamento dividido em mais de uma categoria

No **Classificar** de qualquer lançamento (fatura, gastos do dia a dia) e no **Lançar gasto / Editar gasto**, a opção **Dividir em mais de uma categoria** divide o valor em duas a oito partes, cada uma com valor, categoria, subcategoria e conta (ex.: uma compra no Mercado Livre com um item da casa e um pessoal). A primeira parte fica com o que falta para o total, e o site só salva quando a soma bate. Nas somas por categoria, por essencial e por conta (gastos pagos, gastos do dia a dia, análise da fatura, casal e páginas das empresas e da engenharia), cada parte entra na dela; a parcela de uma compra dividida segue a mesma proporção. As listas mostram o lançamento com a marca "dividido" e as partes. Fica em `financas_ajustes.partes` (lançamentos do projeto e das faturas) e em `financas_gastos.partes` (gastos lançados pelo site).

## Manutenções (antes "Veículos pessoais")

Página `area/veiculos.html` (grupo Pessoal; módulo `veiculos`, liberado para cada pessoa em Usuários e permissões). Controla
as atividades periódicas de qualquer item: veículos e máquinas, bike, equipamento esportivo, piscina, filtro de água,
ar-condicionado, eletrodoméstico, casa, jardim, equipamento, eletrônico ou outro (`GRUPOS_TIPO` em `area/veiculos-regras.js`;
arquivos e tabelas continuam com o nome `veiculos*`). No cadastro, o **controle** pode ser **somente por tempo** (sem leitura:
`veiculos.medidor = 'tempo'`, padrão para o que não é veículo), ou por tempo e km, horas ou os dois. Item só por tempo não
tem marcador nem botão de leitura, não aparece na aba Marcadores e não entra na "Leitura atual" do e-mail; placa, renavam e
combustível só aparecem para veículos. Cada pessoa
vê os próprios itens e os que foram compartilhados com ela (no cadastro, "Quem mais vê e lança neste item");
o administrador vê todos. Quem recebe o compartilhamento lança leituras, serviços e despesas e recebe os avisos; só o dono
altera o cadastro.

- **Visão geral:** um card por veículo com a leitura atual, o uso médio por mês e as próximas preventivas; lista de avisos.
- **Manutenção preventiva:** cada preventiva tem intervalo em meses, km e/ou horas e vence pelo que chegar primeiro. A última
  vez vem do último serviço registrado com ela (antes disso, da data/km/horas informados no cadastro). Antecedência do aviso
  configurável (padrão: 30 dias, 2.000 km ou metade do intervalo se ele for menor, e 10% do intervalo em horas). Com o ritmo de uso, o site também prevê a data da próxima.
- **Planos de manutenção** (aba de mesmo nome): cada plano reúne atividades de um veículo. **Simples** = um item só (ex.:
  "Manutenção preventiva 5.000 km", a cada 5.000 km ou 6 meses); **detalhado** = uma linha por atividade, com a ação
  (inspecionar, trocar, limpar, ajustar, lubrificar, completar, revisão), o intervalo (meses, km, horas: vale o que vencer
  primeiro) e, se diferente, a 1ª vez (ex.: óleo aos 1.000 km e depois a cada 6.000 km). Cada atividade é uma preventiva
  (`veiculos_planos.plano_manutencao_id`); a preventiva solta continua existindo como "avulsa". Contagem: **a partir da última
  vez feita** ou **calendário fixo desde o início** (data/km da entrega; as próximas marcas são início + 1ª vez + k × intervalo,
  como as revisões de concessionária; feita até 25% do intervalo antes da marca, no máximo 45 dias/1.000 km/25 h, vale para ela).
  O plano mostra a **próxima parada** (o que vence primeiro e o que vence junto, até 30 dias ou 1.000 km depois) e o botão
  **Dar baixa**, que abre o registro do serviço com essas atividades marcadas; ao salvar, cada uma ganha o próximo vencimento.
  Modelos prontos em `MODELOS_PLANO` (`area/veiculos-regras.js`): o plano do manual da Honda Elite 125 2025+ (tabela p. 47–49),
  a revisão periódica dessa moto (simples), "Manutenção preventiva 5.000 km", um exemplo detalhado e, para os outros itens,
  revisão anual da bike (simples, 12 meses), bike detalhado, refil do filtro de água (6 meses), ar-condicionado (filtros,
  higienização e revisão) e revisão anual genérica. Dá para copiar um plano
  para outro veículo. Avisos e e-mail: as atividades de um plano saem num aviso só por plano, com a lista do que fazer.
- **Reprogramar preventiva:** botão no cabeçalho do plano (as atividades da próxima parada), nos avisos e em cada atividade.
  Escolhe a nova data (qualquer dia de hoje em diante), um motivo opcional e as atividades; o site pede confirmação. A data
  fica em `veiculos_planos.adiada_para` e vale até a próxima baixa (`adiada_ref` guarda a última vez feita: com um serviço
  novo, o vencimento volta à regra do plano). Só muda o prazo por tempo; km e horas continuam valendo. "Desfazer
  reprogramação" volta à data do plano. O e-mail de aviso traz o link "Reprogramar esta preventiva"
  (`veiculos.html#reprogramar=<id>`, que sobrevive ao login).
- **Marcadores:** leituras de hodômetro (km) e horímetro (horas). Pelo menos uma a cada 3 meses: aos 75 dias o site pede a
  leitura, depois de 90 vira aviso vencido. Os km/horas anotados nos serviços também contam como leitura.
- **Serviços e peças:** preventiva, corretiva e troca de peça, com peças e valores, oficina, nº da nota, preventivas cumpridas e
  anexos (PDF, foto ou XML da NF-e, até 20 MB, espaço privado `veiculos`, uma pasta por pessoa).
- **Despesas:** tudo o que tem valor (serviços e outras despesas: combustível, IPVA, seguro...), por categoria e por mês,
  custo por km e planilha. Cada serviço ou despesa pode ser lançado também como gasto nas Finanças pessoais de quem lança
  (veículo: Transporte; bike e esporte: Saúde › Academia e esporte; eletrônico: Eletrônicos; casa, filtro e o resto: Casa ›
  Manutenção e reparos; `categoriaFinancas`); editar ou excluir aqui atualiza o gasto de lá (`veiculos_servicos.gasto_id`).
- **Avisos:** no Início (card e janela de tarefas pendentes, tipo "Manutenções: preventivas e leituras") e por e-mail pela rotina
  `.github/workflows/alertas-veiculos.yml` (7h30, com reservas às 11h17 e 16h47 porque o GitHub atrasa os agendamentos;
  Gmail, mesmos secrets dos avisos de ART). Um e-mail por pessoa, só quando surge aviso novo (próxima: uma vez, ao entrar
  na antecedência; vencida: no dia e depois uma vez por semana, na primeira rodada de cada semana ISO); o e-mail traz todos
  os avisos em aberto, com NOVO nos que dispararam o envio. A mesma rotina grava a situação de cada pessoa em
  `veiculos_resumo`, e o **informativo diário** do banco (7h, só para o administrador) traz o bloco **Manutenções**: as
  próximas todo dia; as vencidas no dia em que vencem e depois 1x por semana, no mesmo dia da semana (sem data, como só por
  km: às segundas). Aviso de manutenção também faz o informativo sair, mesmo sem demanda ou ART. As contas ficam em `area/veiculos-regras.js` (as mesmas na
  tela e no e-mail). Teste sem banco: `node ferramentas/alertas-veiculos.mjs --teste`.
- Banco: tabelas `veiculos`, `veiculos_marcadores`, `veiculos_planos`, `veiculos_planos_manutencao`, `veiculos_servicos`,
  `veiculos_anexos` e `veiculos_avisos` (no fim de `supabase/schema.sql`).

## Projetos e Arquivos

Página `area/projetos.html` (grupo Profissional; módulo `projetos`, liberado em Usuários e permissões; clientes nunca recebem).
Junta o material de cada projeto num lugar só, em pastas. O primeiro projeto é o **Treinamento MAPS – Caterpillar**
(criado pelo `supabase/schema.sql` quando ainda não há nenhum projeto, já com o link do caderno de anotações do curso no
Google Docs, na pasta "Caderno do treinamento"), para montar o material de treinamento para empresas.

- **Arquivos:** Word, PDF, PowerPoint, Excel, fotos e vídeos curtos, até 50 MB cada (o limite por arquivo do plano gratuito
  do Supabase). Arraste vários de uma vez, escolha a pasta (ex.: Apostila, Apresentações, Exercícios, Fotos, Material de
  venda) e eles ficam no espaço privado `projetos` do Supabase Storage, uma pasta por projeto. Abrir e baixar usam um link
  temporário de 10 minutos, como os outros anexos da área.
- **Links:** Google Docs, Slides, Planilhas, Drive, YouTube, OneDrive ou Canva. Use para o que é editado no Google e para
  vídeos grandes. Quem abre precisa ter acesso ao arquivo no Google.
- Filtro por tipo (documentos, PDF, apresentações, planilhas, fotos, vídeos, links) e busca pelo nome, descrição ou pasta.
  Cada item pode mudar de nome, pasta, descrição ou projeto. Projetos terminados podem ser arquivados.
- Espaço: o plano gratuito do Supabase guarda 1 GB no total (somando os PDFs das ARTs, do caixa e dos veículos).
  Os arquivos entram na cópia de segurança diária da AWS como os demais.
- Banco: tabelas `projetos` e `projetos_arquivos` e o espaço `projetos` (no fim de `supabase/schema.sql`).

### Auditoria de Fragilidade

Página `area/auditoria.html`, aberta pelo botão **Auditoria de Fragilidade** ao lado de "Novo projeto" (mesmo módulo
`projetos`). Replica o método da planilha PT03: cada fragilidade recebe **Criticidade** (Alta 10, Média 5, Baixa 1),
**Prazo** (Curto 10, Médio 5, Longo 1) e **Atuação** (Corporativo 2, Operação 1); o **nível da fragilidade** é a soma
(3 a 22), mostrado com faixa de prioridade (Crítica 18+, Alta 14–17, Média 9–13, Baixa até 8).

- Quantas fragilidades forem necessárias por auditoria, a partir de 45 **temas sugeridos** (as 23 fragilidades do relatório
  PT03-01 a 23, com texto e classificação originais, e um tema para cada item dos checklists PT01 e PT02) ou em branco.
- **Checklist da visita** PT01-00 e PT02-00 (avaliado, Ótimo/Bom/Regular, comentários), salvo automaticamente, com
  "+ Fragilidade" em cada item.
- **Matriz de melhorias**: matriz de prioridade Criticidade × Prazo, tabela apontamento × sugestão de melhoria × base técnica
  e matriz de relação apontamento × referência (normas ABNT/ISO/IEC/EN, NRs, manuais do fabricante). As referências ficam
  em `area/auditoria-modelo.js` e são sugestões do modelo: os relatórios originais não citam normas.
- Planilha (CSV) e impressão/PDF. Banco: tabelas `auditorias` e `auditorias_fragilidades` (fim de `supabase/schema.sql`).

## Finanças das empresas

Uma página para cada empresa com que você tem movimento financeiro (onde trabalha, ou que paga as ARTs que você tira), com entrada própria no menu e card no início. Os **nomes das empresas ficam só no banco**: o código do site é público e não cita nenhuma empresa. Cadastre, renomeie ou remova pelo botão **Empresas** da página.

- **Lançamentos com a empresa:** receita é o que a empresa paga a você (reembolso, taxa de ART, salário, bônus); despesa é o que você pagou pela empresa ou para ela. Com vencimento, recebido em, situação (a receber, atrasado), resumo mensal e exportação em planilha, como no Controle financeiro, mas separado dele: não entra no lucro da engenharia nem no painel gerencial.
- **ARTs tiradas para a empresa:** as ARTs marcadas com ela no Controle de ART, com a taxa e um botão para lançar o reembolso.
- **Pagos com o seu dinheiro:** os lançamentos das Finanças pessoais que você marcou com a conta da empresa ou com uma conta unida de que ela faz parte (ex.: um hotel pago no seu cartão). "Lançar a receber" cria o valor a cobrar; depois aparece "já lançado".
- Empresa com lançamentos não pode ser removida (os lançamentos iriam para a engenharia). Remover uma empresa deixa as ARTs dela sem empresa.

### Caixa das empresas

Para o dinheiro que as empresas adiantam (`area/caixa.html`, no menu e no início no lugar dos cards das empresas que fazem parte dele). As empresas escolhidas dividem um caixa só: cada despesa sai classificada para uma delas, mas o saldo é um. Em **Configurar**, escolha as empresas, o saldo inicial total e a data dele, o que já estava com cada colaborador nessa data (**Já com colaboradores**: entra como adiantamento na data do saldo inicial, sai do disponível e fica com ele) e o saldo de hoje na conta separada do caixa. Um movimento com data antes do saldo inicial avisa na hora que não vai contar.

- **Painel, ao abrir:** o **saldo estimado das empresas** (o que deveria estar na conta mais o antecipado a colaboradores, menos o que falta reembolsar a eles), o **antecipado a colaboradores** (quanto com cada um), **na conta do caixa** (o saldo informado e quanto deveria ter: o saldo estimado menos o antecipado), o **usado no pessoal, a repor** (a diferença entre o que deveria estar na conta e o saldo informado), **a aprovar** e os **gastos do período** (este mês, mês passado, este ano ou desde o saldo inicial).
- **Classificação das despesas:** RDV (relatório de despesas de viagem) ou FC (ficha de custo) de cada empresa, com a sigla dela (ex.: RDV V, FC T, pela primeira letra do nome), ou outra despesa. Os gastos do período aparecem por classificação.
- **Importar RDV ou ficha de custo:** a planilha (.xlsx) é lida no navegador. Cada aba preenchida vira um documento, com o total, a empresa (pelo título do RDV ou pelo nome do arquivo), os itens (do RDV: discriminação, placa, quantidade e valor; da ficha: centro de custo, placa e valor), a obra, a origem e o destino e as observações. O RDV com o nome de outra pessoa é a prestação de contas de um colaborador. Confira a classificação, o valor e a data. O arquivo fica anexado, e o mesmo documento importado de novo aparece desmarcado. PDF e foto também podem ser anexados, com o valor digitado.
- **Aprovado:** a despesa importada fica **a aprovar**, fora do saldo, até você marcar a caixa Aprovado (no quadro A aprovar ou na lista). Desmarcar tira do saldo de novo. A despesa lançada à mão já vem aprovada.
- **Colaboradores:** adiantar sai do caixa e fica com o colaborador. O RDV dele, aprovado, abate o adiantamento sem sair do caixa de novo. Se ele gastou mais do que recebeu, aparece **a reembolsar** (com o botão Reembolsar já com o valor); se sobrou, **Devolução** traz o dinheiro de volta ao caixa.
- **Entradas:** o dinheiro que uma empresa manda para o caixa (adiantamento ou reposição).
- **Resumo do acerto (fechamento com o financeiro):** o relatório que vai junto com as notinhas e os comprovantes. É montado do sistema para o período desde o último acerto (ou do saldo inicial) até hoje e abre para conferir e **alterar qualquer valor** (saldo inicial, entradas, cada despesa com tipo, data, descrição e valor, o pendente com cada colaborador e a empresa dele, o saldo da conta), com avisos de inconsistência (diferença para o sistema, despesa sem empresa, conta diferente do disponível). Separa RDV e ficha de custo de cada empresa, mais o pendente de acerto (o que está com colaboradores), com o detalhamento por tipo como na planilha. Sai como imagem (PNG) ou para imprimir/PDF; nada no caixa muda. **Acerto realizado** guarda a data (o próximo resumo começa no dia seguinte) e para o lembrete do mês.
- **Fechamento do acerto:** botão **Fechamento do acerto (PDF)** no topo do Caixa (ou o link `area/caixa.html#fechamento`, que o e-mail usa): confere e altera os valores, e **Imprimir ou PDF** abre a impressão (escolha "Salvar como PDF" para anexar no e-mail); **Baixar imagem** gera PNG.
- **Lembrete do acerto (até o dia 20):** do dia 17 ao 20, o informativo diário por e-mail traz no alto o bloco "Acerto de caixa – financeiro …" (RDV e ficha de custo de cada empresa no período e o pendente com colaboradores) e o assunto começa com ACERTO DE CAIXA; nesses dias o e-mail sai mesmo sem demanda ou ART. No caixa, um aviso aparece a partir do dia 17, e a partir do dia 20 o acerto entra nas tarefas pendentes ao entrar (para quem recebe a tarefa do caixa). O menu do aviso tem **Lembrar amanhã**, **Acerto realizado** e **Descartar lembrete** (valem também para o e-mail). Estado em `caixa_config.acerto`; código em `area/caixa-fechamento.js`.
- **Conferir com a planilha:** para o período em que a planilha de controle paralelo (fluxo de caixa em .xlsx) ainda é mantida. O site lê, no navegador, o último bloco (o mais à direita) da última aba com as colunas INICIAL, DESPESAS e SALDO ATUAL: cada valor com o tipo ao lado (RDV V, FC T, Empréstimo) e a nota (no empréstimo, o colaborador, pelo nome ou pela inicial: R, H). Mostra, planilha × site, o empréstimo de cada colaborador e o **disponível para uso** (INICIAL − DESPESAS, o que deveria estar na conta), as despesas que estão na planilha e não no site (para lançar, aprovadas, com a data do dia) e as do site que não estão na planilha. Ao confirmar, lança o acerto de cada colaborador (adiantamento ou devolução) e o ajuste do disponível (entrada ou outra despesa), com a planilha anexada. Leitura em `area/caixa-conferencia.js`.
- A lista de movimentos é a do caixa atual (desde o saldo inicial), com a busca, os filtros (classificação, empresa e aprovação) e quanto deveria estar na conta depois de cada movimento. Os movimentos de antes do saldo inicial (notas de caixas passados, já acertadas) ficam registrados com o anexo, não contam e aparecem só em **Situação → Caixa anterior**. Os nomes das empresas e dos colaboradores ficam só no banco.

## Painel gerencial

Fica em `area/painel.html`. Cada bloco aparece só para quem tem permissão no módulo correspondente. Escolha o período no alto (este ano, este mês, últimos 12 meses, ano anterior ou todo o período). Cada indicador leva ao recurso correspondente.

- **ARTs:** ativas, próximas do vencimento (fim previsto nos próximos 45 dias), vencidas sem baixa e alertas pendentes.
- **Financeiro:** lucro líquido (com a margem), total recebido, gastos totais, a receber, em atraso e ticket médio. Os valores do período seguem o regime de caixa: contam a data em que o dinheiro foi recebido ou pago.
- **Demandas:** em aberto, propostas aguardando resposta (com o valor), taxa de aprovação das propostas, carteira aprovada (aprovadas e em execução) e prazos vencidos.
- **Gráfico** do recebido e do gasto por mês (com "Ver em tabela"), **receita por tipo de serviço** e listas de ARTs a vencer, prazos das demandas e recebimentos em atraso.

## Controle financeiro

O dinheiro da engenharia que você faz por conta própria (autônomo). Os lançamentos com as empresas ficam nas páginas delas.

- **Receitas e despesas** com categoria, cliente ou fornecedor, valor, data do serviço, vencimento, data de recebimento/pagamento e forma de pagamento.
- **Pagos com o seu dinheiro:** os lançamentos das Finanças pessoais marcados com a conta "engenharia (autônomo)", com o botão para lançar como despesa da engenharia.
- **Ligação com a ART e com a demanda:** ao escolher a ART, a receita puxa o cliente e o valor do contrato; a despesa "Taxa de ART" puxa a taxa. Dentro de cada ART e de cada demanda há botões para lançar a receita ou a taxa direto.
- **Situação automática:** recebido/pago, a receber/a pagar e atrasado (vencimento passado sem recebimento).
- **Resumo mensal** (recebido, gastos e resultado de cada mês) e **exportação em planilha**.
- Valores podem ser digitados como `2.800`, `2.800,50` ou `2800`.

## Controle de demandas

- Cada **solicitação de cliente**, com serviço, cliente, contato, cidade, origem (site, WhatsApp, e-mail, telefone, indicação), valor da proposta e ART vinculada.
- **Etapas:** recebida → proposta enviada → aprovada → em execução → concluída (ou não aprovada). Ao mudar a etapa, a data correspondente é registrada.
- **Pedidos do site viram demanda sozinhos:** cada pedido do formulário de contato entra como demanda na etapa *Recebida*, com o prazo de resposta no próximo dia útil e os dados do equipamento e a mensagem nas observações (o banco faz isso ao gravar o contato). **"Colar e-mail do site"** fica para e-mails antigos do formulário.
- **Acompanhamento (alerta em tela):** como o resumo dos vencimentos das ARTs, abre ao entrar sempre que houver demanda em andamento (de recebida até em execução), com cartões por etapa, as demandas com prazo vencido e, para cada uma, os dias corridos desde a chegada, os dias na etapa, o prazo e o **próximo passo** (responder o cliente, cobrar a proposta, emitir a ART, concluir o serviço). O botão **Acompanhamento** reabre; o próximo passo também aparece no alto de cada demanda, e os dias corridos, na lista. As demandas em andamento também entram nas tarefas pendentes do início.
- **Informativo diário por e-mail:** todo dia às 7h (Brasília, antes do horário comercial), o banco manda para `mvszanette@gmail.com` o **INFORMATIVO DIÁRIO**, com as demandas em andamento (o mesmo conteúdo do acompanhamento) e as ARTs que pedem baixa ou ação (contagens, alertas do dia — 30 e 7 dias antes, no dia e uma vez por semana depois de vencida — e, para cada ART, o fim, a ação escolhida e o próximo passo). Chega enquanto houver demanda em andamento, ART pedindo ação, acerto de caixa a lembrar ou manutenção a avisar (bloco Manutenções, de `veiculos_resumo`). O envio é agendado no próprio Supabase (`pg_cron`, tarefa `informativo-diario`). Pelo Resend (chave `resend_api_key` no Vault) vai em HTML, com um banner feito das fotos do site (`img/informativo/`, uma por dia) no alto e também anexado; sem ela, vai em texto pelo Web3Forms (chave `web3forms_key` no Vault). Para conferir sem enviar: `select public.informativo_diario(false);` no SQL Editor. Os alertas de ART por e-mail passaram a vir só daqui: a rotina "Alertas de ART" do GitHub continua sem as chaves e não envia nada.
- **Prazos e lembretes:** o prazo aparece no painel e no acompanhamento.
- Bloco **Financeiro** em cada demanda, com o que já foi recebido e o que falta receber, e **exportação em planilha**.

## Base de clientes e portal do cliente

**Base de clientes** (`area/clientes.html`, para quem tem o Controle de demandas ou o de ART): cada empresa ou pessoa atendida, com CPF/CNPJ, telefone, cidade e os **e-mails de acesso ao portal**. A ficha do cliente mostra quem já tem acesso (com o botão **Convidar para acompanhar** para os outros), as solicitações (as demandas ligadas a ele ou com um dos e-mails dele), as ARTs que ele acompanha e os arquivos enviados para ele. **Trazer das demandas** cria os clientes a partir das demandas que ainda não têm cliente da base (agrupadas pelo nome) e liga as demandas a eles. Demanda nova com o e-mail de um cliente da base (inclusive a do formulário do site) se liga sozinha a ele.

**Convite depois do formulário:** cada pedido do site faz o banco mandar ao cliente o e-mail **"Recebemos seu pedido – acompanhe pelo site"**, com o botão **Criar meu acesso** (o convite do Supabase). Quem clica cria a senha na própria tela de login e entra como **Cliente**, já liberado, com **Meus pedidos** e **Arquivos e ARTs**. Quem não quiser ignora o e-mail. Para quem já tem acesso, o convite não sai de novo. O mesmo convite sai pelo botão na demanda e na ficha do cliente (por exemplo, para pedidos que chegaram pelo WhatsApp). O link vale 24 horas; vencido, a tela de login orienta a usar **Esqueci a senha**.

**O que o cliente vê** (nunca os módulos profissionais, nem as observações internas, os prazos internos ou o financeiro):

- **Meus pedidos:** cada demanda dele com a linha do tempo (pedido recebido, proposta enviada, aprovada, em execução, concluída, com as datas), o que esperar da etapa, o **recado para o cliente** escrito na demanda, o valor da proposta (a partir da proposta enviada), a ART do serviço e os arquivos do pedido.
- **Arquivos e ARTs:** os arquivos disponibilizados para ele, para baixar, e as **ARTs ativas que ele acompanha** (número, local, início, fim previsto, situação e o PDF).

**Na demanda (equipe):** campo **Cliente da base**, campo **Recado para o cliente** (as Observações continuam internas) e, embaixo, o acesso ao portal (quem tem acesso e o convite) e **Arquivos para o cliente baixar**: envie um ou vários arquivos (até 50 MB cada, qualquer tipo) com uma descrição; a lista mostra se o cliente já baixou, quantas vezes e quando. Na ficha do cliente dá para enviar arquivos que não são de uma demanda.

**ART acompanhada pelo cliente:** ao cadastrar ou importar uma ART nova, o sistema pergunta **"Esta ART será acompanhada ou monitorada por algum cliente?"**. **Sim** abre a configuração: o cliente da base (sugerido pelo CNPJ ou pelo nome do contratante; dá para criar um novo ali mesmo), **Avisar o cliente por e-mail antes do vencimento** (ligado), quantos **dias antes do fim previsto** (30) e, se quiser, outros e-mails para o aviso (vazio: os do cliente). Na importação de várias ARTs, a pergunta vale para o lote. Depois, cada ART tem o bloco **Acompanhamento pelo cliente**, com o botão **Configurar acompanhamento**. A ART aparece no portal do cliente enquanto não for baixada nem arquivada.

**Aviso de vencimento para o cliente:** a rotina do GitHub **Avisos de ART para clientes** (`ferramentas/avisos-clientes.mjs`, todo dia às 8h de Brasília) manda **um** e-mail pelo seu Gmail quando faltam os dias escolhidos (ou menos) para o fim previsto, com cópia oculta para você, e guarda a data do envio. Se o fim previsto mudar (prorrogação), o aviso volta a valer para a data nova. Para conferir sem banco e sem envio: `node ferramentas/avisos-clientes.mjs --teste`.

### Ligar o portal (uma única vez, ~15 minutos)

1. **Rode de novo o `supabase/schema.sql`** no SQL Editor do Supabase (cria a base de clientes, os arquivos, as ARTs acompanhadas e o convite).
2. **Senha de app do Google:** em [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) (precisa da verificação em duas etapas ligada), crie uma senha de app com o nome "Site" e copie os 16 caracteres.
3. **E-mail do Supabase pelo Gmail:** em **Authentication → Emails → SMTP Settings**, ligue *Enable custom SMTP* e preencha: *Sender email* `mvszanette@gmail.com`, *Sender name* `Marcos Zanette – Engenharia Mecânica`, *Host* `smtp.gmail.com`, *Port* `465`, *Username* `mvszanette@gmail.com`, *Password* a senha de app. Salve. (Isso também faz o **Esqueci a senha** funcionar para todos, não só para você.) Em **Authentication → Rate Limits**, suba *Rate limit for sending emails* para 30 por hora.
4. **Texto do convite:** em **Authentication → Emails → Templates → Invite user**, cole o assunto e o corpo de `supabase/emails/convite-cliente.html`.
5. **Chaves do convite no Vault:** em **Project Settings → API Keys**, copie a *secret key* (`sb_secret_…`) e rode no SQL Editor:
   `select vault.create_secret('https://dhhwxzvcvzgvxejnyczn.supabase.co', 'supabase_url');`
   `select vault.create_secret('sb_secret_…', 'service_role_key');`
6. **Aviso das ARTs:** no GitHub, **Settings → Secrets and variables → Actions → New repository secret**: `GMAIL_USUARIO` = `mvszanette@gmail.com` e `GMAIL_SENHA_APP` = a senha de app. (`SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` já estão lá, da cópia de segurança.)
7. **Teste:** faça um pedido pelo formulário do site com outro e-mail seu; o convite deve chegar em 1 minuto. Para o aviso de ART, rode a rotina em **Actions → Avisos de ART para clientes → Run workflow**.

Sem os passos 3 a 5, o portal funciona para quem você cadastrar à mão (Usuários e permissões, perfil Cliente), só o convite não sai. Sem o passo 6, a rotina roda e não envia nada.

## Controle de ART

- **Importa PDFs com leitura automática** (só PDF, até 20 MB por arquivo): ART individual do CREA-MG e do CREA-RJ, e o relatório "ARTs (Todas)" do CREA-MG (várias ARTs de uma vez). O CREA-SP ainda não tem leitor (falta um PDF de exemplo); por enquanto, cadastre manualmente.
- **Resumo dos vencimentos ao entrar:** sempre que o Controle de ART abre, uma janela mostra quantas ARTs estão **vencidas sem baixa**, quantas **vencem nos próximos 30 dias** e quantas **vencem em 31 a 90 dias** (três meses), com o indicador de ação, a lista de cada grupo e quantas ainda estão sem ação definida. Cada número leva para a lista filtrada; o botão **Vencimentos** reabre a janela. A ART baixada ou arquivada não entra: ela não vence mais.
- **Indicador "precisam de baixa ou ação":** no alto da página, quantas ARTs (vencidas, vencendo em até 30 dias ou com uma ação ainda a fazer) esperam uma decisão, separadas em **sem ação definida**, **a dar baixa** e **aguardando substituta, complementar ou nova ART**. **Ver as …** filtra a lista; **Só as sem ação** mostra as que ainda não têm ação. Aparece também no início e nas tarefas pendentes (`art.html#acao` abre direto essa lista).
- **Ação para cada ART:** uma caixa de seleção, na lista, na janela dos vencimentos e na ficha da ART, com **dar baixa (obra ou serviço concluído)**, **emitir ART substituta**, **emitir ART complementar**, **emitir nova ART** ou **arquivar** (quando não há substituta, complementar ou nova que a continue), e os passos de cada uma. A sem ação aparece em destaque. Arquivar guarda o dia e tira a ART dos vencimentos, dos alertas e do indicador; escolher outra ação volta a acompanhá-la. Importada como "nova ART vinculada", a substituta deixa a anterior **baixada por substituição** e a nova ART deixa a anterior **arquivada**.
- **Seleção em lote:** marque as ARTs na lista (ou todas as da lista, pela caixa do cabeçalho) e aplique uma ação a todas de uma vez, por exemplo arquivar as antigas.
- **Quadro de ARTs:** vencidas sem baixa, que vencem em até 30 dias, em 31 a 90 dias, ativas e baixadas ou arquivadas, com busca e filtros por CREA, situação, para quem foi tirada, **cliente**, **ano de registro** e **ação** (inclusive "sem ação definida"). A lista abre **em aberto** (sem as baixadas e as arquivadas); a situação "Baixadas e arquivadas" ou "Todas" mostra as outras.
- **Ordenar a lista:** clicar no cabeçalho de uma coluna (ART, CREA, Cliente, Para, Serviço, Início, Fim previsto ou Situação) ordena as ARTs filtradas do menor para o maior; outro clique inverte. A seta ▲/▼ mostra a coluna e o sentido. As datas ordenam como datas, e as ARTs sem o dado ficam sempre no fim. Sem nenhum clique, a lista segue a ordem padrão (situação e fim previsto).
- **Análise**, que segue os filtros e conta todas as ARTs emitidas (inclusive baixadas e arquivadas, quando nenhuma situação está escolhida): ARTs **por cliente** (a matriz e as filiais juntas pela raiz do CNPJ, com as vencidas, as baixadas ou arquivadas e o valor dos contratos; clicar no cliente filtra a lista), **por ano de registro** e CREA, as **atividades (TOS) mais frequentes** e para quem foram tiradas. A exportação em planilha leva a ação, a taxa paga e a data do arquivamento e segue os filtros.
- **Tirada para:** uma **empresa** cadastrada (ela paga a taxa; os lançamentos da ART vão para a página da empresa) ou um **cliente particular** seu (o serviço e a taxa ficam no Controle financeiro da engenharia). Aparece na coluna "Para", no filtro, na exportação e, na importação de PDFs, dá para marcar todas as ARTs do arquivo de uma vez.
- **Taxa já paga:** marcada na ficha da ART (pela empresa, pelo caixa das empresas ou por você). Na página da empresa, a ART com a taxa paga aparece como "taxa paga", sem o botão de lançar reembolso.
- **Alertas** na plataforma (sino) e por e-mail, com base no **fim previsto** da ART:
  - 30 dias antes: "Daqui a 30 dias a ART nº … do cliente … vencerá (fim previsto em …)."
  - 7 dias antes e no dia;
  - depois de vencida, uma vez por semana até a baixa ser registrada ou a ART ser arquivada.
- **Baixa em dois passos:** primeiro **sinalizar** (ação "Dar baixa": a ART fica em "a dar baixa" no indicador, nos alertas e no informativo); depois de dar a baixa no portal do CREA, **registrar** com o botão **Registrar baixa**, que aparece ao lado da ação na lista e no resumo dos vencimentos, e também na ficha da ART. Quem já deu a baixa no CREA escolhe **"Registrar a baixa agora (já feita no CREA)"** na própria caixa da ação (os dois passos de uma vez), inclusive para várias ARTs marcadas na lista. O registro pede a data da baixa no CREA (hoje ou antes), o motivo (conclusão ou interrupção) e a confirmação "Já dei a baixa no portal do CREA"; a ART fica baixada e sai dos vencimentos, dos alertas, do indicador e do informativo. **Desfazer baixa**, na ficha da ART, volta a deixá-la em "a dar baixa".
- **Vínculo entre a ART anterior e a nova** (renovação, substituta ou complementar; a substituta deixa a anterior baixada por substituição) e **"Copiar dados para nova ART"**, para colar no portal do CREA.
- **Exportação em planilha (CSV)**, que também serve como cópia de segurança.

A emissão e a baixa da ART continuam sendo feitas no portal de cada CREA. Nenhum dos três CREAs oferece integração oficial para sistemas externos; por isso a plataforma trabalha com os PDFs.

## Modo demonstração

Enquanto `area/config-area.js` estiver vazio, a área restrita funciona em **modo demonstração**: a tela de login aparece, mas **qualquer usuário e senha entram**; os dados ficam só no navegador em uso e os e-mails não são enviados. Serve para testar as telas. O acesso só fica protegido de verdade depois de ativar o Supabase (abaixo).

## Ativar de verdade (uma única vez, ~20 minutos)

### 1. Supabase (banco de dados e login – gratuito)

1. Crie a conta em [supabase.com](https://supabase.com) e um projeto (região **South America (São Paulo)**). Guarde a senha do banco.
2. Em **SQL Editor**, cole todo o conteúdo de `supabase/schema.sql` e clique em **Run** (com o seletor ao lado do botão em **Primary Database**). Depois de atualizações do site, rode de novo: o script só cria ou ajusta o que falta e não apaga dados. Se a área mostrar "O banco de dados precisa ser atualizado", é este passo.
3. Em **Authentication → Users → Add user**, crie o seu usuário (e-mail e senha, marcando *Auto Confirm User*). No primeiro login, ele vira o administrador da área.
4. Em **Authentication → Sign In / Providers**, **desative "Allow new users to sign up"**: assim ninguém mais consegue criar conta.
5. Em **Authentication → URL Configuration**:
   - *Site URL*: `https://mvzanette.github.io/`;
   - *Redirect URLs* → **Add URL**: `https://mvzanette.github.io/area-restrita.html` (para onde volta o link de "Esqueci a senha").
6. Em **Project Settings → API Keys**, copie:
   - **Project URL** e a chave **Publishable** (`sb_publishable_…`, ou a **anon public** nos projetos antigos) → cole em `area/config-area.js`;
   - a chave **Secret** (`sb_secret_…`, ou a **service_role** nos projetos antigos) → **não** coloque no site; ela vai só para o GitHub (passo 3).

### 2. Resend (envio dos e-mails – gratuito até 3.000/mês)

1. Crie a conta em [resend.com](https://resend.com) com o e-mail que vai receber os alertas.
2. Em **API Keys**, crie uma chave e copie.
   Sem domínio próprio, o Resend envia apenas para o e-mail da própria conta, o que basta para os alertas.

### 3. GitHub (rotina diária)

Em **Settings → Secrets and variables → Actions**:

- aba **Secrets** → *New repository secret*: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY` e `ALERTA_EMAIL` (o e-mail que recebe os alertas);
- aba **Variables** → `ALERTA_LINK` = `https://mvzanette.github.io/area/art.html` (link do e-mail; se não houver login, pede a senha e depois abre o Controle de ART).

Para testar na hora: **Actions → Alertas de ART → Run workflow**. Depois disso a rotina roda todo dia às 8h (Brasília).

Observações:

- A rotina agendada roda a partir da branch principal do repositório.
- Em repositório público, o GitHub pausa rotinas agendadas depois de 60 dias sem nenhuma alteração no repositório. Ele avisa por e-mail antes; basta clicar em **Enable workflow** em *Actions*.
- A execução diária também mantém o projeto do Supabase ativo (o plano gratuito pausa projetos parados por uma semana).

### 4. Cópia de segurança na AWS (diária, ~15 minutos para configurar)

Todo dia às 3h17 (Brasília) o GitHub Actions (`.github/workflows/backup-aws.yml`, com `ferramentas/backup-aws.sh`) copia do Supabase as tabelas do site em SQL, os logins, uma planilha CSV por tabela e os arquivos guardados (PDFs e anexos). Ele compacta tudo num `.7z` com senha (AES-256, com os nomes dos arquivos também protegidos) e envia para um bucket S3 privado na sua conta AWS: `diario/copia-AAAA-MM-DD.7z` e, no dia 1º, também `mensal/copia-AAAA-MM.7z`. O log do GitHub é público, por isso ele mostra só contagens e tamanhos. O custo do S3 para esse volume fica em centavos por mês.

1. **Conta AWS pessoal** (não a da empresa) em aws.amazon.com. Ative a verificação em duas etapas (MFA) no usuário principal.
2. **S3 → Create bucket:** um nome único (ex.: `mz-copias-2026`), região **South America (São Paulo) `sa-east-1`**. Deixe ligado *Block all public access* e a criptografia padrão (os dois já vêm assim).
3. **No bucket → Management → Create lifecycle rule:** prefixo `diario/` e *Expire current versions of objects* após **35 dias**. As cópias de `mensal/` ficam guardadas.
4. **IAM → Users → Create user** `copia-site`, sem acesso ao console. Em *Permissions → Create inline policy → JSON*, cole a política abaixo (troque o nome do bucket). Ela só deixa **enviar** arquivos: quem tiver essas chaves não consegue ler nem apagar as cópias. Depois, em *Security credentials → Create access key* (*Application running outside AWS*), copie as duas chaves.

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [{ "Effect": "Allow", "Action": ["s3:PutObject", "s3:AbortMultipartUpload"], "Resource": "arn:aws:s3:::mz-copias-2026/*" }]
   }
   ```

5. **Supabase:** em *Project Settings → Database*, redefina a senha do banco (*Reset database password*). Depois, no botão **Connect** do topo, copie a URI do **Session pooler** e troque `[YOUR-PASSWORD]` pela senha nova. Use o Session pooler porque os servidores do GitHub não alcançam a conexão direta. A senha do banco não é usada pelo site, então trocá-la não afeta nada.
6. **GitHub → Settings → Secrets and variables → Actions:**
   - *Secrets*: `SUPABASE_DB_URL` (a URI do passo 5), `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` e `BACKUP_SENHA`. A `BACKUP_SENHA` é a senha das cópias: use uma senha longa e guarde-a num gerenciador de senhas, porque **sem ela as cópias não abrem** e ninguém consegue recuperá-la. `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` são os mesmos dos alertas.
   - *Variables*: `BACKUP_BUCKET` = nome do bucket e `AWS_REGION` = `sa-east-1`.
7. **Testar:** *Actions → Cópia de segurança na AWS → Run workflow*. Quando ficar verde, o arquivo aparece em `diario/` no bucket.

Se der erro, o GitHub avisa por e-mail. Enquanto nada da AWS estiver configurado, a rotina só registra "ainda não configurada" e não falha. Se algum arquivo guardado não baixar, a cópia é enviada assim mesmo, com a lista em `FALHAS.txt`, e a execução fica vermelha para avisar.

**Abrir uma cópia:** no S3, baixe o `.7z` (*Download*) e abra com o 7-Zip (Windows) ou o Keka (Mac), usando a `BACKUP_SENHA`. Dentro há `banco-site.sql`, `logins.sql`, a pasta `planilhas/` (abre no Excel) e a pasta `arquivos/`, com os PDFs e anexos. O `LEIAME.txt` explica como restaurar num projeto novo do Supabase: rodar `logins.sql`, depois `banco-site.sql` e o `supabase/schema.sql`, e enviar a pasta `arquivos/`.

### 5. Bancos conectados (Open Finance pelo Meu Pluggy, ~15 minutos)

1. Rode de novo `supabase/schema.sql` no SQL Editor do Supabase (cria as tabelas dos bancos).
2. Crie a conta em [meu.pluggy.ai](https://meu.pluggy.ai) e conecte os bancos (o próprio banco pede a autorização do Open Finance).
3. Em [dashboard.pluggy.ai](https://dashboard.pluggy.ai), crie a conta de desenvolvedor. Em **Customization → Connectors**, ative o **MeuPluggy**. Em **Applications**, crie uma aplicação de desenvolvimento e copie o **Client ID** e o **Client Secret**.
4. No GitHub: **Settings → Secrets and variables → Actions → New repository secret**: `PLUGGY_CLIENT_ID` e `PLUGGY_CLIENT_SECRET` (os `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` dos alertas já servem).
5. Na aplicação do Pluggy, abra **Demo**, conecte o **MeuPluggy** com a sua conta e autorize cada banco. Em **Connected Items**, copie o **itemId** de cada banco.
6. No site: **Finanças pessoais → Bancos → Conectar banco**, cole o itemId e dê um nome. Cada pessoa cadastra os dela no próprio painel (outra pessoa usa a conta Meu Pluggy dela e autoriza na mesma aplicação).
7. Para ver na hora: **Actions → Bancos conectados → Run workflow**.

Sem os secrets do Pluggy, a rotina só avisa que não está configurada e termina sem erro. Para renovar a autorização (a cada ano), repita o passo 5.

## Segurança e privacidade

- O código do site é público, mas os dados não: ficam no Supabase, protegidos pelo login e por regras de acesso no banco. Só entra quem tem cadastro ativo, cada módulo só abre para quem tem permissão e clientes nunca acessam os módulos profissionais. Os PDFs ficam em armazenamento privado.
- As finanças pessoais ficam no banco, um painel por pessoa: só a própria pessoa, quem forma casal com ela nas finanças e o administrador (que faz a importação) acessam. A carteira de investimentos conjunta aparece só nos painéis em que o administrador a incluiu. Os gastos e as entradas lançados (com os descontos do holerite), a classificação, a lista de categorias e os PDFs das finanças seguem a mesma regra (cada pessoa só os próprios). Um desejo de compra aparece também para a pessoa que vai comprar ou dividir a compra. Nenhum valor, nome ou cartão fica no código do site.
- **RLS (Row Level Security) ativo em todas as tabelas.** A chave pública do site (anon) fica visível no código, como em todo site estático, e por isso não lê nem grava nada nas finanças: as regras só liberam linhas para quem está logado e tem acesso (a única exceção é o envio do formulário de contato, que só insere). As permissões padrão que o site não usa (TRUNCATE, TRIGGER e REFERENCES, que o RLS não cobre) foram retiradas de anon e authenticated.
- Os nomes das empresas e dos clientes ficam só no banco, e as finanças das empresas só abrem para quem tem esse módulo (nunca para clientes).
- Os espaços de arquivos (PDFs das ARTs e das finanças) só aceitam PDF, até 20 MB.
- **Nunca** coloque PDFs de ART, relatórios ou planilhas exportadas dentro do repositório (o `.gitignore` já bloqueia `.pdf`, `.csv` e `.xlsx`).
- A chave Secret (`sb_secret_…` ou `service_role`) dá acesso total ao banco: guarde-a só nos *Secrets* do GitHub, no `SUPABASE_SERVICE_ROLE_KEY`.
- As cópias de segurança na AWS saem compactadas com senha antes de deixar o servidor do GitHub, e a chave da AWS usada pela rotina só consegue enviar arquivos (não lê nem apaga). Senhas e chaves ficam só nos *Secrets*, nunca no repositório nem no chat.

## Testes locais

```
node ferramentas/alertas-art.mjs --teste   # simula o e-mail do dia com dados fictícios
python3 ferramentas/versionar_area.py      # depois de alterar arquivos da área restrita, antes de publicar
```

O `versionar_area.py` atualiza, em cada página da área, a versão dos estilos e dos módulos (import map). Assim, depois de publicar, o navegador busca os arquivos novos de uma vez, sem misturar com cópias antigas em cache. O GitHub Pages ainda guarda as páginas por até 10 minutos: se a área parecer antiga logo depois de publicar, aperte **Ctrl+F5**.
