# Roadmap

| Fase | Situação |
| --- | --- |
| 1. Fundação | SPA, feed, IndexedDB, catálogo, criação, edição, favoritos, lixeira e busca implementados. Fluxos testados com DOM e IndexedDB simulados |
| 2. Experiência autoral | Leitura editorial, recuperação de versões, regras contextuais e GSAP Flip implementados. Continuidade visual pendente de inspeção em navegador |
| 3. Palco e expressão | Repertórios locais, leitura por verso, rolagem automática e três presets implementados. Controles dos presets testados em DOM simulado. Wake Lock e tela cheia dependem de validação em dispositivo |
| 4. Confiabilidade | Manifesto, cache versionado, backup e recuperação implementados. HTTP e respostas do cache testados. Faltam prévia visual, instalação móvel e ensaio offline real sobre HTTPS |

## Próximo incremento

Validar o percurso completo em Chromium e Safari móvel, começando pela abertura a 320 px, criação com teclado virtual e releitura após fechar o app. Em seguida, instalar por HTTPS e simular uma apresentação sem rede com repertório, troca de poema, tela cheia e Wake Lock. Verificar o contraste nos dois temas e o percurso com teclado e leitor de tela. Retestar a restauração a partir de um perfil de navegador limpo.

Depois desse ensaio, avaliar ordenação explícita de repertórios e perfis configuráveis. Sincronização remota e publicação de poemas pertencem a uma etapa posterior.
