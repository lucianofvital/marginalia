# Arquitetura

## Camadas

- `index.html` contém o shell semântico e os pontos de entrada.
- `src/app.js` coordena montagem e desmontagem de telas, preferências, foco, rolagem, notificações e ações comuns.
- `src/router.js` lê o hash e define os cinco destinos principais.
- `src/features/` contém as telas de feed, catálogo, leitura, estúdio, palco, expressão e perfil.
- `src/ui.js` contém componentes pequenos, escape de HTML e geração de arquivos locais. O texto integral é inserido por `textContent`.
- `src/data.js` expõe repositórios de poemas, versões, repertórios, configurações e backup. As telas manipulam os registros por essas operações. O caderno da conta conhecida abre com dados locais. A reconciliação de poemas roda em src/cloud-automation.js e src/cloud.js após a abertura, com revisão remota e comparação com a última versão em comum.
- `src/backup.js` valida o contrato do arquivo restaurado antes da transação.
- `src/motion.js` e `src/presets/` contêm os ciclos de vida de animação.
- `sw.js` cuida do cache de recursos publicados. Poemas e backups não passam pelo Service Worker.

## Esquema 1

| Registro | Campos principais |
| --- | --- |
| Poema | `id`, `ownerId`, título, texto, excerto, tags, categoria, estado, favorito, visibilidade, aparência, datas ISO, marcador de lixeira, versão, origem demonstrativa |
| Versão | `id`, `poemId`, título, texto, data ISO. Índice por poema |
| Repertório | `id`, `ownerId`, nome, IDs ordenados de poemas, data de atualização |
| Preferências | Tema e intensidade de movimento |
| Perfil | Identidade local inicial renderizada no shell e no Perfil. Poemas e repertórios referenciam `local-user` |

O upgrade inicial é feito no IndexedDB com `onupgradeneeded`. Novos esquemas devem incrementar a versão do banco e atualizar o contrato do backup se necessário. As gravações do texto e a captura da versão anterior usam a mesma transação. Edições do mesmo poema em abas diferentes são serializadas pelo IndexedDB e a última gravação prevalece. O histórico mantém a cópia anterior em alterações de título ou conteúdo.

A exclusão é lógica. A importação preserva IDs existentes no modo de mesclagem. A restauração integral aplica o backup em uma transação, incluindo versões, lixeira e repertórios. Dados de outro serviço entram pelo formato JSON somente após validação do esquema.

## Cache

O Service Worker instala o shell e todos os módulos, fontes, bibliotecas e ícones da lista de recursos essenciais. Para lançar uma revisão, atualize a lista quando os recursos mudarem e incremente o sufixo do cache em `sw.js`. A revisão instalada assume quando o navegador libera as abas controladas pela anterior. O IndexedDB é independente do cache estático. [Estratégias de cache de PWA na MDN](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Caching)
