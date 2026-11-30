# Marginalia 2.0

| Fase | Situação |
| --- | --- |
| 1. Fundação | Em andamento. Abertura local, retentativas de sincronização, pedido de preservação de dados e privacidade em linguagem simples implementados. |
| 2. Experiência | Editor com foco, salvamento automático, histórico e temas existentes. Fonte, tamanho, entrelinha, busca e substituição, exportações e coleções implementados. Comparação lado a lado e escolha de tela inicial implementadas. Lixeira e restauração em lote implementadas. Destaque visual de alterações e outras operações em lote pendentes. |
| 3. Laboratório de palavras | Rimas fonéticas offline já integradas ao editor. Painel integrado ao editor, experimentação de rimas no verso, área independente, busca escrita, assonâncias, filtro por sons de vogal, histórico e banco pessoal implementados. Filtros por tonicidade e frequência, pronúncias pessoais, métrica e demais ferramentas linguísticas pendentes. |
| 4. Palco | Repertórios, ensaio por verso e rolagem automática existentes. Cronômetro de slam, marcações por verso e histórico local de ensaios implementados. Conferência em aparelho real pendente. |
| 5. Voz | Gravação e importação privadas por poema, reprodução, download e compartilhamento nos navegadores compatíveis implementados. Múltiplas tomadas locais implementadas. Forma de onda, edição e sincronização pendentes. |
| 6. Estúdio | Peças e carrosséis com exportação existem. Estilo reutilizável implementado. Camadas, produção editorial e videopoesia pendentes. |
| 7. Publicação | Publicação explícita do autor, prévia local e link direto implementados. Perfis públicos para outros autores e ferramentas indexáveis pendentes. |
| 8. Validação | Revisão para beta público pendente. |

## Verificação da fundação

Os testes cobrem isolamento local de cadernos, restauração, histórico e comparação de conflitos com serviços simulados. Antes de concluir a fundação, verificar o ambiente de produção com contas de teste em dois aparelhos, as políticas de acesso efetivas, entrega de e-mail, retomada no Safari móvel e o fluxo de exclusão de conta. Ampliar a resolução de conflitos com controle de revisão e avaliar sincronização de repertórios, preferências e arquivos separadamente. A sincronização atual reconcilia poemas persistidos com a conta, incluindo favoritos, tags e lixeira. Comparar todo o acervo a cada tentativa é uma limitação para bibliotecas grandes. Avaliar fila incremental e medir seu desempenho.

## Conferência da revisão de Escrever

| Área | Situação |
| --- | --- |
| Editor, rascunhos recentes e navegação | Funcionando no Chromium testado. Teclado virtual e acessibilidade em aparelhos reais pendentes. |
| Busca única de rimas | Funcionando offline, com as quatro famílias quando há resultados e inserção protegida contra edição posterior. As fontes são FalaBrasil e fserb/pt-br. As licenças estão em `assets/licenses/` e a geração usa `tools/build-rhymes.py`. A base não cobre todos os sotaques ou regionalismos. |
| Áudio privado | Importação, gravação, reprodução e download funcionando localmente. Compartilhamento em aparelho real e sincronização por conta pendentes. |
| Anexos de texto e imagem | Pendentes no editor. O Estúdio tem importação própria de imagem e o Acervo tem fluxo próprio de importação. |
| Fundação, privacidade e instalação | Implementação parcial. Isolamento local e sincronização simulada cobertos pela suíte. Verificação com duas contas reais, recuperação de e-mail e sincronização de outros dados pendentes. |
| Acervo, Palco, Estúdio e publicação | Implementação parcial. Os itens de evolução continuam no quadro acima. A prévia local está disponível. Cartão de compartilhamento por poema e validação com conta habilitada estão pendentes. |

A página pública em produção retorna `PGRST205` ao consultar `public.published_poems`. A prévia local, o link direto com dados de teste e os metadados do perfil foram verificados. A publicação efetiva depende de validar e habilitar a migração em outro ambiente antes de solicitar autorização para produção.
