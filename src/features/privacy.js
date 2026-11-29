import { header } from '../ui.js';

export function privacy(root) {
  root.innerHTML = `<section class="privacy-page">${header('SEU CADERNO', 'Privacidade<span>.</span>')}
    <section><h2>No seu dispositivo</h2><p>Como visitante, seus poemas, preferências e peças ficam neste navegador. Limpar os dados do site ou usar outra instalação pode deixar esse caderno inacessível. Em <a href="#perfil">Perfil → Importar e exportar</a>, você pode baixar seus poemas em JSON.</p></section>
    <section><h2>Na sua conta</h2><p>O Supabase usa seu e-mail para autenticação e recuperação de senha. Com a conta conectada, os poemas sincronizam em uma área vinculada à sua conta. Repertórios, histórico local e imagens das peças ficam no dispositivo.</p></section>
    <section><h2>O que fica público</h2><p>Seu caderno e o Estúdio são privados por padrão. Uma publicação selecionada cria uma cópia pública do título e do texto. Você pode retirar essa cópia na própria leitura do poema.</p></section>
    <section><h2>Cookies e armazenamento</h2><p>O aplicativo usa armazenamento do navegador para salvar o caderno, manter a sessão, lembrar escolhas e funcionar offline. O Marginalia não inclui rastreadores de publicidade nem ferramentas de análise de uso. GitHub Pages hospeda a página e Supabase cuida da conta e da sincronização.</p></section>
    <section><h2>Seus dados</h2><p>Você pode exportar seus poemas pelo Perfil, mover poemas para a lixeira ou sair da conta. A cópia offline permanece no navegador para o próximo acesso à mesma conta. Para suporte sobre acesso ou remoção de dados, use o repositório do projeto e solicite um canal privado. Evite postar e-mails, poemas ou senhas em chamados públicos.</p><a class="back" href="https://github.com/lucianofvital/marginalia/issues">Suporte do Marginalia</a></section>
  </section>`;
}
