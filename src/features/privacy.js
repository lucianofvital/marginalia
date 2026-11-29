import { header } from '../ui.js';

export function privacy(root) {
  root.innerHTML = `<section class="privacy-page">${header('', 'Privacidade<span>.</span>')}
    <section><h2>Se você escrever como visitante</h2><p>Seus poemas ficam no navegador que você está usando, mesmo sem internet depois que o app carrega pela primeira vez. Se você limpar os dados do site ou trocar de navegador, pode perder o acesso a eles. Para guardar uma cópia, abra <a href="#perfil">Perfil</a>, entre em <strong>Importar e exportar</strong> e toque em <strong>Baixar cópia do caderno</strong>.</p></section>
    <section><h2>Se você entrar na sua conta</h2><p>Seu e-mail serve para entrar e recuperar a senha. Seus poemas são salvos na sua conta quando há internet e podem ser abertos em outro aparelho. As versões antigas, os repertórios, as gravações e as artes do Estúdio ficam neste navegador. Para levar os poemas de visitante para a conta, use <strong>Trazer poemas de visitante</strong> no Perfil.</p></section>
    <section><h2>Quem pode ler seus poemas</h2><p>Seu caderno é privado. Se você escolher publicar um poema, o título e o texto ficam disponíveis para leitura pública. Você pode retirar a publicação na tela de leitura do poema. Quem já leu pode ter guardado uma cópia.</p></section>
    <section><h2>O que o navegador guarda</h2><p>O navegador guarda seus textos, lembra suas escolhas e mantém sua conta aberta. Também guarda o necessário para abrir o caderno sem internet. O Marginalia não acompanha o que você faz no caderno para mostrar anúncios ou medir seu uso.</p></section>
    <section><h2>Como cuidar dos seus dados</h2><p>Você pode baixar uma cópia do caderno no Perfil ou colocar poemas na lixeira. Sair da conta fecha o caderno da conta neste aparelho. O navegador guarda uma cópia para quando você entrar de novo com a mesma conta.</p><p>Se precisar de ajuda para acessar a conta ou pedir a remoção dos seus dados, peça um meio de contato privado pelo suporte. A página do suporte é pública. Guarde seu e-mail, senha e poemas para você.</p><a class="back" href="https://github.com/lucianofvital/marginalia/issues">Suporte do Marginalia</a></section>
  </section>`;
}
