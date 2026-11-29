import { cloudClient } from '../cloud.js';
import { cloudConfig } from '../cloud-config.js';
import { clearRecovery, isRecovering, reloadNotebook } from '../account.js';
import { header } from '../ui.js';

export function login(root, { account, id }) {
  const reset = id === 'nova-senha';
  const recover = id === 'recuperar';
  const creating = id === 'criar-conta';
  if (reset && (!account || !isRecovering())) {
    root.innerHTML = '<p class="empty">Abra o link de recuperação no navegador em que pediu o e-mail. <a href="#entrar/recuperar">Pedir novo link</a></p>';
    return;
  }
  if (account && !reset) {
    root.innerHTML = '<p class="empty">Você já está conectado. <a href="#perfil">Abrir Perfil</a></p>';
    return;
  }
  const label = reset ? 'Salve sua nova senha' : recover ? 'Enviar link' : creating ? 'Criar conta' : 'Entrar';
  const heading = reset ? 'Nova senha' : recover ? 'Recuperar conta' : creating ? 'Criar conta' : 'Entrar';
  root.innerHTML = `${header('MARGINALIA', heading + '<span>.</span>')}
    <form class="repertoire-form login-form">
      ${reset ? '' : '<label>E-mail<input name="email" type="email" autocomplete="username" required></label>'}
      ${recover ? '<p class="muted">Abra o link de recuperação neste mesmo navegador.</p>' : `
      <label>${reset ? 'Nova senha' : 'Senha'}<input name="password" type="password" minlength="${creating || reset ? 8 : 1}" autocomplete="${creating || reset ? 'new-password' : 'current-password'}" required></label>
      ${reset ? '<label>Confirme a senha<input name="confirmPassword" type="password" autocomplete="new-password" required></label>' : '<button type="button" class="text-button login-show" id="show-password" aria-pressed="false">Mostrar senha</button>'}
      `}
      <button class="primary" type="submit">${label}</button>
      <p id="login-status" role="status"></p>
    </form>
    <div class="actions login-links">
      ${creating || recover || reset ? '<a class="back" href="#entrar">Voltar ao login</a>' : '<a class="secondary" href="#entrar/criar-conta">Criar conta</a><a class="back" href="#entrar/recuperar">Esqueci minha senha</a>'}
      ${reset ? '' : '<a class="back" href="#criar">Continuar escrevendo</a>'}
    </div>`;
  const form = root.querySelector('form');
  const button = form.querySelector('[type=submit]');
  const status = root.querySelector('#login-status');
  const show = root.querySelector('#show-password');
  if (show) show.onclick = () => {
    const visible = form.elements.password.type === 'password';
    form.elements.password.type = visible ? 'text' : 'password';
    show.textContent = visible ? 'Ocultar senha' : 'Mostrar senha';
    show.setAttribute('aria-pressed', String(visible));
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (button.disabled) return;
    if (!navigator.onLine) { status.textContent = 'Conecte-se à internet para acessar sua conta.'; return; }
    const email = form.elements.email?.value.trim();
    const password = form.elements.password?.value;
    if (reset && password !== form.elements.confirmPassword.value) {
      status.textContent = 'As senhas precisam ser iguais.';
      return;
    }
    button.disabled = true;
    status.textContent = 'Aguarde…';
    try {
      const client = await cloudClient(cloudConfig);
      const redirectTo = new URL('./', location.href).href;
      if (recover) {
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
        status.textContent = error?.status === 429 ? 'Aguarde alguns minutos antes de pedir outro link.' :
          error && (!error.status || error.status >= 500) ? 'O envio está indisponível agora. Tente novamente.' :
          'Se o endereço tiver uma conta, você receberá um link. Confira também o spam.';
        return;
      }
      if (reset) {
        const { error } = await client.auth.updateUser({ password });
        if (error) { status.textContent = 'Não foi possível atualizar a senha. Confira o link ou tente uma senha diferente.'; return; }
        clearRecovery();
        reloadNotebook();
        return;
      }
      const { data, error } = creating
        ? await client.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } })
        : await client.auth.signInWithPassword({ email, password });
      if (error) {
        const messages = {
          email_not_confirmed: 'Confirme seu e-mail antes de entrar. Confira a caixa de entrada e o spam.',
          invalid_credentials: 'E-mail ou senha incorretos. Você pode pedir um link em Esqueci minha senha.',
          email_address_not_authorized: 'O envio de e-mail para este endereço ainda não está disponível. Entre em contato com o suporte do Marginalia.',
          over_email_send_rate_limit: 'O limite de envio de e-mails foi atingido. Aguarde antes de tentar novamente.'
        };
        status.textContent = messages[error.code] || 'Não foi possível acessar a conta agora. Tente novamente.';
        return;
      }
      if (data.session) { reloadNotebook(); return; }
      status.textContent = 'Confira seu e-mail para confirmar a conta. Depois, volte ao Marginalia e entre.';
      form.elements.password.value = '';
    } catch { status.textContent = 'Não foi possível acessar a conta agora.'; }
    finally { button.disabled = false; }
  };
}
