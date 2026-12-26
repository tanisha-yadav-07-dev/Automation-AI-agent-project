-- Workmate proposal, conversation, agreement and transactional outbox.
-- Apply once to Supabase project "sup" (cdvavytxesjhoofbagwa).
create table if not exists public.workmate_proposals (
  id uuid primary key default gen_random_uuid(),
  session_hash text not null unique check (length(session_hash) = 64),
  customer_name text not null check (char_length(customer_name) between 1 and 80),
  customer_email text not null check (char_length(customer_email) between 3 and 254),
  initial_message text not null check (char_length(initial_message) between 5 and 3000),
  proposal jsonb not null default '{}'::jsonb,
  status text not null default 'chatting' check (status in ('chatting','quoted','accepted','expired')),
  message_count integer not null default 1 check (message_count between 1 and 51),
  last_user_message_at timestamptz not null default now(),
  assistant_pending_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);
alter table public.workmate_proposals add column if not exists assistant_pending_until timestamptz;
create index if not exists workmate_proposals_expiry_idx on public.workmate_proposals (expires_at);
create index if not exists workmate_proposals_email_created_idx on public.workmate_proposals (customer_email, created_at desc);

create table if not exists public.workmate_messages (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.workmate_proposals(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  request_id uuid,
  content text not null check (char_length(content) between 1 and 4000),
  created_at timestamptz not null default now()
);
create unique index if not exists workmate_messages_request_idx
  on public.workmate_messages (proposal_id, request_id) where request_id is not null;
create index if not exists workmate_messages_proposal_created_idx
  on public.workmate_messages (proposal_id, created_at);

create table if not exists public.workmate_agreements (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null unique references public.workmate_proposals(id) on delete restrict,
  customer_name text not null,
  customer_email text not null,
  automation_title text not null,
  scope text not null,
  deliverables jsonb not null,
  price_cents integer not null check (price_cents > 0),
  currency text not null check (currency = 'USD'),
  timeline_days integer not null check (timeline_days between 10 and 14),
  terms text not null,
  status text not null default 'accepted' check (status in ('accepted','cancelled')),
  accepted_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Keep existing installations compatible with zero-cost demo agreements.
alter table public.workmate_agreements drop constraint if exists workmate_agreements_price_cents_check;
alter table public.workmate_agreements add constraint workmate_agreements_price_cents_check check (price_cents >= 0);
alter table public.workmate_agreements drop constraint if exists workmate_agreements_timeline_days_check;
alter table public.workmate_agreements add constraint workmate_agreements_timeline_days_check check (timeline_days between 5 and 14);

create table if not exists public.workmate_email_outbox (
  id uuid primary key default gen_random_uuid(),
  agreement_id uuid not null references public.workmate_agreements(id) on delete cascade,
  recipient text not null,
  email_type text not null check (email_type in ('customer_confirmation','owner_notification')),
  status text not null default 'pending' check (status in ('pending','sending','sent')),
  claimed_at timestamptz,
  attempts integer not null default 0 check (attempts between 0 and 20),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (agreement_id, recipient, email_type)
);
alter table public.workmate_email_outbox add column if not exists claimed_at timestamptz;
alter table public.workmate_email_outbox drop constraint if exists workmate_email_outbox_status_check;
alter table public.workmate_email_outbox add constraint workmate_email_outbox_status_check
  check (status in ('pending','sending','sent'));

alter table public.workmate_proposals enable row level security;
alter table public.workmate_messages enable row level security;
alter table public.workmate_agreements enable row level security;
alter table public.workmate_email_outbox enable row level security;

revoke all on table public.workmate_proposals, public.workmate_messages,
  public.workmate_agreements, public.workmate_email_outbox from public, anon, authenticated, service_role;
grant usage on schema public to service_role;
grant select, insert, update on table public.workmate_proposals to service_role;
grant select, insert on table public.workmate_messages to service_role;
grant select, insert on table public.workmate_agreements to service_role;
grant select, insert, update on table public.workmate_email_outbox to service_role;

create or replace function public.create_workmate_proposal(
  p_session_hash text, p_customer_name text, p_customer_email text,
  p_initial_message text, p_proposal jsonb, p_status text
) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_status not in ('chatting','quoted') then raise exception 'Invalid proposal state'; end if;
  perform pg_advisory_xact_lock(hashtextextended(lower(p_customer_email),0));
  if (select count(*) from public.workmate_proposals
      where customer_email=lower(p_customer_email)
        and created_at > now() - interval '24 hours') >= 3 then
    raise exception 'Email intake limit reached';
  end if;
  insert into public.workmate_proposals(
    session_hash,customer_name,customer_email,initial_message,proposal,status,message_count
  ) values (
    p_session_hash,p_customer_name,p_customer_email,p_initial_message,p_proposal,p_status,1
  ) returning id into v_id;
  insert into public.workmate_messages(proposal_id,role,content)
  values (v_id,'user',p_initial_message),(v_id,'assistant',p_proposal->>'reply');
  return jsonb_build_object('id',v_id);
end;
$$;

create or replace function public.save_workmate_assistant_message(
  p_session_hash text, p_content text, p_proposal jsonb, p_status text
) returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare
  v_proposal public.workmate_proposals%rowtype;
begin
  select * into v_proposal from public.workmate_proposals
  where session_hash=p_session_hash for update;
  if not found or v_proposal.expires_at<=now()
    or v_proposal.status not in ('chatting','quoted') then
    raise exception 'Proposal session unavailable';
  end if;
  if p_status not in ('chatting','quoted') then raise exception 'Invalid proposal state'; end if;
  if v_proposal.status='quoted' and p_status<>'quoted' then raise exception 'Quoted proposal is locked'; end if;
  update public.workmate_proposals
  set proposal=p_proposal,status=p_status,assistant_pending_until=null,updated_at=now()
  where id=v_proposal.id;
  insert into public.workmate_messages(proposal_id,role,content)
  values (v_proposal.id,'assistant',p_content);
  return true;
end;
$$;

create or replace function public.append_workmate_user_message(
  p_session_hash text, p_request_id uuid, p_content text
) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  v_proposal public.workmate_proposals%rowtype;
  v_existing public.workmate_messages%rowtype;
  v_message public.workmate_messages%rowtype;
begin
  select * into v_proposal from public.workmate_proposals
  where session_hash = p_session_hash for update;
  if not found or v_proposal.expires_at <= now()
    or v_proposal.status not in ('chatting','quoted') then
    raise exception 'Proposal session unavailable';
  end if;

  select * into v_existing from public.workmate_messages
  where proposal_id = v_proposal.id and request_id = p_request_id;
  if found then
    return jsonb_build_object('proposalId',v_proposal.id,'messageId',v_existing.id,'duplicate',true);
  end if;

  if v_proposal.message_count >= 51 then raise exception 'Conversation limit reached'; end if;
  if v_proposal.assistant_pending_until is not null and v_proposal.assistant_pending_until > now() then
    raise exception 'Please wait for the assistant response';
  end if;

  insert into public.workmate_messages (proposal_id,role,request_id,content)
  values (v_proposal.id,'user',p_request_id,p_content) returning * into v_message;

  update public.workmate_proposals
  set message_count = message_count + 1, last_user_message_at = now(),
      assistant_pending_until = now() + interval '45 seconds', updated_at = now()
  where id = v_proposal.id;

  return jsonb_build_object('proposalId',v_proposal.id,'messageId',v_message.id,'duplicate',false);
end;
$$;

create or replace function public.accept_workmate_proposal(
  p_session_hash text, p_owner_email text
) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  v_proposal public.workmate_proposals%rowtype;
  v_agreement public.workmate_agreements%rowtype;
begin
  select * into v_proposal from public.workmate_proposals
  where session_hash = p_session_hash for update;
  if not found or v_proposal.expires_at <= now() then raise exception 'Proposal session unavailable'; end if;

  if v_proposal.status = 'accepted' then
    select * into v_agreement from public.workmate_agreements where proposal_id = v_proposal.id;
    return to_jsonb(v_agreement);
  end if;
  if v_proposal.status <> 'quoted' then raise exception 'Proposal is not ready for acceptance'; end if;

  insert into public.workmate_agreements (
    proposal_id,customer_name,customer_email,automation_title,scope,
    deliverables,price_cents,currency,timeline_days,terms
  ) values (
    v_proposal.id,v_proposal.customer_name,v_proposal.customer_email,
    v_proposal.proposal->>'title',v_proposal.proposal->>'scope',
    coalesce(v_proposal.proposal->'deliverables','[]'::jsonb),
    (v_proposal.proposal->>'priceCents')::integer,'USD',
    (v_proposal.proposal->>'timelineDays')::integer,
    v_proposal.proposal->>'terms'
  ) returning * into v_agreement;

  update public.workmate_proposals set status='accepted',updated_at=now() where id=v_proposal.id;
  insert into public.workmate_email_outbox(agreement_id,recipient,email_type)
  values (v_agreement.id,v_agreement.customer_email,'customer_confirmation')
  on conflict (agreement_id,recipient,email_type) do nothing;
  if p_owner_email is not null and length(trim(p_owner_email)) between 3 and 254 then
    insert into public.workmate_email_outbox(agreement_id,recipient,email_type)
    values (v_agreement.id,lower(trim(p_owner_email)),'owner_notification')
    on conflict (agreement_id,recipient,email_type) do nothing;
  end if;
  return to_jsonb(v_agreement);
end;
$$;

create or replace function public.claim_workmate_email_outbox(p_agreement_id uuid)
returns table(id uuid,recipient text,email_type text,attempts integer)
language plpgsql security invoker set search_path = ''
as $$
begin
  return query
  with candidates as (
    select o.id
    from public.workmate_email_outbox o
    where o.agreement_id=p_agreement_id
      and (o.status='pending' or (o.status='sending' and o.claimed_at < now() - interval '2 minutes'))
    order by o.created_at
    for update skip locked
  )
  update public.workmate_email_outbox o
  set status='sending',claimed_at=now(),attempts=least(o.attempts+1,20)
  from candidates c
  where o.id=c.id
  returning o.id,o.recipient,o.email_type,o.attempts;
end;
$$;

revoke all on function public.create_workmate_proposal(text,text,text,text,jsonb,text) from public,anon,authenticated;
revoke all on function public.save_workmate_assistant_message(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.create_workmate_proposal(text,text,text,text,jsonb,text) to service_role;
revoke all on function public.claim_workmate_email_outbox(uuid) from public,anon,authenticated;
grant execute on function public.claim_workmate_email_outbox(uuid) to service_role;
grant execute on function public.save_workmate_assistant_message(text,text,jsonb,text) to service_role;
revoke all on function public.append_workmate_user_message(text,uuid,text) from public,anon,authenticated;
revoke all on function public.accept_workmate_proposal(text,text) from public,anon,authenticated;
grant execute on function public.append_workmate_user_message(text,uuid,text) to service_role;
grant execute on function public.accept_workmate_proposal(text,text) to service_role;


-- Roll back a customer message if the AI provider fails, so transient outages
-- do not consume the customer's follow-up allowance or leave a pending lock.
create or replace function public.release_workmate_user_message(
  p_session_hash text, p_request_id uuid
) returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare
  v_proposal public.workmate_proposals%rowtype;
  v_deleted integer;
begin
  select * into v_proposal from public.workmate_proposals
  where session_hash=p_session_hash for update;
  if not found then return false; end if;

  delete from public.workmate_messages
  where proposal_id=v_proposal.id and request_id=p_request_id and role='user';
  get diagnostics v_deleted = row_count;

  if v_deleted > 0 then
    update public.workmate_proposals
    set message_count=greatest(1,message_count-1),
        assistant_pending_until=null,updated_at=now()
    where id=v_proposal.id;
    return true;
  end if;
  return false;
end;
$$;

revoke all on function public.release_workmate_user_message(text,uuid) from public,anon,authenticated;
grant execute on function public.release_workmate_user_message(text,uuid) to service_role;
