-- CRM Template — esquema base. Valores monetários em centavos (bigint).

create table usuarios (
  id         serial primary key,
  nome       text not null,
  apelido    text not null unique,
  email      text unique,                -- sem e-mail: pode ser responsável por leads, mas não entra no painel
  telefone   text,
  ativo      boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table produtos (
  id         serial primary key,
  slug       text not null unique,
  nome       text not null,
  descricao  text,
  status     text not null default 'producao'
             check (status in ('ideia','em_desenvolvimento','producao','pausado','encerrado')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table contatos (
  id         bigserial primary key,
  nome       text not null,
  empresa    text,
  email      text,
  telefone   text,
  notas      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table leads (
  id                      bigserial primary key,
  contato_id              bigint not null references contatos(id),
  produto_id              int references produtos(id),
  etapa                   text not null default 'novo'
                          check (etapa in ('novo','contatado','qualificado','proposta','negociacao','ganho','perdido')),
  valor_estimado_centavos bigint check (valor_estimado_centavos >= 0),
  responsavel_usuario_id  int references usuarios(id),
  origem                  text,
  motivo_perda            text,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);
create index on leads (etapa);

create table interacoes (
  id          bigserial primary key,
  lead_id     bigint references leads(id),
  contato_id  bigint not null references contatos(id),
  tipo        text not null check (tipo in ('ligacao','whatsapp','email','reuniao','nota')),
  resumo      text not null,
  ocorrida_em timestamptz not null default now(),
  created_at  timestamptz not null default now()
);

-- Auditoria imutável
create table auditoria (
  id          bigserial primary key,
  ts          timestamptz not null default now(),
  ator        text not null,                           -- e-mail do usuário, 'agente' ou 'sistema'
  ator_tipo   text not null check (ator_tipo in ('humano','agente','sistema')),
  origem      text,                                    -- ex.: 'ui', 'integracao:xyz'
  acao        text not null check (acao in ('INSERT','UPDATE','DELETE')),
  entidade    text not null,
  entidade_id text not null,
  antes       jsonb,
  depois      jsonb
);
create index on auditoria (entidade, entidade_id);
create index on auditoria (ts desc);

create function auditoria_imutavel() returns trigger language plpgsql as $$
begin
  raise exception 'auditoria é imutável (% bloqueado)', tg_op;
end $$;
create trigger auditoria_sem_update_delete before update or delete on auditoria
  for each row execute function auditoria_imutavel();
create trigger auditoria_sem_truncate before truncate on auditoria
  for each statement execute function auditoria_imutavel();

-- Trigger genérico: registra toda escrita com o ator da transação (set_config app.*)
create function auditar() returns trigger language plpgsql as $$
declare
  v_ator text := coalesce(nullif(current_setting('app.ator', true), ''), 'sistema');
  v_tipo text := coalesce(nullif(current_setting('app.ator_tipo', true), ''), 'sistema');
  v_orig text := nullif(current_setting('app.origem', true), '');
  v_id   text;
begin
  v_id := case when tg_op = 'DELETE' then to_jsonb(old)->>'id' else to_jsonb(new)->>'id' end;
  insert into auditoria (ator, ator_tipo, origem, acao, entidade, entidade_id, antes, depois)
  values (v_ator, v_tipo, v_orig, tg_op, tg_table_name, v_id,
          case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
          case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end);
  return coalesce(new, old);
end $$;

create function toca_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array['usuarios','produtos','contatos','leads','interacoes']
  loop
    execute format('create trigger %I after insert or update or delete on %I for each row execute function auditar()', t||'_auditar', t);
    if t <> 'interacoes' then
      execute format('create trigger %I before update on %I for each row execute function toca_updated_at()', t||'_updated', t);
    end if;
  end loop;
end $$;
