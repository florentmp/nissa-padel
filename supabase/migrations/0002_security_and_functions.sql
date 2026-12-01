-- NISSA PADEL — sécurité (RLS), fonctions métier, audit

-- ---------- Helpers de rôle ----------
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('staff', 'admin', 'super_admin'));
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('admin', 'super_admin'));
$$;
create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'super_admin');
$$;

-- ---------- Création automatique du profil ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Registre des crédits : immuable ----------
create or replace function public.ledger_immutable() returns trigger
language plpgsql as $$
begin raise exception 'credit_ledger est en écriture seule'; end $$;
create trigger credit_ledger_no_update before update or delete on public.credit_ledger
  for each row execute function public.ledger_immutable();

-- ---------- Journal d'audit ----------
create or replace function public.log_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into audit_log (actor_id, action, table_name, row_id, old_data, new_data)
  values (auth.uid(), tg_op, tg_table_name,
          coalesce((case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end) ->> 'id',
                   (case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end) ->> 'weekday'),
          case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
          case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end);
  return null;
end $$;
create trigger audit_plans after insert or update or delete on public.plans for each row execute function public.log_change();
create trigger audit_price_rules after insert or update or delete on public.price_rules for each row execute function public.log_change();
create trigger audit_opening_hours after insert or update or delete on public.opening_hours for each row execute function public.log_change();
create trigger audit_courts after insert or update or delete on public.courts for each row execute function public.log_change();
create trigger audit_events after insert or update or delete on public.events for each row execute function public.log_change();
create trigger audit_refunds after insert or update or delete on public.refunds for each row execute function public.log_change();
create trigger audit_profile_role after update of role on public.profiles for each row
  when (old.role is distinct from new.role) execute function public.log_change();

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.club_settings enable row level security;
alter table public.courts enable row level security;
alter table public.opening_hours enable row level security;
alter table public.price_rules enable row level security;
alter table public.court_blocks enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_players enable row level security;
alter table public.plans enable row level security;
alter table public.payments enable row level security;
alter table public.refunds enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.events enable row level security;
alter table public.event_registrations enable row level security;
alter table public.coaches enable row level security;
alter table public.news_posts enable row level security;
alter table public.audit_log enable row level security;

-- Profils : chacun lit/modifie le sien (sans pouvoir changer son rôle), le staff lit tout
create policy profiles_select on public.profiles for select using (id = auth.uid() or public.is_staff());
create policy profiles_update_own on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_update_admin on public.profiles for update using (public.is_admin()) with check (public.is_admin());
revoke update on public.profiles from authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
-- Le rôle ne se change que via la fonction admin_set_role (ci-dessous)

-- Données de référence : lecture publique, écriture admin
create policy ref_read on public.courts for select using (true);
create policy ref_write on public.courts for all using (public.is_admin()) with check (public.is_admin());
create policy ref_read on public.opening_hours for select using (true);
create policy ref_write on public.opening_hours for all using (public.is_admin()) with check (public.is_admin());
create policy ref_read on public.price_rules for select using (active or public.is_admin());
create policy ref_write on public.price_rules for all using (public.is_admin()) with check (public.is_admin());
create policy ref_read on public.plans for select using (active or public.is_admin());
create policy ref_write on public.plans for all using (public.is_admin()) with check (public.is_admin());
create policy ref_read on public.club_settings for select using (true);
create policy ref_write on public.club_settings for update using (public.is_admin()) with check (public.is_admin());
create policy ref_read on public.coaches for select using (active or public.is_admin());
create policy ref_write on public.coaches for all using (public.is_admin()) with check (public.is_admin());
create policy ref_read on public.news_posts for select using (published or public.is_staff());
create policy ref_write on public.news_posts for all using (public.is_staff()) with check (public.is_staff());
create policy ref_read on public.events for select using (published or public.is_staff());
create policy ref_write on public.events for all using (public.is_staff()) with check (public.is_staff());
create policy ref_read on public.court_blocks for select using (true);
create policy ref_write on public.court_blocks for all using (public.is_staff()) with check (public.is_staff());

-- Réservations : lecture des siennes (le staff voit tout). Aucune écriture directe : uniquement via les fonctions.
create policy bookings_select on public.bookings for select using (user_id = auth.uid() or public.is_staff());
create policy players_select on public.booking_players for select using (
  exists (select 1 from bookings b where b.id = booking_id and (b.user_id = auth.uid() or public.is_staff())));

-- Paiements, remboursements, crédits : lecture seule pour l'utilisateur concerné
create policy payments_select on public.payments for select using (user_id = auth.uid() or public.is_admin());
create policy refunds_select on public.refunds for select using (
  public.is_admin() or exists (select 1 from payments p where p.id = payment_id and p.user_id = auth.uid()));
create policy ledger_select on public.credit_ledger for select using (user_id = auth.uid() or public.is_admin());
create policy registrations_select on public.event_registrations for select using (user_id = auth.uid() or public.is_staff());
create policy audit_select on public.audit_log for select using (public.is_admin());

-- Disponibilités : créneaux occupés exposés sans données personnelles
create or replace function public.busy_slots(p_from timestamptz, p_to timestamptz)
returns table (court_id uuid, during tstzrange)
language sql stable security definer set search_path = public as $$
  select b.court_id, b.during from bookings b
   where b.status in ('pending', 'confirmed', 'completed', 'no_show') and b.during && tstzrange(p_from, p_to)
     and (b.status <> 'pending' or b.hold_expires_at > now())
  union all
  select cb.court_id, cb.during from court_blocks cb where cb.during && tstzrange(p_from, p_to);
$$;

-- ---------- Libère les réservations en attente expirées ----------
create or replace function public.release_expired_holds() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update bookings set status = 'cancelled', cancelled_at = now()
   where status = 'pending' and hold_expires_at is not null and hold_expires_at < now();
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------- Calcul / validation d'un créneau (interne) ----------
create or replace function public._validate_slot(p_court_id uuid, p_start timestamptz, p_duration int)
returns table (activity public.activity, price_cents int, during tstzrange)
language plpgsql stable security definer set search_path = public as $$
declare
  v_court courts%rowtype; v_tz text; v_oh opening_hours%rowtype;
  v_local_start timestamp; v_local_end timestamp; v_price int; v_range tstzrange;
begin
  select * into v_court from courts where id = p_court_id and courts.active;
  if not found then raise exception 'terrain_introuvable'; end if;
  if p_start <= now() then raise exception 'creneau_passe'; end if;
  select timezone into v_tz from club_settings;
  v_local_start := p_start at time zone v_tz;
  v_local_end := (p_start + make_interval(mins => p_duration)) at time zone v_tz;
  select * into v_oh from opening_hours where weekday = extract(dow from v_local_start)::int;
  if not found or v_oh.closed or v_local_start::time < v_oh.opens
     or v_local_end::date <> v_local_start::date or v_local_end::time > v_oh.closes then
    raise exception 'hors_horaires';
  end if;
  select pr.price_cents into v_price from price_rules pr
   where pr.activity = v_court.activity and pr.duration_minutes = p_duration and pr.active;
  if v_price is null then raise exception 'tarif_introuvable'; end if;
  v_range := tstzrange(p_start, p_start + make_interval(mins => p_duration));
  if exists (select 1 from court_blocks cb where cb.court_id = p_court_id and cb.during && v_range) then
    raise exception 'terrain_ferme';
  end if;
  return query select v_court.activity, v_price, v_range;
end $$;
revoke all on function public._validate_slot from public, anon, authenticated;

-- ---------- Réservation payée avec les crédits (atomique) ----------
create or replace function public.book_with_credits(p_court_id uuid, p_start timestamptz, p_duration_min int, p_players jsonb default '[]')
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); v_slot record; v_balance int; v_booking uuid; v_player jsonb;
begin
  if v_user is null then raise exception 'non_authentifie' using errcode = '28000'; end if;
  perform release_expired_holds();
  select * into v_slot from _validate_slot(p_court_id, p_start, p_duration_min);
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  select coalesce(sum(delta_cents), 0) into v_balance from credit_ledger where user_id = v_user;
  if v_balance < v_slot.price_cents then raise exception 'credits_insuffisants'; end if;
  begin
    insert into bookings (court_id, user_id, activity, during, status, price_cents, payment_method)
    values (p_court_id, v_user, v_slot.activity, v_slot.during, 'confirmed', v_slot.price_cents, 'credits')
    returning id into v_booking;
  exception when exclusion_violation then
    raise exception 'creneau_indisponible';
  end;
  insert into credit_ledger (user_id, delta_cents, kind, booking_id, note)
  values (v_user, -v_slot.price_cents, 'booking_debit', v_booking, 'Réservation');
  for v_player in select * from jsonb_array_elements(coalesce(p_players, '[]'::jsonb)) loop
    insert into booking_players (booking_id, display_name)
    values (v_booking, left(coalesce(v_player ->> 'name', ''), 100));
  end loop;
  return v_booking;
end $$;

-- ---------- Réservation en attente de paiement par carte (verrouille le créneau) ----------
create or replace function public.hold_booking_for_card(p_court_id uuid, p_start timestamptz, p_duration_min int, p_players jsonb default '[]')
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); v_slot record; v_booking uuid; v_player jsonb; v_hold int;
begin
  if v_user is null then raise exception 'non_authentifie' using errcode = '28000'; end if;
  perform release_expired_holds();
  select * into v_slot from _validate_slot(p_court_id, p_start, p_duration_min);
  select hold_minutes into v_hold from club_settings;
  begin
    insert into bookings (court_id, user_id, activity, during, status, price_cents, payment_method, hold_expires_at)
    values (p_court_id, v_user, v_slot.activity, v_slot.during, 'pending', v_slot.price_cents, 'card', now() + make_interval(mins => v_hold))
    returning id into v_booking;
  exception when exclusion_violation then
    raise exception 'creneau_indisponible';
  end;
  for v_player in select * from jsonb_array_elements(coalesce(p_players, '[]'::jsonb)) loop
    insert into booking_players (booking_id, display_name) values (v_booking, left(coalesce(v_player ->> 'name', ''), 100));
  end loop;
  return v_booking;
end $$;

-- ---------- Annulation (remboursement en crédits si délai respecté) ----------
create or replace function public.cancel_booking(p_booking_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_b bookings%rowtype; v_deadline int;
begin
  select * into v_b from bookings where id = p_booking_id for update;
  if not found or (v_b.user_id <> auth.uid() and not is_staff()) then raise exception 'reservation_introuvable'; end if;
  if v_b.status not in ('pending', 'confirmed') then raise exception 'annulation_impossible'; end if;
  select cancel_deadline_hours into v_deadline from club_settings;
  if not is_staff() and lower(v_b.during) < now() + make_interval(hours => v_deadline) and v_b.status = 'confirmed' then
    raise exception 'delai_depasse';
  end if;
  update bookings set status = 'cancelled', cancelled_at = now() where id = p_booking_id;
  if v_b.status = 'confirmed' and v_b.payment_method = 'credits' then
    insert into credit_ledger (user_id, delta_cents, kind, booking_id, note, created_by)
    values (v_b.user_id, v_b.price_cents, 'booking_refund', v_b.id, 'Annulation de réservation', auth.uid());
  end if;
  -- Les réservations payées par carte sont remboursées via l'administration (Stripe).
end $$;

-- ---------- Inscription à un événement (liste d'attente automatique) ----------
create or replace function public.register_for_event(p_event_id uuid) returns public.registration_status
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); v_ev events%rowtype; v_taken int; v_status registration_status; v_balance int;
begin
  if v_user is null then raise exception 'non_authentifie' using errcode = '28000'; end if;
  select * into v_ev from events where id = p_event_id and published for update;
  if not found then raise exception 'evenement_introuvable'; end if;
  if v_ev.starts_at <= now() then raise exception 'evenement_passe'; end if;
  if exists (select 1 from event_registrations where event_id = p_event_id and user_id = v_user and status <> 'cancelled') then
    raise exception 'deja_inscrit';
  end if;
  select count(*) into v_taken from event_registrations where event_id = p_event_id and status = 'registered';
  v_status := case when v_taken < v_ev.capacity then 'registered' else 'waitlist' end;
  if v_status = 'registered' and v_ev.price_cents > 0 then
    perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
    select coalesce(sum(delta_cents), 0) into v_balance from credit_ledger where user_id = v_user;
    if v_balance < v_ev.price_cents then raise exception 'credits_insuffisants'; end if;
    insert into credit_ledger (user_id, delta_cents, kind, note) values (v_user, -v_ev.price_cents, 'event_debit', 'Inscription : ' || v_ev.title);
  end if;
  insert into event_registrations (event_id, user_id, status) values (p_event_id, v_user, v_status)
  on conflict (event_id, user_id) do update set status = excluded.status, created_at = now();
  return v_status;
end $$;

-- ---------- Désinscription : remboursement + promotion de la liste d'attente ----------
create or replace function public.cancel_event_registration(p_event_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_reg event_registrations%rowtype; v_ev events%rowtype; v_next event_registrations%rowtype; v_balance int;
begin
  select * into v_ev from events where id = p_event_id for update;
  select * into v_reg from event_registrations where event_id = p_event_id and user_id = auth.uid() and status <> 'cancelled';
  if not found then raise exception 'inscription_introuvable'; end if;
  update event_registrations set status = 'cancelled' where id = v_reg.id;
  if v_reg.status = 'registered' then
    if v_ev.price_cents > 0 then
      insert into credit_ledger (user_id, delta_cents, kind, note) values (v_reg.user_id, v_ev.price_cents, 'event_refund', 'Désinscription : ' || v_ev.title);
    end if;
    -- Promotion du premier de la liste d'attente qui peut payer
    for v_next in select * from event_registrations where event_id = p_event_id and status = 'waitlist' order by created_at loop
      if v_ev.price_cents > 0 then
        select coalesce(sum(delta_cents), 0) into v_balance from credit_ledger where user_id = v_next.user_id;
        continue when v_balance < v_ev.price_cents;
        insert into credit_ledger (user_id, delta_cents, kind, note) values (v_next.user_id, -v_ev.price_cents, 'event_debit', 'Inscription : ' || v_ev.title);
      end if;
      update event_registrations set status = 'registered' where id = v_next.id;
      exit;
    end loop;
  end if;
end $$;

-- ---------- Opérations administrateur ----------
create or replace function public.admin_adjust_credits(p_user_id uuid, p_delta_cents int, p_note text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'acces_refuse' using errcode = '42501'; end if;
  if p_delta_cents = 0 or coalesce(trim(p_note), '') = '' then raise exception 'parametres_invalides'; end if;
  insert into credit_ledger (user_id, delta_cents, kind, note, created_by)
  values (p_user_id, p_delta_cents, 'admin_adjustment', p_note, auth.uid());
  insert into audit_log (actor_id, action, table_name, row_id, new_data)
  values (auth.uid(), 'ADJUST_CREDITS', 'credit_ledger', p_user_id::text, jsonb_build_object('delta_cents', p_delta_cents, 'note', p_note));
end $$;

create or replace function public.admin_set_role(p_user_id uuid, p_role public.user_role) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_super_admin() then raise exception 'acces_refuse' using errcode = '42501'; end if;
  update profiles set role = p_role where id = p_user_id;
end $$;

-- ---------- Droits d'exécution ----------
revoke execute on all functions in schema public from public, anon;
grant execute on function public.busy_slots(timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.book_with_credits(uuid, timestamptz, int, jsonb) to authenticated;
grant execute on function public.hold_booking_for_card(uuid, timestamptz, int, jsonb) to authenticated;
grant execute on function public.cancel_booking(uuid) to authenticated;
grant execute on function public.register_for_event(uuid) to authenticated;
grant execute on function public.cancel_event_registration(uuid) to authenticated;
grant execute on function public.admin_adjust_credits(uuid, int, text) to authenticated;
grant execute on function public.admin_set_role(uuid, public.user_role) to authenticated;
grant execute on function public.is_staff(), public.is_admin(), public.is_super_admin() to authenticated;
-- Le webhook Stripe (clé service_role) crédite les achats d'abonnement et confirme les paiements par carte.
