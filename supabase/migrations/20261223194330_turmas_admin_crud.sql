begin;
-- Invoker rights: writes remain restricted to the guarded server actions
-- (service_role) and database administrators. No client write grants are added.
create function public.protect_turma_horario() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if TG_OP = 'UPDATE' then
    if new.valor is distinct from old.valor then
      raise exception 'O identificador da turma não pode ser alterado.';
    end if;
    return new;
  end if;
  if exists (select 1 from public.plano p where to_jsonb(p.turmas) ? old.valor)
     or exists (select 1 from public.newsletters n where n.target_turma = old.valor) then
    raise exception 'Horário vinculado a planos ou informativos.';
  end if;
  return old;
end;
$$;
revoke all on function public.protect_turma_horario() from public, anon, authenticated;
create trigger protect_turma_horario before delete or update on public.turmas_horarios
for each row execute function public.protect_turma_horario();
commit;
