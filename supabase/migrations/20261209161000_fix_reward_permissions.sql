-- Zorg dat de prijsaanpassing zeker uitvoerbaar is voor ingelogde gebruikers.

grant execute on function public.update_request_reward(uuid, numeric) to authenticated;

notify pgrst, 'reload schema';
