# Design system

Carvão `#141414` e papel quente `#F2EDE3` definem os fundos principais. Laranja-pimenta `#F34B26` marca ações e o poema em destaque. Azul-cobalto `#2448DB` dá fundo à Colagem. A escala estrutural de cinza varia por tema para dar hierarquia aos elementos secundários. Os papéis cromáticos ficam em propriedades CSS em `src/style.css`.

Barlow Condensed identifica títulos e chamadas. Instrument Sans dá legibilidade aos controles. Cormorant Garamond mantém a leitura poética separada visualmente da interface. As escalas de texto usam `clamp()` e as fontes locais incluem alternativas de sistema.

Os cartões compartilham estado, favorito, título, prévia e categoria. O destaque usa uma composição SVG autoral com retícula, sobreposição e cortes. A leitura usa a largura disponível com margens fluidas e preserva espaços e quebras de versos.

A navegação inferior incorpora a área segura do dispositivo. A partir de 800 px, passa à lateral. Os controles interativos têm alvo de toque de pelo menos 44 px na navegação, filtros e ações principais. Os estilos preservam foco visível, semântica de formulários, aviso de salvamento e estados identificáveis da navegação. A conferência de contraste, teclado virtual e tecnologias assistivas em dispositivos reais está registrada no roadmap.
