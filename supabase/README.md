# Catálogo de turmas

A migração `20261223181248_turmas_catalogo.sql` foi aplicada ao projeto
`mfrsymbwjmisdpzigxeq` pelo SQL Editor do Supabase. Não reaplique o arquivo nesse
banco: as tabelas e os dados iniciais já existem. O arquivo fica como registro
reproduzível para outros ambientes; não foi registrado pelo `db push`.

- `turmas_categoria`: nome da categoria e ordem de apresentação.
- `turmas_horarios`: categoria, núcleo, título exibido, valor identificador e ordem.
- `valor` preserva os identificadores antigos usados em `plano.turmas` e
  `newsletters.target_turma`. Ao mudar um título, preserve esse identificador.
- Os dados iniciais são 4 categorias e 16 horários (15 na Matriz e 1 no MiniMundo).
- Planos e Informativos consultam as tabelas a cada carregamento da tela. Para
  visualizar alterações feitas diretamente no banco, recarregue a página.
- RLS está habilitada: usuários autenticados podem ler o catálogo; alterações
  ficam restritas ao acesso administrativo do banco, sem escrita pelo cliente.

As turmas personalizadas de planos existentes continuam em `plano.turmas`.
O cadastro de uma turma personalizada no formulário continua valendo apenas
para o plano, sem inserir automaticamente no catálogo compartilhado.

## Gerenciamento pelo painel

A opção **Gerenciar turmas**, em Planos e Produtos, oferece cadastro, edição e
exclusão de categorias e horários, além de ordem de exibição e filtros por núcleo
ou categoria. As ações verificam o perfil de administrador antes de usar o
cliente de serviço no servidor; nenhuma chave de serviço vai para o navegador e
as permissões diretas das tabelas continuam somente de leitura para clientes.

A migração `20261223194330_turmas_admin_crud.sql`, também aplicada pelo SQL
Editor, protege a exclusão de horários referenciados por planos ou informativos
e impede alterações no identificador estável `valor`. A chave estrangeira impede
excluir categorias com horários. A edição de nomes e títulos aparece nos
seletores e nas listas, preservando as referências já salvas.

Validação das ações: `node --test tests/turmas-actions.test.cjs`.
