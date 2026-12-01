-- Stripe : confirmation de paiement atomique et idempotente, remboursements.
-- Ces fonctions ne sont exécutables que par la clé service_role (webhook et actions serveur d'administration).
alter table public.payments add column if not exists receipt_url text;
alter table public.payments add column if not exists refunded_cents int not null default 0 check (refunded_cents >= 0);

create or replace function public.confirm_payment(p_session_id text, p_intent text, p_receipt text)
returns text language plpgsql security definer set search_path = public as $$
declare v_p payments%rowtype; v_plan plans%rowtype; v_b bookings%rowtype;
begin
  select * into v_p from payments where stripe_session_id = p_session_id for update;
  if not found then raise exception 'paiement_introuvable'; end if;
  if v_p.status <> 'pending' then return 'deja_traite'; end if;
  update payments set status = 'succeeded', stripe_payment_intent = p_intent, receipt_url = p_receipt where id = v_p.id;

  if v_p.purpose = 'plan' then
    select * into v_plan from plans where id = v_p.plan_id;
    insert into credit_ledger (user_id, delta_cents, kind, payment_id, note)
    values (v_p.user_id, v_plan.credit_cents, 'plan_purchase', v_p.id, 'Abonnement ' || v_plan.name);
    return 'plan_credite';
  elsif v_p.purpose = 'booking' then
    select * into v_b from bookings where id = v_p.booking_id for update;
    begin
      update bookings set status = 'confirmed', hold_expires_at = null, payment_method = 'card', cancelled_at = null
       where id = v_p.booking_id and status in ('pending', 'cancelled');
    exception when exclusion_violation then
      -- le créneau a été pris pendant le paiement : le montant est rendu en crédits
      insert into credit_ledger (user_id, delta_cents, kind, payment_id, booking_id, note)
      values (v_p.user_id, v_p.amount_cents, 'booking_refund', v_p.id, v_p.booking_id, 'Créneau indisponible après paiement : remboursé en crédits');
      return 'creneau_perdu_credite';
    end;
    return 'reservation_confirmee';
  end if;
  return 'ok';
end $$;

create or replace function public.expire_payment(p_session_id text) returns void
language plpgsql security definer set search_path = public as $$
declare v_p payments%rowtype;
begin
  select * into v_p from payments where stripe_session_id = p_session_id for update;
  if not found or v_p.status <> 'pending' then return; end if;
  update payments set status = 'failed' where id = v_p.id;
  if v_p.purpose = 'booking' then
    update bookings set status = 'cancelled', cancelled_at = now() where id = v_p.booking_id and status = 'pending';
  end if;
end $$;

create or replace function public.record_refund(p_payment_id uuid, p_amount int, p_reason text, p_stripe_refund text, p_admin uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_p payments%rowtype; v_plan plans%rowtype; v_deduct int; v_total int;
begin
  select * into v_p from payments where id = p_payment_id for update;
  if not found then raise exception 'paiement_introuvable'; end if;
  v_total := v_p.refunded_cents + p_amount;
  if v_total > v_p.amount_cents then raise exception 'montant_trop_eleve'; end if;
  insert into refunds (payment_id, amount_cents, reason, stripe_refund_id, created_by) values (p_payment_id, p_amount, p_reason, p_stripe_refund, p_admin);
  update payments set refunded_cents = v_total, status = case when v_total = amount_cents then 'refunded'::payment_status else 'partially_refunded'::payment_status end where id = p_payment_id;
  if v_p.purpose = 'plan' then
    select * into v_plan from plans where id = v_p.plan_id;
    v_deduct := round(v_plan.credit_cents::numeric * p_amount / v_p.amount_cents);
    if v_deduct > 0 then
      insert into credit_ledger (user_id, delta_cents, kind, payment_id, note, created_by)
      values (v_p.user_id, -v_deduct, 'admin_adjustment', p_payment_id, 'Remboursement abonnement ' || v_plan.name, p_admin);
    end if;
  elsif v_p.purpose = 'booking' and v_total = v_p.amount_cents then
    update bookings set status = 'cancelled', cancelled_at = now() where id = v_p.booking_id and status in ('pending', 'confirmed');
  end if;
end $$;

revoke execute on function public.confirm_payment(text, text, text) from public, anon, authenticated;
revoke execute on function public.expire_payment(text) from public, anon, authenticated;
revoke execute on function public.record_refund(uuid, int, text, text, uuid) from public, anon, authenticated;
grant execute on function public.confirm_payment(text, text, text) to service_role;
grant execute on function public.expire_payment(text) to service_role;
grant execute on function public.record_refund(uuid, int, text, text, uuid) to service_role;
