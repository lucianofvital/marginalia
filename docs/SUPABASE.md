# Preparar a sincronização no Supabase

O importador de ZIP grava no navegador. A sincronização só começa depois de ligar o aplicativo ao seu projeto Supabase e iniciar uma sessão do Supabase Auth.

1. Em [Supabase](https://supabase.com/dashboard), crie um projeto chamado Marginalia. Escolha uma região e guarde a senha do banco em um gerenciador de senhas.
2. Abra **SQL Editor → New query**, cole o conteúdo de `supabase/001_poems.sql` deste projeto e clique em **Run**. Confirme em **Table Editor → poems** que a tabela existe e que RLS está ativo.
3. Em **Authentication → Users → Add user**, crie seu usuário com o e-mail que quer usar no Marginalia. Configure a confirmação desse usuário no painel. Em **Authentication → Sign In / Providers**, desative novos cadastros para manter o projeto pessoal. Se usar senha, guarde-a em um gerenciador de senhas.
4. Em **Connect** ou **Project Settings → API Keys**, copie **Project URL** e a chave **Publishable** (`sb_publishable_…`). Essas duas informações conectam o frontend ao Supabase. Guarde senha do banco, `service_role` e chaves `sb_secret_…` somente no ambiente administrativo.
5. Configure o cliente no app com `createClient(projectUrl, publishableKey)` e conecte o formulário de entrada ao Supabase Auth. O login que protege o link do Sites e a sessão do banco são independentes.
6. Ligue a camada de persistência à tabela mantendo o IndexedDB como cópia offline. Na primeira sincronização, associe os IDs locais à conta autenticada e importe o acervo atual. O repositório deve persistir operações pendentes no IndexedDB e reaplicá-las quando houver conexão. Atualize por ID e revisão esperada, usando `revision` para detectar conflitos antes de substituir um verso. Mantenha `deleted_at` nas sincronizações para propagar a lixeira.
7. Teste com dois navegadores autenticados. Crie, edite e favorite em um deles, verifique a atualização no outro, repita offline e confirme que a reabertura no Palco funciona. A tabela inicial cobre poemas. Histórico remoto, repertórios e preferências exigem tabelas e sincronização próprias.

Referências oficiais

- [Chaves da API](https://supabase.com/docs/guides/api/api-keys)
- [Acesso por linha com RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Login com e-mail e senha](https://supabase.com/docs/guides/auth/passwords)
