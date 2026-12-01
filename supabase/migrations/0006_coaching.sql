-- Coaching : un cours = une réservation de terrain + un coach.
-- Le terrain est bloqué (disparaît de la réservation normale) et le coach ne peut pas être réservé deux fois.
alter table public.bookings add column coach_id uuid references public.coaches (id);
alter table public.bookings add column coach_price_cents int not null default 0 check (coach_price_cents >= 0);

alter table public.bookings add constraint no_double_coach
  exclude using gist (coach_id with =, during with &&)
  where (coach_id is not null and status in ('pending', 'confirmed', 'completed', 'no_show'));

create index bookings_coach_idx on public.bookings (coach_id, lower(during));

-- Créneaux occupés des coachs (lecture publique, sans données personnelles)
create or replace function public.busy_coach_slots(p_from timestamptz, p_to timestamptz)
returns table (coach_id uuid, during tstzrange)
language sql stable security definer set search_path = public as $$
  select b.coach_id, b.during from bookings b
   where b.coach_id is not null and b.status in ('pending', 'confirmed', 'completed', 'no_show')
     and b.during && tstzrange(p_from, p_to)
     and (b.status <> 'pending' or b.hold_expires_at > now());
$$;
grant execute on function public.busy_coach_slots(timestamptz, timestamptz) to anon, authenticated;

-- Réservation d'un cours payée avec les crédits (atomique)
create or replace function public.book_coaching_with_credits(p_court_id uuid, p_coach_id uuid, p_start timestamptz, p_duration_min int, p_players jsonb default '[]')
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); v_slot record; v_coach coaches%rowtype; v_coach_price int; v_total int;
  v_balance int; v_booking uuid; v_player jsonb;
begin
  if v_user is null then raise exception 'non_authentifie' using errcode = '28000'; end if;
  perform release_expired_holds();
  select * into v_coach from coaches where id = p_coach_id and active;
  if not found then raise exception 'coach_introuvable'; end if;
  if v_coach.hourly_rate_cents is null then raise exception 'coach_sans_tarif'; end if;
  select * into v_slot from _validate_slot(p_court_id, p_start, p_duration_min);
  v_coach_price := round(v_coach.hourly_rate_cents * p_duration_min / 60.0);
  v_total := v_slot.price_cents + v_coach_price;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  select coalesce(sum(delta_cents), 0) into v_balance from credit_ledger where user_id = v_user;
  if v_balance < v_total then raise exception 'credits_insuffisants'; end if;
  begin
    insert into bookings (court_id, user_id, activity, during, status, price_cents, coach_id, coach_price_cents, payment_method)
    values (p_court_id, v_user, v_slot.activity, v_slot.during, 'confirmed', v_total, p_coach_id, v_coach_price, 'credits')
    returning id into v_booking;
  exception when exclusion_violation then
    raise exception 'creneau_indisponible';
  end;
  insert into credit_ledger (user_id, delta_cents, kind, booking_id, note)
  values (v_user, -v_total, 'booking_debit', v_booking, 'Cours avec ' || v_coach.display_name);
  for v_player in select * from jsonb_array_elements(coalesce(p_players, '[]'::jsonb)) loop
    insert into booking_players (booking_id, display_name) values (v_booking, left(coalesce(v_player ->> 'name', ''), 100));
  end loop;
  return v_booking;
end $$;
grant execute on function public.book_coaching_with_credits(uuid, uuid, timestamptz, int, jsonb) to authenticated;

-- Les quatre coachs du club (tarif horaire indicatif, modifiable en administration)
insert into public.coaches (display_name, bio, hourly_rate_cents, active)
select v.n, v.b, 4000, true from (values
  ('Chris', 'Coach de padel et de pickleball.'),
  ('Baptiste', 'Coach de padel et de pickleball.'),
  ('Dylan', 'Coach de padel et de pickleball.'),
  ('Floriant', 'Coach de padel et de pickleball.')
) as v(n, b)
where not exists (select 1 from public.coaches c where c.display_name = v.n);
