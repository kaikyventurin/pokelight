# Primalis

RPG de criaturas para Discord: capture, cuide, treine, batalhe e troque **primais**, criaturas elementais originais. Toda a interface usa **Components V2** e **emojis personalizados** (roxo com branco), criados pelo próprio bot. As imagens são geradas na hora e se atualizam a cada ação, inclusive a cada turno das batalhas.

## Como se joga

O jogo inteiro fica em **um comando só**: **`/jogar`** (ou **`p!jogar`**, ou **`@Primalis jogar`**).

- Na primeira vez, ele abre a escolha do primal inicial.
- Depois, abre a **central do treinador**, com um botão para cada sistema.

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
| Exploração | Explorar | 9 zonas abertas por insígnias, com primais selvagens, treinadores, itens e moedas |
| Expedições | Expedição | Caçada com resultado imediato (moedas, XP, comidas e itens raros), recarga por primal e chance de encontrar um selvagem |
| Aparições | (automático no canal) | Primais surgem nos canais configurados, por tempo e por atividade no chat. É possível batalhar ou lançar cápsula direto |
| Batalhas | (botões) | Turnos com 16 elementos, estados, críticos, troca de primal, itens, captura e fuga. A imagem atualiza a cada turno |
| Arenas e Liga | Arenas, Liga | 8 líderes em ordem, 4 Elites e o Campeão, Hall da Fama e cargo de campeão opcional |
| PvP | Desafiar | Escolha o oponente na lista. O desafio aparece no canal, com ações escolhidas em segredo e níveis normalizados (configurável) |
| Trocas | Trocar | Escolha o treinador na lista. Mesa de troca com primais e moedas, confirmação dupla e evolução por troca |
| Criadouro | Criadouro | Casal compatível gera ovos com genes herdados. Também abre o Ovo Misterioso |
| Itens | Loja, Mochila | Comprar, vender e usar: cápsulas, curas, comidas, cristais de evolução, Fruto Ancestral, Essência Genética e outros |
| Códex | Códex | Registro de 73 espécies, onde encontrar cada uma, linha evolutiva e recompensas por marcos |
| Perfil | `/perfil`, Perfil, Ver treinador | Imagem com avatar desenhado pelo bot, nível de treinador e barra de XP, moedas, estatísticas, insígnias e equipe com níveis. Abas de Equipe, Conquistas e Missões. Personalização (pele, cabelo, cor, roupa, acessório, tema e título) e exclusão da conta |
| Nível de treinador | `/perfil` | Sobe com capturas, vitórias, expedições, cuidados, evoluções, insígnias, Códex, missões e conquistas (até o nível 100) |
| Conquistas | `/perfil` → Conquistas | 14 conquistas com até 4 níveis cada. Cada nível dá moedas e XP de treinador |
| Missões | `/perfil` → Missões, Missões | 3 missões diárias e 1 semanal (renovam à meia-noite de Brasília e na segunda-feira), com moedas, itens e XP |
| Diário e ranking | Diário, Ranking | Recompensa diária em sequência e rankings do servidor |
| Ajuda | Como jogar | Guia por assunto |
| Administração | `/painel` | Canais e zonas de aparição, tempos, chance de brilhante, logs, economia, módulos, PvP, arte própria por espécie e ferramentas (dar itens, insígnias, apagar contas) |

## Configuração no Discord

1. No [Discord Developer Portal](https://discord.com/developers/applications), crie um aplicativo e, em **Bot**, gere o token.
2. Ainda em **Bot**, ative a **Message Content Intent**. Ela é necessária para o `p!jogar`. Sem ela, o bot liga normalmente, e o `/jogar` e o `@Primalis jogar` continuam funcionando.
3. Convide o bot com os escopos `bot` e `applications.commands` e com estas permissões: Ver canais, Enviar mensagens, Inserir links, Anexar arquivos, Ler histórico e Usar emojis externos. Para o cargo de campeão, inclua também **Gerenciar cargos**.
4. Ao ligar pela primeira vez, o bot cria sozinho os emojis personalizados (como emojis do aplicativo) e registra os comandos.

## Hospedagem na Discloud

1. Crie um banco **MongoDB** na Discloud e copie o link de conexão.
2. Copie `.env.example` para `.env` e preencha `DISCORD_TOKEN` e `MONGODB_URI`.
3. Compacte a pasta do projeto **sem** `node_modules` (o `.discloudignore` já exclui) e envie na Discloud. O `discloud.config` já aponta para `src/index.js` com 512 MB de RAM.
4. No servidor, use **/painel → Aparições** para escolher os canais onde os primais aparecem e **/painel → Registros** para o canal de logs.

## Artes das espécies

Cada espécie usa um desenho simples por padrão. Para usar ilustrações próprias, vá em **/painel → Artes das espécies**, escolha a espécie e cole o link direto da imagem (PNG/JPG/WebP, de preferência 512×512 com fundo transparente). A arte passa a aparecer em todas as imagens: ficha, batalhas, aparições, expedições, equipe, caixa, trocas e Códex.

## Desenvolvimento

```bash
npm install
npm run check    # verifica dados, ícones e emojis
npm test         # testes do motor do jogo
npm run preview  # gera as imagens de exemplo em ./preview
npm start        # liga o bot (precisa do .env)
```
