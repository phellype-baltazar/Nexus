# Nossa Praia

Aplicativo independente na branch nossa-praia. Não mesclar na main do Nexus.

Next.js e Supabase. Use npm install e npm run dev. Em produção, o projeto Vercel nossa-praia-baltazar recebe os arquivos diretamente, sem sincronização automática com a main. Configure PRAIA_SECRET, SUPABASE_URL e SUPABASE_KEY (publicável) no servidor. Nunca envie credenciais ao Git.

O banco Project Management já recebeu a migração. Para outro banco com pgcrypto em extensions, substitua SECRET_HASH em schema.sql pelo SHA-256 hexadecimal de PRAIA_SECRET antes de aplicar uma única vez.

O cadastro é aberto. Os usuários autenticados podem consultar a agenda, reservar noites e cancelar as próprias reservas futuras. Entrada às 14h e saída às 12h. O banco impede sobreposição usando uma restrição de exclusão. O compartilhamento pelo WhatsApp depende da confirmação no aparelho.
Para uma instalação nova, aplicar bate-volta.sql após schema.sql e depois horarios.sql. Um toque seleciona o dia inteiro (00h até a meia-noite seguinte). Uma data posterior indica a saída de uma estadia com pernoite.

Antes de confirmar, é possível ajustar a entrada e a saída de meia em meia hora.
