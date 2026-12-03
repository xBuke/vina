-- Rad bez interneta: unos napravljen na uređaju nosi vlastiti id. Ako se odgovor poslužitelja izgubi pa uređaj pošalje
-- isti unos ponovo, ne upisuje se dvaput nego se vraća postojeći.
-- 1) postojeća funkcija dobiva jednu izmjenu: id operacije uzima iz postavke podrum.op_id ako je zadana
do $$
declare d text;
begin
  select pg_get_functiondef(oid) into d from pg_proc where proname = 'podrum_operacija' and pronargs = 12;
  if d is null then raise exception 'Ne nalazim podrum_operacija s 12 argumenata.'; end if;
  if position('podrum.op_id' in d) > 0 then return; end if;
  d := replace(d, 'insert into podrum_operacije(vinarija_id, datum, vrsta, opis, vino_id, user_id, ime)',
                  'insert into podrum_operacije(id, vinarija_id, datum, vrsta, opis, vino_id, user_id, ime)');
  d := replace(d, 'values (p_vinarija, coalesce(p_datum, current_date), p_vrsta, trim(p_opis), p_vino, auth.uid(), podrum_moje_ime(p_vinarija))',
                  'values (coalesce(nullif(current_setting(''podrum.op_id'', true), '''')::uuid, gen_random_uuid()), p_vinarija, coalesce(p_datum, current_date), p_vrsta, trim(p_opis), p_vino, auth.uid(), podrum_moje_ime(p_vinarija))');
  if position('insert into podrum_operacije(id, vinarija_id' in d) = 0 or position('podrum.op_id' in d) = 0 then
    raise exception 'Nisam našao mjesto za izmjenu u podrum_operacija; funkcija nije mijenjana.';
  end if;
  execute d;
end $$;

-- 2) isti poziv s trinaestim argumentom p_id. Stari klijenti (12 argumenata) rade kao i dosad.
create or replace function public.podrum_operacija(p_vinarija uuid, p_vrsta text, p_opis text, p_datum date, p_vino uuid, p_stavke jsonb, p_dodaci jsonb, p_analiza jsonb, p_boce jsonb, p_prodaja jsonb, p_arhiva jsonb, p_materijal jsonb, p_id uuid)
 returns uuid language plpgsql security invoker set search_path to 'public'
as $function$
declare op uuid;
begin
  if p_id is null then
    return podrum_operacija(p_vinarija, p_vrsta, p_opis, p_datum, p_vino, p_stavke, p_dodaci, p_analiza, p_boce, p_prodaja, p_arhiva, p_materijal);
  end if;
  if not podrum_je_clan(p_vinarija) then raise exception 'Nemaš pristup ovoj vinariji.'; end if;
  if exists (select 1 from podrum_operacije where id = p_id and vinarija_id = p_vinarija) then return p_id; end if;
  perform set_config('podrum.op_id', p_id::text, true);
  op := podrum_operacija(p_vinarija, p_vrsta, p_opis, p_datum, p_vino, p_stavke, p_dodaci, p_analiza, p_boce, p_prodaja, p_arhiva, p_materijal);
  perform set_config('podrum.op_id', '', true);
  return op;
end $function$;
revoke all on function public.podrum_operacija(uuid, text, text, date, uuid, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb, uuid) from public, anon;
grant execute on function public.podrum_operacija(uuid, text, text, date, uuid, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb, uuid) to authenticated;
