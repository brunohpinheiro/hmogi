CREATE TYPE public.app_role AS ENUM ('admin');
CREATE TABLE public.user_roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, role public.app_role NOT NULL, UNIQUE(user_id, role));
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_roles ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role); $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
CREATE TABLE public.quick_test_lots (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), teste text NOT NULL DEFAULT '' CHECK(length(teste) <= 100), lote text NOT NULL DEFAULT '' CHECK(length(lote) <= 100), validade text NOT NULL DEFAULT '' CHECK(validade = '' OR validade ~ '^\d{2}/\d{2}/\d{4}$'), position integer NOT NULL DEFAULT 0 CHECK(position >= 0), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.quick_test_lots TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quick_test_lots TO authenticated;
GRANT ALL ON public.quick_test_lots TO service_role;
ALTER TABLE public.quick_test_lots ENABLE ROW LEVEL SECURITY;
CREATE POLICY shared_read ON public.quick_test_lots FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY admin_insert ON public.quick_test_lots FOR INSERT TO authenticated WITH CHECK(public.has_role(auth.uid(), 'admin'));
CREATE POLICY admin_update ON public.quick_test_lots FOR UPDATE TO authenticated USING(public.has_role(auth.uid(), 'admin')) WITH CHECK(public.has_role(auth.uid(), 'admin'));
CREATE POLICY admin_delete ON public.quick_test_lots FOR DELETE TO authenticated USING(public.has_role(auth.uid(), 'admin'));
INSERT INTO public.quick_test_lots(teste, position) VALUES ('INFLUENZA',0),('COVID',1),('VSR',2),('STREP',3),('NS1',4);
CREATE FUNCTION public.save_quick_test_lots(_rows jsonb) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'; END IF;
IF jsonb_typeof(_rows) <> 'array' OR jsonb_array_length(_rows) > 100 THEN RAISE EXCEPTION 'Invalid rows'; END IF;
PERFORM pg_advisory_xact_lock(918273);
DELETE FROM public.quick_test_lots;
INSERT INTO public.quick_test_lots(teste,lote,validade,position) SELECT value->>'teste',value->>'lote',value->>'validade',(ordinality - 1)::integer FROM jsonb_array_elements(_rows) WITH ORDINALITY;
END; $$;
REVOKE EXECUTE ON FUNCTION public.save_quick_test_lots(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_quick_test_lots(jsonb) TO authenticated;
