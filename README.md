# Famiglia Mingotti — Site + Dashboard operacional (conceito independente)

> Projeto demonstrativo e **não oficial**. O visual, a marca e o cardápio precisam de aprovação do estabelecimento antes do uso comercial. **Os 12 preços e alguns pratos são ilustrativos.** Não processe pedidos reais de clientes do restaurante sem autorização.

## Links

- Site público: https://famigliamingotti.onrender.com
- Login de funcionários: https://famigliamingotti.onrender.com/admin.html
- GitHub: https://github.com/rafaeliatestee-arch/famigliamingotti
- Supabase (projeto): https://supabase.com/dashboard/project/rdexwwhjzvldjxzssprf
- Render: https://dashboard.render.com/static/srv-dccrli3rjlhs73a249eg

## Banco de dados e integrações

O projeto está integrado ao Supabase `rdexwwhjzvldjxzssprf`. Foi criado com migrations: staff_profiles, dining_tables, dining_sessions, dining_guests, menu_categories, menu_items, orders, order_lines, payments, reservations e restaurant_settings. Todas as tabelas públicas usam RLS.

A interface usa apenas a chave **publishable** (chave pública e de baixo privilégio). A autorização interna é feita por Supabase Auth + linha em `staff_profiles`; as ações sensíveis verificam permissões no servidor.

## IMPORTANTE: ativar o primeiro administrador

Se ainda não houver um perfil de administrador para seu login, siga o procedimento abaixo de autorização. Nunca compartilhe credenciais ou senhas pelo código.

1. Abra [Supabase Auth → Users](https://supabase.com/dashboard/project/rdexwwhjzvldjxzssprf/auth/users).
2. Crie o usuário administrador com um e-mail seu e uma senha forte, pelo botão **Add user** (e marque confirmação de e-mail se a interface oferecer essa opção).
3. Abra [SQL Editor](https://supabase.com/dashboard/project/rdexwwhjzvldjxzssprf/sql/new). Execute o SQL abaixo, **substituindo o e-mail** pelo da conta criada:

```sql
insert into public.staff_profiles (user_id,full_name,role,active)
select id,'Administrador','admin',true
from auth.users where lower(email)=lower('COLOQUE_SEU_EMAIL_AQUI')
on conflict (user_id) do update
set role='admin',active=true;
```

4. Acesse `/admin.html` e entre com esse e-mail e senha.

Para cadastrar funcionários adicionais, adicione usuários no Supabase Auth e registre uma linha em `staff_profiles` com função `manager`, `waiter`, `kitchen` ou `reception`. Não crie senhas em código ou nas tabelas públicas.

## Atendimento por QR Code — sem PIN

1. Cada mesa tem um **QR Code fixo**. O cliente escaneia, informa somente seu primeiro nome e acessa o cardápio.
2. Se estiver **livre**, a primeira pessoa a entrar abre automaticamente uma sessão nova. Não precisa chamar o garçom para informar código ou abrir atendimento.
3. Os outros clientes escaneiam o mesmo QR, escolhem seus nomes e fazem pedidos independentes; a equipe recebe tudo agrupado na mesma mesa.
4. O funcionário pode abrir a sessão antecipadamente. Se houver abuso, a gerência pode desligar a **abertura automática** de uma mesa na dashboard.
5. Todos os pedidos chegam com status **Novo**, para a equipe aceitar antes do preparo. Valores e taxa de serviço são calculados no banco.
6. A equipe registra os pagamentos recebidos fora do aplicativo. Quando todos saírem, o funcionário **encerra o atendimento** e a mesa entra em **Limpeza**.
7. Enquanto estiver em limpeza, o QR não aceita novas pessoas nem pedidos. Depois que a equipe marcar **Mesa limpa e disponível**, o primeiro acesso seguinte cria uma **nova sessão**, sem misturar contas.

**Segurança:** um QR impresso é permanente. Alguém que copie ou fotografe seu link pode reutilizá-lo remotamente; o QR sozinho não comprova presença física. O sistema usa tokens difíceis de adivinhar, limites de novas entradas e pedidos, confirmação pela equipe antes do preparo, encerramento manual e opção de desativar abertura automática. Antes de uso comercial, convém adicionar monitoramento de abuso, troca de tokens quando necessário e avaliação dos controles operacionais. O token individual de um cliente da sessão antiga não serve para fazer pedidos na nova sessão.

## Reservas

O formulário do site registra solicitações na dashboard do **protótipo**, sem confirmar reservas oficiais. A equipe confirma ou altera o status no painel. Há um limite básico de solicitações repetidas por telefone; antes de uma operação pública real, integre controles antiabuso adicionais, LGPD e contato oficial.

## Tecnologia e arquivos

- `index.html`, `styles.css`, `src/main.js`: site público, cardápio, pedido e QR.
- `admin.html`, `admin.css`, `src/admin.js`: login e dashboard responsiva.
- `src/backend.js`, `src/config.js`: comunicação com Supabase Auth, PostgREST e Realtime.
- `sw.js`, `manifest.webmanifest`: estrutura PWA.
- `data-menu.json`: fallback ilustrativo se o catálogo remoto não carregar.

## Limites desta versão

- Funcionários precisam de login e perfil autorizado no Supabase Auth; credenciais não ficam no código.
- **Não há cobrança online, emissão fiscal ou conciliação com PDV**; registrar pagamento significa que um funcionário confirmou o recebimento por outro meio.
- O rateio por pessoa é baseado no próprio consumo e na taxa de serviço aplicada aos pedidos; divisão personalizada/equivalente e estornos requerem uma próxima implementação segura.
- As imagens têm fontes externas e o fallback PWA não mantém fotos offline.
- QR Codes ainda são renderizados por um serviço externo; em produção, é recomendável gerá-los localmente e evitar compartilhamento de tokens com terceiros.
- Antes de usar com clientes reais: testes de ponta a ponta com contas autorizadas, auditoria das funções SECURITY DEFINER, proteção antiabuso, LGPD e configuração do domínio e cardápio oficiais.

## Deploy

A branch `main` está conectada ao [Static Site no Render](https://dashboard.render.com/static/srv-dccrli3rjlhs73a249eg). A publicação pode ser acionada pelo Render em caso de webhook indisponível. Os arquivos são estáticos; não há build ou chave secreta no navegador.
