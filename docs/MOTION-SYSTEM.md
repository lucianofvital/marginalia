# Motion system

- Microinteração de **160 ms** em controles.
- Mudança de estado de **270 ms** no indicador de navegação e no aviso de confirmação.
- Telas entram em aproximadamente **380 ms**. O salto do cartão para a leitura usa **520 ms**, ou **350 ms** no modo Sutil. A leitura é montada antes da animação.
- A arte do destaque se desloca dentro de um intervalo limitado durante a rolagem. O listener é removido ao sair do feed.
- O Palco permanece livre de animação de entrada. O editor tem uma entrada breve, respeita a preferência de movimento e mantém os campos disponíveis.

O Flip captura a geometria de origem e encontra o artigo de destino pelo identificador do poema. O contexto GSAP é revertido na desmontagem. [Documentação do GSAP Flip](https://gsap.com/docs/v3/Plugins/Flip/)

Cada preset de Expressão recebe uma timeline e uma coleção de elementos que contêm os versos. Impacto usa escala e ritmo rápido, Respiração espaça as entradas e Colagem combina deslocamento, máscara e planos de papel. Trocar preset ou sair da tela reverte a timeline anterior. Expressão só inicia por comando. [Documentação de timelines do GSAP](https://gsap.com/docs/v3/GSAP/Timeline/)

O Perfil permite movimento padrão, sutil ou desativado. A preferência do sistema por redução de movimento prevalece. Sem movimento, Expressão mostra a composição estática de cada preset.
