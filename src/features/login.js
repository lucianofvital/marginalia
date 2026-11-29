import { cloudClient } from '../cloud.js';
import { cloudConfig } from '../cloud-config.js';
import { reloadNotebook } from '../account.js';
import { header } from '../ui.js';

export function login(root, { account, id }) {
  if (account) {
    root.innerHTML = '<p class="empty">Você já está conectado. <a href="#perfil">Abrir Perfil</a></p>';
    return;
  }
  const creating = id === 'criar-conta';
  root.innerHTML = `${header('CADERNO DIGITAL', creating ? 'Criar conta<span>.</span>' : 'Entrar<span>.</span>')}
    <form class="repertoire-form login-form">
      <label>E-mail<input name="email" type="email" autocomplete="username" required></label>
      <label>Senha<input name="password" type="password" minlength="${creating ? 6 : 1}" autocomplete="${creating ? 'new-password' : 'current-password'}" required></label>
      <button class="primary">${creating ? 'Criar conta' : 'Entrar'}</button>
      <p id="login-status" role="status"></p>
    </form>
    <button type="button" class="secondary login-google" id="login-google">Continuar com Google</button>
    <div class="actions login-links"><a class="secondary" href="${creating ? '#entrar' : '#entrar/criar-conta'}">${creating ? 'Já tenho conta' : 'Criar conta'}</a><a class="back" href="#inicio">Continuar sem login</a></div>`;
  const form = root.querySelector('form');
  const button = form.querySelector('button');
  const status = root.querySelector('#login-status');
  const google = root.querySelector('#login-google');
  google.onclick = async () => {
    if (!navigator.onLine) {
      status.textContent = 'Conecte-se à internet para entrar com Google.';
      return;
    }
    google.disabled = true;
    try {
      const client = await cloudClient(cloudConfig);
      const provider = await fetch(new URL('/auth/v1/settings', cloudConfig.url), {
        headers: { apikey: cloudConfig.apiKey }
      });
      const settings = provider.ok ? await provider.json() : null;
      if (!settings?.external?.google) {
        status.textContent = 'O login com Google ainda não está habilitado. Entre com e-mail e senha.';
        return;
      }
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google', options: { redirectTo: new URL('./', location.href).href, queryParams: { prompt: 'select_account' } }
      });
      if (error) throw error;
    } catch { status.textContent = 'Não foi possível iniciar o login com Google. Tente novamente.'; }
    finally { google.disabled = false; }
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (button.disabled) return;
    if (!navigator.onLine) { status.textContent = 'Conecte-se à internet para acessar sua conta.'; return; }
    button.disabled = true;
    status.textContent = creating ? 'Criando conta…' : 'Entrando…';
    const credentials = { email: form.elements.email.value.trim(), password: form.elements.password.value };
    try {
      const client = await cloudClient(cloudConfig);
      const { data, error } = creating
        ? await client.auth.signUp({ ...credentials, options: { emailRedirectTo: new URL('./', location.href).href } })
        : await client.auth.signInWithPassword(credentials);
      if (error) {
        status.textContent = creating ? 'Não foi possível criar a conta. Verifique o e-mail e a senha ou tente novamente.' : 'Não foi possível entrar. Verifique o e-mail, a senha e a confirmação da conta.';
        return;
      }
      if (data.session) { reloadNotebook(); return; }
      status.textContent = 'Confira seu e-mail para confirmar a conta. Depois, volte ao Marginalia e entre.';
      form.elements.password.value = '';
    } catch { status.textContent = 'Não foi possível acessar a conta agora.'; }
    finally { button.disabled = false; }
  };
}
