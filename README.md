# Primalis

RPG de criaturas para Discord: capture, cuide, treine, batalhe e troque **primais**, criaturas elementais originais. Toda a interface usa **Components V2** e **emojis personalizados** (roxo com branco), criados pelo próprio bot. As imagens são geradas na hora e se atualizam a cada ação, inclusive a cada turno das batalhas.

## Como se joga

O jogo inteiro fica em **um comando só**: **`/jogar`** (ou **`p!jogar`**, ou **`@Primalis jogar`**).

- Na primeira vez, ele abre a escolha do primal inicial.
- Depois, abre a **central do treinador**: avisos com ação rápida (ovo pronto, recompensas, diário), botões agrupados em Aventura, Primais e Treinador, e o menu **Mais sistemas** (Mercador, Conquistas, Códex, Ranking, PvP, Trocas, Ajuda).

Também existem:

- **`/perfil`** (ou **`p!perfil @alguém`**): o perfil de treinador, com imagem gerada e abas de Resumo, Equipe, Conquistas e Missões.
- **`/ping`** (ou **`p!ping`**): latência do bot, do Discord e do banco de dados, com imagem.
- **`/painel`**: a configuração do servidor, só para administradores.

## O que o jogo tem

| Sistema | Onde fica na central | Resumo |
|---|---|---|
| Início | `/jogar` sem conta | Escolha do primal inicial com itens e moedas para começar |
| Primais e cuidados | Equipe, Cuidar, Centro de Cura | Ficha com imagem, fome, energia, felicidade e saúde que mudam com o tempo. Alimentar, dormir, carinho, banho, treino por atributo, cura, golpes novos e antigos, itens, apelido, favoritar, travar evolução e soltar |
| Armazenamento | Caixa | Páginas de 30 primais com imagem em grade, guardar e retirar vários de uma vez, nomear caixas |
| Regiões | Mais sistemas → Viajar entre regiões | Continente de Primalis e Arquipélago de Solmar, cada uma com 9 cidades, 9 zonas, 8 ginásios, Liga e primais próprios. Vencer a Liga do Continente libera o arquipélago, onde o jogador recomeça do zero com um inicial novo. O progresso de cada região (primais, moedas, itens, insígnias, Torre e criadouro) fica guardado e volta ao viajar de novo. Códex, conquistas, missões e nível de treinador são da conta inteira |
| Cidades | (automático) | 9 cidades por região, uma por insígnia. Cada uma limita o nível dos primais que aparecem para o jogador (15, 22, 29, 35, 41, 47, 53, 59 e 68; 90 após vencer a Liga), inclusive nas aparições do canal. Acima disso, só treinando e batalhando até o nível 120 |
| Exploração | Explorar | 9 zonas por região, abertas por insígnias, com primais selvagens, treinadores, itens e moedas |
| Expedições | Expedição | Caçada com resultado imediato (moedas, XP, comidas e itens raros), recarga por primal e chance de encontrar um selvagem |
| Aparições | (automático no canal) | Primais surgem nos canais configurados, por tempo e por atividade no chat. É possível batalhar ou lançar cápsula direto |
| Batalhas | (botões) | Turnos com 16 elementos, estados, críticos, troca de primal, itens, captura e fuga. A imagem atualiza a cada turno |
| Ginásios e Liga | Ginásios, Liga | 8 ginásios em ordem, um por cidade (vencer leva à próxima cidade), 4 Elites e o Campeão, Hall da Fama e cargo de campeão opcional |
| Torre Primal | Torre | Andares com treinadores cada vez mais fortes. Vencer sobe um andar e perder recomeça do 1. Recordes dão XP, a cada 5 andares há prêmio extra e a cada 10 um Guardião. Ranking de recordes |
| PvP | Desafiar | Escolha o oponente na lista. O desafio aparece no canal, com ações escolhidas em segredo e níveis normalizados (configurável) |
| Trocas | Trocar | Escolha o treinador na lista. Mesa de troca com primais e moedas, confirmação dupla e evolução por troca |
| Criadouro | Criadouro | Casal compatível gera ovos com genes herdados. Também abre o Ovo Misterioso |
| Itens | Loja, Mochila | Comprar, vender e usar: cápsulas, curas, comidas, cristais de evolução, Fruto Ancestral, Essência Genética e outros |
| Mercador Viajante | Mais sistemas | 4 ofertas novas por dia (iguais no servidor): 3 itens com desconto e 1 item raro que a loja não vende, com estoque por jogador |
| Códex | Códex | Registro de 213 espécies: 77 famílias (50 do continente e 27 do arquipélago), todas com linha evolutiva de 2 ou 3 estágios, mais 7 lendários, 1 mítico, 1 ultra mítico e 1 celestial (os três últimos só por evento ou pelo painel). Mostra onde encontrar cada uma, a linha evolutiva, páginas por número e recompensas até completar o Códex |
| Perfil | `/perfil`, Perfil, Ver treinador | Imagem com avatar desenhado pelo bot, nível de treinador e barra de XP, moedas, estatísticas, insígnias e equipe com níveis. Abas de Equipe, Conquistas e Missões. Personalização (pele, 8 penteados, cor do cabelo, cor dos olhos, roupa, acessório, tema e título) e exclusão da conta |
| Nível de treinador | `/perfil` | Sobe com capturas, vitórias, expedições, cuidados, evoluções, insígnias, Códex, missões e conquistas (até o nível 100) |
| Conquistas | `/perfil` → Conquistas | 15 conquistas com até 4 níveis cada (inclui Alpinista, da Torre). Cada nível dá moedas e XP de treinador |
| Missões | `/perfil` → Missões, Missões | 3 missões diárias e 1 semanal (renovam à meia-noite de Brasília e na segunda-feira), com moedas, itens e XP |
| Diário e ranking | Diário, Ranking | Recompensa diária com trilha de 7 dias e bônus, e rankings do servidor com pódio e sua posição |
| Ajuda | Como jogar | Guia por assunto |
| Administração | `/painel` | Canais e zonas de aparição, tempos, chance de brilhante, logs, economia, módulos (ligar e desligar cada sistema com um clique, inclusive Torre e Mercador), PvP, arte própria por espécie e ferramentas (dar itens, insígnias, apagar contas) |

## Configuração no Discord

1. No [Discord Developer Portal](https://discord.com/developers/applications), crie um aplicativo e, em **Bot**, gere o token.
2. Ainda em **Bot**, ative a **Message Content Intent**. Ela é necessária para o `p!jogar`. Sem ela, o bot liga normalmente, e o `/jogar` e o `@Primalis jogar` continuam funcionando.
3. Convide o bot com os escopos `bot` e `applications.commands` e com estas permissões: Ver canais, Enviar mensagens, Inserir links, Anexar arquivos, Ler histórico e Usar emojis externos. Para o cargo de campeão, inclua também **Gerenciar cargos**.
4. Ao ligar pela primeira vez, o bot cria sozinho os emojis personalizados (como emojis do aplicativo) e registra os comandos.

## Hospedagem na Discloud

1. Crie um banco **MongoDB** na Discloud e copie o link de conexão.
2. Copie `.env.example` para `.env` e preencha `DISCORD_TOKEN` e `MONGODB_URI`.
3. Compacte a pasta do projeto **sem** `node_modules` (o `.discloudignore` já exclui) e envie na Discloud. O `discloud.config` já aponta para `src/launcher.js` com 512 MB de RAM. O lançador roda o bot, religa em segundos e explica no log o motivo de cada queda. Ele também vigia a memória do container: libera caches quando ela sobe e reinicia o bot de forma controlada antes de a hospedagem derrubar tudo. Se o container inteiro for derrubado de fora, na volta o log mostra como a execução anterior terminou (arquivo `.runtime/estado.json`).
4. No servidor, use **/painel → Aparições** para escolher os canais onde os primais aparecem e **/painel → Registros** para o canal de logs.

## Artes das espécies

Cada uma das 213 espécies pode ter uma ilustração em `assets/primais/<id>.webp`. Se faltar o arquivo, o bot usa uma ilustração vetorial própria desenhada por ele (`src/render/art`): corpo, proporções, cores e detalhes de elemento mudam por espécie e por estágio, e os lendários ganham aura. Para trocar por uma arte enviada no repositório, coloque `assets/primais/<id>.png`. Para artes feitas em lote num gerador de imagens, salve folhas com 3 famílias (uma por linha, estágios lado a lado, fundo branco) como `assets/gemini/folha01.png`, `folha02.png`… e rode `npm run artes`: o script remove o fundo, separa linhas e estágios e salva os arquivos em `assets/primais`. Uma família refeita sozinha vai em `assets/gemini/<número>.png` e tem prioridade sobre a folha (`npm run artes -- lista` mostra a numeração). Para usar ilustrações por servidor, vá em **/painel → Artes das espécies**, escolha a espécie e cole o link direto da imagem (PNG/JPG/WebP, de preferência 512×512 com fundo transparente). A arte passa a aparecer em todas as imagens: ficha, batalhas, aparições, expedições, equipe, caixa, trocas e Códex.

## Desenvolvimento

```bash
npm install
npm run check    # verifica dados, ícones e emojis
npm test         # testes do motor do jogo
npm run preview  # gera as imagens de exemplo em ./preview
npm run artes    # importa as artes de assets/gemini para assets/primais
npm start        # liga o bot (precisa do .env)
```
