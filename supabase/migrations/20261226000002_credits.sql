-- Every balance change goes through add_credits, which locks the profile row,
-- so two requests at once can never spend the same credit.
create function public.add_credits(
  p_user uuid, p_delta int, p_reason text,
  p_generation uuid default null, p_external_ref text default null
) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_balance int;
begin
  perform 1 from public.profiles where id = p_user for update;
  if not found then raise exception 'profile_not_found'; end if;

  select coalesce(sum(delta), 0) into v_balance from public.credit_ledger where user_id = p_user;

  -- A repeated payment webhook changes nothing.
  if p_external_ref is not null
     and exists (select 1 from public.credit_ledger where external_ref = p_external_ref) then
    return v_balance;
  end if;

  if p_delta = 0 then return v_balance; end if;
  insert into public.credit_ledger (user_id, delta, reason, generation_id, external_ref, balance_after)
  values (p_user, p_delta, p_reason, p_generation, p_external_ref, v_balance + p_delta);
  return v_balance + p_delta;
end $$;

-- New user: profile + trial credits.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'given_name',
    split_part(new.raw_user_meta_data ->> 'full_name', ' ', 1), ''), 60));
  perform public.add_credits(new.id, 10, 'trial');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Closes a generation and returns credits for every image that was not delivered.
-- Returns false if it was already closed (for example by the stale sweep).
create function public.finish_generation(p_id uuid, p_paths text[]) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  g public.generations;
  v_missing int;
begin
  select * into g from public.generations where id = p_id for update;
  if not found or g.status <> 'pending' then return false; end if;

  update public.generations set
    status = case when cardinality(p_paths) = 0 then 'failed' else 'done' end,
    image_paths = p_paths, finished_at = now()
  where id = p_id;

  v_missing := greatest(g.image_count - cardinality(p_paths), 0);
  if v_missing * g.credits_per_image > 0 then
    perform public.add_credits(g.user_id, v_missing * g.credits_per_image, 'refund', g.id);
  end if;
  return true;
end $$;

-- Refunds generations whose function died before closing them. Safe to run any time.
create function public.refund_stale_generations(p_user uuid default null) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_count int := 0;
begin
  for v_id in
    select id from public.generations
    where status = 'pending' and created_at < now() - interval '10 minutes'
      and (p_user is null or user_id = p_user)
  loop
    if public.finish_generation(v_id, '{}') then v_count := v_count + 1; end if;
  end loop;
  return v_count;
end $$;

-- Charges up front. Returns 'ok', 'insufficient' or 'duplicate'.
create function public.begin_generation(
  p_id uuid, p_user uuid, p_template text, p_style text, p_description text,
  p_model text, p_count int, p_credits_per_image int
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_balance int;
begin
  perform public.refund_stale_generations(p_user);
  perform 1 from public.profiles where id = p_user for update;
  if not found then raise exception 'profile_not_found'; end if;
  if exists (select 1 from public.generations where id = p_id) then return 'duplicate'; end if;

  select coalesce(sum(delta), 0) into v_balance from public.credit_ledger where user_id = p_user;
  if v_balance < p_count * p_credits_per_image then return 'insufficient'; end if;

  insert into public.generations (id, user_id, template, style, description, model_id, image_count, credits_per_image)
  values (p_id, p_user, p_template, p_style, p_description, p_model, p_count, p_credits_per_image);
  perform public.add_credits(p_user, -p_count * p_credits_per_image, 'generation', p_id);
  return 'ok';
end $$;

-- Monthly renewal for paid plans: tops the balance up to the plan's allowance.
-- Anything above it (a purchased pack) is kept. Only users the payment provider
-- reports as paid should be on 'basic' or 'plus'.
create function public.renew_credits() returns int
language plpgsql security definer set search_path = '' as $$
declare
  p record;
  v_balance int;
  v_count int := 0;
begin
  for p in select id, monthly_credits from public.profiles
    where plan <> 'trial' and renews_at <= now() for update skip locked
  loop
    select coalesce(sum(delta), 0) into v_balance from public.credit_ledger where user_id = p.id;
    perform public.add_credits(p.id, greatest(p.monthly_credits - v_balance, 0), 'renewal');
    update public.profiles set renews_at = renews_at + interval '1 month' where id = p.id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end $$;

-- The signed-in user's balance (reads through RLS).
create function public.credit_balance() returns int
language sql stable set search_path = '' as $$
  select coalesce(sum(delta), 0)::int from public.credit_ledger where user_id = (select auth.uid())
$$;

-- Only the server may move credits.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
grant execute on function public.is_admin(), public.credit_balance() to authenticated;
