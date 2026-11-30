# Continuidade do Marginalia

## O que Chico quer

- Consultar e escrever rápido no celular, refinar no computador e ter acesso ao acervo offline.
- Ver trechos de poemas e retomar o rascunho mais recente a partir da tela inicial.
- Encontrar poemas por frase ou sentimento. Manter as divisões Finalizados, Em construção e A classificar.
- Copiar poemas finalizados antes de editar. Original e cópia podem ir separadamente para a lixeira.
- Capturar ideias em blocos como numa conversa, reunir trechos de rascunhos e pedir sugestões opcionais de rima.
- Decorar poemas para recitar. Palco e ensaio devem ficar acessíveis a partir de cada poema.
- Ter um caderno privado e uma página pública de autor com os poemas publicados por escolha.
- Transformar trechos ou textos completos em peças para redes sociais, com composições editáveis e exportação.
- Evoluir a estética atual na direção de zine, poesia de rua e leitura na web.

## Entregue nesta versão

- Início com busca por título, frase e tags, trecho do acervo e retomada do último rascunho.
- Acervo com as divisões Finalizados, Em construção e A classificar. Sentimentos são tags pesquisáveis.
- Editor com salvamento automático local, captura em blocos, Banco de fragmentos, uso de trechos de rascunhos e rimas de um vocabulário offline. A ordenação dos fragmentos fica neste dispositivo.
- Finalização protege o original. Uma cópia nasce como rascunho e pode ser excluída separadamente.
- Conta e backup com sincronização automática após ativação explícita. Escrita e leitura funcionam com o acervo guardado no dispositivo. Conflitos são preservados.
- Ensaio por verso, com ocultação e revelação manual. O Palco fica acessível na leitura ou no Acervo.
- Estúdio de peças com três composições, três formatos e exportação PNG de cada página. A paginação respeita estrofes que cabem inteiras.
- Página de autor separada, com versões públicas escolhidas pelo autor e acesso sem login. A publicação requer a migração e habilitação da conta.

## Verificações de continuidade

- No Chrome, o Estúdio iniciou o download de PNG nos formatos 1080 × 1080, 1080 × 1350 e 1080 × 1920 com um poema fictício. A conferência visual em celular segue pendente.
- O formulário de login está em Perfil → Conta e backup.
- Em Conta e backup → Atualizar agora, divergências permitem comparar as duas versões. Os textos permanecem separados até revisão manual.

## Estúdio para Instagram e simplificação

O Estúdio ganhou entrada própria no menu, escolha de poema, recorte de versos, peças salvas neste dispositivo e carrossel em ZIP. A prévia usa metade da resolução de exportação. O editor carrega sob demanda e reutiliza Canvas e a biblioteca de ZIP que já estavam no aplicativo.

A pesquisa editorial considerou a consistência de tipografia, paleta e alternância entre cartões e fotografias na produção de Ryane Leão. Duas referências de Behance orientaram o uso do espaço em branco e o ritmo entre páginas. As composições do Marginalia são próprias. [Análise do feed de Ryane Leão](https://periodicos.unemat.br/index.php/ecos/article/download/11297/8940/46708) · [WÖRTERDUFT](https://www.behance.net/gallery/241648345/WOERTERDUFT-Poetry-Book) · [The Life, The List](https://www.behance.net/gallery/249011049/The-Life-The-List-Poetry-Book-Design)

O Acervo ficou com busca e um seletor de visualização. Favoritos, classificações e lixeira ficam nesse mesmo seletor. A leitura mantém Ensaiar e Criar peça à vista e recolhe ações secundárias.

## Ponto de retomada

1. Validar em celular e computador usando a conta real, incluindo reabertura sem rede e sincronização de poemas após edição.
2. Habilitar a página pública com a migração `supabase/002_publication.sql`. Consultar o [guia do Supabase](SUPABASE.md).
3. Comparar a legibilidade dos PNGs em celular e iterar o design com exemplos escolhidos pelo autor.
4. Avaliar ações de resolução após a comparação de divergências, com confirmação e proteção contra alterações simultâneas.

A conversa pode ser retomada com **Continue a partir de docs/CONTINUIDADE.md no repositório lucianofvital/marginalia**.

## Contas e caderno de visitante

O visitante começa sem conteúdo demonstrativo e salva no dispositivo. A rota Entrar permite acessar uma conta ou criar uma nova. Cada conta tem seu próprio banco local e sincroniza poemas automaticamente. Rascunhos em edição, repertórios, preferências e peças continuam vinculados ao caderno deste dispositivo. A configuração de publicação pública segue separada no Supabase.

Um caderno antigo já associado ao Supabase migra para a conta correspondente. Textos locais sem associação continuam no caderno de visitante, com opção de cópia após entrar. Criar ou abandonar uma nota sem versos não gera um registro.

## Personalização, Estúdio e laboratório de rimas

A edição mantém as ferramentas minimizadas e oferece rimas perfeitas e imperfeitas. O índice fonético local foi gerado de recursos abertos, com uma pequena seleção independente de fala popular. A pronúncia registrada pode variar de um sotaque para outro. [Dicionário inFormal](https://www.dicionarioinformal.com.br/rimas/) · [FalaBrasil](https://gitlab.com/fb-resources/dicts-br) · [fserb/pt-br](https://github.com/fserb/pt-br)

Areia e Noite ampliam as opções do tema. No Estúdio, a escolha de fundo, desfoque, escurecimento, logo, tipografia e alinhamento é salva no dispositivo. O login usa e-mail e senha. O retorno dos links de confirmação e recuperação usa PKCE.

## Abertura do caderno, preparação para convidados e instalação

A rota inicial abre Escrever. A conta aparece no cabeçalho, e a informação sobre armazenamento essencial tem aviso dispensável e uma página própria. Após salvar um novo poema, o editor pode mostrar um convite dispensável. Como instalar abre instruções para iOS, Android e computador. Os documentos principais têm política de conteúdo e de referência. O piloto com contas novas depende de verificar entrega de e-mail e redirecionamento do Supabase. Não há telemetria na aplicação.


## Marginalia 2.0 — primeiro incremento da fundação

O acesso comum abre o caderno local da conta já conhecida sem aguardar a rede. Os links de confirmação e de troca de senha ainda passam pela validação. Antes de enviar poemas, a sincronização confirma a conta com o serviço. Falhas temporárias voltam a ser tentadas em 3 segundos, com espera crescente até 60 segundos. A sincronização também volta quando o aplicativo fica visível ou a conexão retorna. Mudanças locais já estão no IndexedDB e serão encontradas pela próxima comparação, inclusive após fechar o app.

A página de privacidade explica visitante, conta, publicação, cópia do caderno e suporte em linguagem comum. No Perfil, o navegador pode receber um pedido para preservar os dados ao liberar espaço. O arquivo do Perfil inclui poemas, versões, repertórios e preferências. Baixe as artes no próprio Estúdio.

A revisão das regras SQL versionadas confirmou que a leitura e escrita de poemas exigem o dono e que publicação usa tabela e regras separadas. A configuração real do serviço, a entrega de e-mails, a troca entre dois aparelhos autenticados e a exclusão assistida de conta continuam pendentes. Este incremento dispensa migração SQL e dependências novas. A sincronização compara versões em conflito no Perfil e preserva os dois textos. Escolher ou combinar versões pela interface ainda está pendente.


## Segundo incremento da versão 2.0

- Escrita ganhou contagem de estrofes, tempo aproximado de leitura, revisão de trechos, exportação TXT e Markdown e impressão pelo navegador. O Perfil permite ajustar a fonte, o tamanho e a entrelinha dos versos.
- O Acervo dá acesso às Coleções e ao Laboratório de palavras. Uma coleção guarda referências aos poemas e pode ser baixada em TXT. Coleções entram no arquivo do caderno. O laboratório separa busca fonética de busca por letras finais e mantém palavras pessoais neste navegador. Usa a mesma base existente, com as mesmas licenças.
- O Palco ganhou um cronômetro com aviso de 30 segundos. A leitura permite gravar, reproduzir e baixar uma recitação de até 10 minutos. O áudio fica privado neste navegador e é baixado separadamente, no formato que o navegador gravou.
- O Estúdio pode guardar um estilo para aplicar a outra peça. A foto e o logo continuam associados à peça.
- Verificação em Chromium com janela de 390 px e microfone simulado. A busca por terminação, coleções, cronômetro, gravação, leitura do áudio salvo e configuração do Estúdio foram exercitados sem rede após a abertura inicial. Testes automatizados cobrem as rotas e o acesso offline aos novos módulos. Sem novas dependências ou migrações do banco.

O histórico permite comparar o texto anterior com o atual antes de recuperar uma versão. O Perfil também permite abrir pelo Início ou pelo editor. É possível apagar a própria gravação no menu de recitação.


## Laboratório de palavras — buscas por vogais e repertório pessoal

O modo Vogais parecidas sugere palavras com sequência vocálica semelhante a partir da última vogal tônica, mesmo quando as consoantes mudam. O filtro conta sons vocálicos no final, conforme a pronúncia da base. Ele não conta sílabas gramaticais nem poéticas. Buscas recentes e sugestões guardadas ficam separadas por caderno. O histórico pode ser limpo na própria tela.

O vocabulário continua sendo o mesmo arquivo comprimido. O mecanismo agrupa palavras pelo primeiro som do final tônico quando o vocabulário é usado pela primeira vez. A busca por final escrito permanece disponível separadamente. Nenhuma base, licença ou dependência nova.

## Escrita com rimas e áudio

O Laboratório de rimas fica na tela Escrever, ao lado do texto em telas largas e abaixo dele no celular. Rimar verso busca pela palavra selecionada ou pela última palavra da linha atual. É possível experimentar outra opção no mesmo lugar sem tocar nos versos vizinhos. Se o texto mudar, a sugestão pede uma nova busca. O laboratório oferece rimas por som, vogais parecidas e busca por letras finais. Continua usando o índice offline do FalaBrasil e do fserb/pt-br.

Em Áudio do poema, após salvar um verso, é possível gravar ou importar um arquivo de até 30 MB. O áudio pode ser ouvido e baixado na escrita e na leitura. Em navegadores que permitem compartilhar arquivos, há também Compartilhar áudio. Cada poema tem um áudio neste navegador. A substituição e a exclusão pedem confirmação.

13 testes automatizados passaram. Verificação em Chromium a 320 px e 1440 px, sem rede após o carregamento inicial, cobriu troca de rima no mesmo verso, proteção contra troca após edição do texto, importação de WAV, leitura do arquivo e download após reabertura. Compartilhamento nativo ainda requer verificação em dispositivos reais.

## Busca única no Laboratório de rimas

O editor e a tela de rimas exibem um campo e um botão para pesquisar. Cada busca reúne rimas perfeitas, rimas aproximadas, vogais parecidas e letras finais iguais. Categorias vazias não ocupam espaço. Buscas antigas continuam disponíveis por palavra no histórico. O atalho Rimar verso usa a mesma busca. Conferido offline no Chromium a 320 px.

## Layout da tela Escrever

O poema continua no centro da tela. Enquanto o conteúdo rola, o cabeçalho e a barra inferior ficam disponíveis. A barra salva o rascunho, abre o seletor de arquivos de áudio e inicia ou encerra uma gravação. Anexar ou gravar fica disponível após salvar um verso. A navegação lateral exibe os rascunhos mais recentes do caderno ativo e, no celular, abre pelo menu. O laboratório abre pelo botão flutuante em telas estreitas e fica ao lado do poema em telas largas.

Verificado no Chromium a 320 px e 1440 px, incluindo rascunhos recentes, busca de rimas, seletor de arquivos, gravação com microfone simulado e barra fixa durante a rolagem.

## Revisão da experiência Escrever

A barra inferior mantém o botão de salvar, o microfone e o botão de anexar. O controle de anexos abre **Áudio do poema**, onde estão os formatos, o limite de 30 MB, o seletor e o arquivo guardado. Se o poema tiver versos e for novo, o editor salva o rascunho antes de abrir o painel. Começar ou parar pelo microfone da barra mostra o estado da gravação. O botão de parar também abre o painel para ouvir ou baixar. Arquivos importados nesta revisão mantêm o nome original. Anexos de texto e imagem seguem independentes.

A barra acompanha a altura visível quando o teclado reduz o espaço. O aviso inicial ocupa espaço acima do editor. No celular, escolher uma sugestão fecha as rimas e devolve o foco ao verso. É possível reabrir as sugestões e testar outra. Uma busca guarda o trecho e pede nova consulta se o poema tiver mudado.

Verificado em Chromium 156 a 320 × 700 e 1440 × 900, com visitante e dados de teste. O percurso incluiu salvar e retomar pela navegação, consulta única, troca de rima com pontuação, proteção contra resultados antigos, seleção de WAV, reprodução após recarregar, gravação por microfone simulado, download de WebM, poema longo e reabertura offline com texto, rimas e áudio. A redução do espaço pelo teclado foi simulada. Compartilhamento nativo, teclado virtual em aparelho real e gravação com hardware seguem pendentes. Os 13 testes automatizados passaram.

## Tomadas de áudio, ensaio e publicação

É possível importar e gravar mais de um áudio no mesmo poema. Escolha a tomada em **Áudio para ouvir**. Baixar, compartilhar e remover usam a tomada selecionada. A remoção pede confirmação. Um áudio já guardado aparece como a primeira tomada. As tomadas ficam no caderno atual, no navegador, e podem ser baixadas separadamente. A suíte verifica a leitura do formato anterior, o isolamento e gravações concorrentes.

No Palco, em **Por verso** ou **Ensaio**, marque Pausa, Respiração ou Ênfase. A leitura Integral também mostra as marcações. Elas acompanham o verso na posição em que foi marcado, enquanto o texto desse verso permanecer igual. O histórico local guarda os últimos 20 ensaios em que houve revelação de verso. A duração começa na primeira revelação e é registrada ao sair do Palco ou trocar o modo.

Em um poema finalizado, **Página pública → Ver prévia do poema** mostra o título e os versos que serão enviados se você publicar. Se houver uma versão pública, o painel oferece um link direto. A prévia funciona localmente. A publicação e retirada continuam dependendo de uma conta habilitada. O GitHub Pages entrega um HTML estático para a página de autor. O link leva ao poema via fragmento, mas isso não cria um cartão de compartilhamento próprio para cada poema.

Em Chromium 156 a 320 × 700 e 1440 × 900, o teste de visitante cobriu alternância e remoção de tomadas, reabertura offline, marcação de respiração, histórico de ensaio e prévia local de poema finalizado. Publicar e retirar com conta habilitada continuam pendentes de teste.

## Seleção de poemas no Acervo

No Acervo, **Selecionar poemas** mostra caixas de seleção junto aos resultados. É possível mover vários poemas para a lixeira de uma vez, com confirmação. Na Lixeira, o mesmo controle permite restaurá-los em lote. A operação local é concluída numa única transação e os poemas serão encontrados pela sincronização existente. Trocar o filtro limpa a seleção e a busca remove da seleção os itens que saem da lista. A publicação continua sendo administrada pela página de leitura.

A tela Escrever reserva espaço para o botão Rimas e a barra, de modo que os controles não cubram o fim da área rolável. A página pública oferece os metadados de compartilhamento do perfil. Os links para poemas usam a mesma prévia do perfil nas plataformas que leem esses metadados.

Seleção, lixeira e recuperação em lote foram testadas offline no Chromium 156 a 320 × 700 e 1440 × 900.

## Verificação no GitHub Pages

A revisão de código `e702364` foi confirmada no site público com o cache `v23`. O percurso de visitante passou novamente no Chromium 156 a 320 × 700 e 1440 × 900, incluindo texto, rimas, áudio, ensaio, prévia local e lixeira em lote. Microfone e redução de altura pelo teclado foram simulados. A suíte automatizada teve 13 testes aprovados.

A página pública abriu e a imagem de compartilhamento carregou. A consulta anônima aos poemas publicados retornou HTTP 404 com código `PGRST205`: a tabela `public.published_poems` não está disponível no cache de esquema da API de produção. O link direto foi exercitado com uma resposta de teste. A ativação em produção exige verificar a migração `002_publication.sql` em ambiente separado e receber autorização específica.
