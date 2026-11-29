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

## Ponto de retomada

1. Validar em celular e computador usando a conta real, incluindo reabertura sem rede e sincronização de poemas após edição.
2. Habilitar a página pública com a migração `supabase/002_publication.sql`. Consultar o [guia do Supabase](SUPABASE.md).
3. Validar PNGs nos três formatos e comparar legibilidade em celular. Iterar o design com exemplos escolhidos pelo autor.
4. Avaliar uma interface para comparar e resolver as divergências de sincronização.

A conversa pode ser retomada com **Continue a partir de docs/CONTINUIDADE.md no repositório lucianofvital/marginalia**.
