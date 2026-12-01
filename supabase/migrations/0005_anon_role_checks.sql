-- Les règles de lecture publique (ex. "published or is_admin()") évaluent ces fonctions aussi pour les visiteurs non connectés.
-- Elles ne renvoient que true/false pour l'appelant (false sans session) : aucune donnée n'est exposée.
grant execute on function public.is_staff(), public.is_admin(), public.is_super_admin() to anon;
