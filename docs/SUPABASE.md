# Preparar a sincronização no Supabase

Os poemas continuam disponíveis no navegador para uso offline. A sincronização é iniciada manualmente no Perfil.

1. Em [Supabase](https://supabase.com/dashboard), crie um projeto chamado Marginalia. Escolha uma região e guarde a senha do banco em um gerenciador de senhas.
2. Abra **SQL Editor → New query**, cole o conteúdo de `supabase/001_poems.sql` deste projeto e clique em **Run**. Confirme em **Table Editor → poems** que a tabela existe e que RLS está ativo.
3. Em **Authentication → Users → Add user**, crie seu usuário com o e-mail que quer usar no Marginalia. Configure a confirmação desse usuário no painel. Em **Authentication → Sign In / Providers**, desative novos cadastros para manter o projeto pessoal. Se usar senha, guarde-a em um gerenciador de senhas.
4. Em **Connect** ou **Project Settings → API Keys**, copie **Project URL** e a chave **Publishable** (`sb_publishable_…`). Essas duas informações conectam o frontend ao Supabase. Guarde senha do banco, `service_role` e chaves `sb_secret_…` somente no ambiente administrativo.

5. Abra o Marginalia pelo endereço em que pretende usá-lo. Em **Perfil → Sincronização com Supabase**, cole a URL e a chave pública e clique em **Salvar conexão**.
6. Entre no painel do app com o e-mail e a senha do usuário criado no passo 3. O login do Supabase é independente do login que protege o site no ChatGPT Sites.
7. No dispositivo onde estão os poemas, clique em **Sincronizar poemas** e confirme. Se o acervo estiver em outro endereço, exporte antes o JSON no endereço antigo e importe no novo. Também é possível importar o ZIP neste app e sincronizar em seguida.
8. No celular ou em um segundo navegador, repita a configuração e o login. Clique em **Sincronizar poemas** para receber os registros. Faça um teste editando um rascunho em um dispositivo, sincronizando ali e então no outro.

Poemas, favoritos, tags, estados e lixeira são sincronizados. Repertórios, histórico de versões e preferências continuam locais. Quando duas cópias do mesmo poema mudam independentemente, a operação informa a divergência e preserva as duas. O histórico local guarda o texto anterior quando uma alteração da nuvem é recebida.

A configuração e a sessão são específicas do endereço e do navegador. Use um perfil de navegador separado para outra conta. A chave pública identifica o projeto. O Supabase Auth e as políticas de acesso por linha protegem os registros.

- [Chaves da API](https://supabase.com/docs/guides/api/api-keys)
- [Acesso por linha com RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Login com e-mail e senha](https://supabase.com/docs/guides/auth/passwords)
