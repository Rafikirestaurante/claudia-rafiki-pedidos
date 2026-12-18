-- Ejecutar antes de publicar. Solo valida INSERT; no altera pedidos históricos.
begin;
create or replace function public.validar_dia_nuevo_pedido()
returns trigger language plpgsql set search_path = public as $$
begin
  if (new.created_at at time zone 'America/Bogota')::date
     is distinct from (clock_timestamp() at time zone 'America/Bogota')::date then
    raise exception using errcode = 'RF001', message = 'Pedido fuera del día operativo';
  end if;
  return new;
end;
$$;
drop trigger if exists aa_validar_dia_nuevo_pedido on public.pedidos;
create trigger aa_validar_dia_nuevo_pedido before insert on public.pedidos
for each row execute function public.validar_dia_nuevo_pedido();
commit;
