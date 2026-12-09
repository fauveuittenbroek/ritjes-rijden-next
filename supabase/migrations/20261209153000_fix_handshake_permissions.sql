-- Zorg dat de nieuwe handshakefuncties zeker uitvoerbaar zijn voor ingelogde gebruikers
-- en dat PostgREST de nieuwe functie direct ziet.

grant execute on function public.create_handshake(uuid, text) to authenticated;
grant execute on function public.confirm_handshake_code(uuid, text, text) to authenticated;
grant execute on function public.confirm_handshake(text) to authenticated;
grant execute on function public.handshake_status(uuid) to authenticated;

notify pgrst, 'reload schema';
