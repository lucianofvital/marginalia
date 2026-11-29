# Preparar a sincronização no Supabase

Os poemas continuam disponíveis no navegador para uso offline. O backup dos poemas começa ao entrar em uma conta. Cada conta tem seu próprio caderno local.

1. Em [Supabase](https://supabase.com/dashboard), crie um projeto chamado Marginalia. Escolha uma região e guarde a senha do banco em um gerenciador de senhas.
2. Abra **SQL Editor → New query**, cole o conteúdo de `supabase/001_poems.sql` deste projeto e clique em **Run**. Confirme em **Table Editor → poems** que a tabela existe e que RLS está ativo.
3. Em **Authentication → Users → Add user**, crie seu usuário com o e-mail que quer usar no Marginalia. Configure a confirmação desse usuário no painel. Em **Authentication → Sign In / Providers**, desative novos cadastros para manter o projeto pessoal. Se usar senha, guarde-a em um gerenciador de senhas.
4. Em **Connect** ou **Project Settings → API Keys**, copie **Project URL** e a chave **Publishable** (`sb_publishable_…`). Essas duas informações conectam o frontend ao Supabase. Guarde senha do banco, `service_role` e chaves `sb_secret_…` somente no ambiente administrativo.

5. Na implantação do GitHub Pages, preencha a URL e a chave pública em `src/cloud-config.js` e publique a revisão. O Perfil usa a conexão definida na implantação. Incremente a versão do cache em `sw.js` sempre que publicar outra configuração.
6. Na tela **Entrar**, acesse sua conta com o e-mail e a senha do usuário criado no passo 3. O login do Supabase é independente do login que protege o site no ChatGPT Sites.
7. No dispositivo onde estão os poemas, entre com sua conta. Use **Perfil → Importar e exportar → Trazer poemas de visitante** para copiar poemas que ainda estão no caderno local de visitante. Se o acervo estiver em outro endereço, exporte antes o JSON no endereço antigo e importe no novo. Também é possível importar o ZIP neste app e sincronizar em seguida.
8. No celular ou em um segundo navegador, abra o mesmo endereço e entre na sua conta. Aguarde a sincronização ou use **Perfil → Atualizar agora**. Faça um teste editando um rascunho em um dispositivo, sincronizando ali e então no outro.

Poemas, favoritos, tags, estados e lixeira são sincronizados. Repertórios, histórico de versões e preferências continuam locais. Quando duas cópias do mesmo poema mudam independentemente, a operação informa a divergência e preserva as duas. O histórico local guarda o texto anterior quando uma alteração da nuvem é recebida.

A sessão é específica do endereço e do navegador. A configuração do projeto vale para todos os dispositivos que abrem a versão publicada. Use um perfil de navegador separado para outra conta. A chave pública identifica o projeto. O Supabase Auth e as políticas de acesso por linha protegem os registros.

- [Chaves da API](https://supabase.com/docs/guides/api/api-keys)
- [Acesso por linha com RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Login com e-mail e senha](https://supabase.com/docs/guides/auth/passwords)

## Página pública

1. Execute `supabase/002_publication.sql` no SQL Editor do projeto.
2. No comentário final do script, copie o comando `insert into marginalia_private.publisher` com o `select` abaixo dele e retire os sinais de comentário. Substitua o e-mail de exemplo pelo e-mail do autor cadastrado no Supabase. Execute esse comando no SQL Editor. O banco autoriza uma única conta a publicar.
3. Entre no caderno com essa conta. Abra um poema finalizado e, em **Página pública**, selecione **Publicar poema**. Somente título e texto da versão escolhida são copiados para a página pública.
4. Abra `publico.html` sem login para conferir. Use **Retirar publicação** antes de mover o original para a lixeira se quiser retirá-lo também da página pública.

## Entrar com Google

1. No Google Cloud, configure o consentimento OAuth e crie um cliente OAuth do tipo **Aplicativo da Web**.
2. Nas URIs de redirecionamento do cliente, registre `https://elhkksqkaplltvlaxglr.supabase.co/auth/v1/callback`.
3. No Supabase, em **Authentication → Sign In / Providers → Google**, habilite o provedor e preencha o ID do cliente e o segredo do Google nos campos do painel.
4. Em **Authentication → URL Configuration**, configure o Site URL como `https://lucianofvital.github.io/marginalia/` e confira a mesma URL na lista de redirecionamentos permitidos. Caso o consentimento do Google esteja em modo de teste, adicione o e-mail de teste no Google Cloud.
5. Abra o Marginalia e teste **Entrar → Continuar com Google**. O navegador conclui o retorno via PKCE.

O segredo do Google permanece na configuração do Supabase.
