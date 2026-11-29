# Marginalia

Caderno digital de Chico Preto para escrever, organizar e ler poesia em apresentações. Aplicação estática em HTML, CSS e JavaScript com IndexedDB e recursos de PWA.

## Executar

Na pasta `marginalia`, com Python 3:

```sh
python3 -m http.server 8000
```

Abra <http://localhost:8000>. O servidor local é necessário para carregar os módulos e registrar o Service Worker. Para hospedar em GitHub Pages ou outro serviço estático, sirva a pasta a partir de `index.html` sobre HTTPS. Os caminhos relativos e as rotas hash aceitam hospedagem em subdiretório. O navegador disponibiliza a instalação pelo próprio menu quando a plataforma é compatível.

## Usar o caderno

- **Início** reúne destaque, retomada de rascunho, fragmentos, memória e favoritos. O campo rápido abre o estúdio com o verso preenchido.
- **Acervo** busca em título, versos, categoria e tags. Os controles filtram, ordenam e alternam entre lista e cards. A leitura permite baixar TXT ou mover o poema para a lixeira.
- **Criar** salva depois de uma pausa na digitação, ao sair da rota ou pelo botão Salvar. O histórico recupera título e versos de uma versão anterior. Modo foco recolhe os campos auxiliares.
- **Palco** abre um poema, favoritos ou um repertório. Marque os poemas na ordem desejada ao montar um repertório. O leitor permite ajustar fonte, espaçamento e velocidade e avançar por poema ou por verso. Wake Lock e tela cheia dependem do navegador.
- **Perfil** controla tema, movimento e cópias do acervo. **Importar JSON** inclui registros ausentes. **Restaurar cópia** substitui os registros após confirmação.
- **Expressão** fica na tela de leitura e oferece Impacto, Respiração e Colagem.

Os textos de demonstração são fictícios e removíveis no Perfil. Uma edição salva de uma demonstração a converte em texto do acervo.

## Dados e privacidade

Os poemas residem no IndexedDB da origem atual. O buffer de recuperação de edição usa armazenamento local no mesmo navegador. A sincronização de poemas com o Supabase se torna automática após ativar o backup no Perfil. Limpar os dados do site pode apagar o acervo, as preferências, os repertórios e os rascunhos pendentes. Exporte cópias pelo Perfil e guarde-as em local privado. Trocar de domínio ou de porta exige exportar e importar para acessar o acervo na nova origem.

## Testes

Com Node.js 22+ e Python 3:

```sh
npm ci
npm test
```

Os testes usam DOM e IndexedDB simulados, executam GSAP em DOM simulado e fazem requisições a um servidor HTTP local. A validação manual em navegador, a instalação em celular e a validação em hospedagem HTTPS ainda constam no roadmap.

## Documentação

- [Continuidade do projeto](docs/CONTINUIDADE.md)
- [Configurar o Supabase](docs/SUPABASE.md)
- [Arquitetura](docs/ARCHITECTURE.md)
- [Design system](docs/DESIGN-SYSTEM.md)
- [Motion system](docs/MOTION-SYSTEM.md)
- [Roadmap](docs/ROADMAP.md)
