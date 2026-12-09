CREATE OR REPLACE FUNCTION public.save_quick_test_lots(_rows jsonb) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'; END IF;
IF jsonb_typeof(_rows) <> 'array' OR jsonb_array_length(_rows) > 100 THEN RAISE EXCEPTION 'Invalid rows'; END IF;
IF EXISTS (SELECT 1 FROM jsonb_array_elements(_rows) r WHERE r->>'id' IS NULL OR r->>'teste' IS NULL OR r->>'lote' IS NULL OR r->>'validade' IS NULL) THEN RAISE EXCEPTION 'Missing fields'; END IF;
PERFORM pg_advisory_xact_lock(918273);
DELETE FROM public.quick_test_lots existing WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(_rows) r WHERE (r->>'id')::uuid = existing.id);
INSERT INTO public.quick_test_lots(id,teste,lote,validade,position) SELECT (value->>'id')::uuid,value->>'teste',value->>'lote',value->>'validade',(ordinality-1)::integer FROM jsonb_array_elements(_rows) WITH ORDINALITY
ON CONFLICT (id) DO UPDATE SET teste = EXCLUDED.teste, lote = EXCLUDED.lote, validade = EXCLUDED.validade, position = EXCLUDED.position, updated_at = now()
WHERE (quick_test_lots.teste,quick_test_lots.lote,quick_test_lots.validade,quick_test_lots.position) IS DISTINCT FROM (EXCLUDED.teste,EXCLUDED.lote,EXCLUDED.validade,EXCLUDED.position);
END; $$;
CREATE FUNCTION public.validate_lot_expiry() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
IF NEW.validade <> '' AND (to_char(to_date(NEW.validade,'DD/MM/YYYY'),'DD/MM/YYYY') <> NEW.validade OR substring(NEW.validade FROM 7)::integer < 1900) THEN RAISE EXCEPTION 'Invalid expiry'; END IF;
RETURN NEW;
END; $$;
CREATE TRIGGER validate_lot_expiry BEFORE INSERT OR UPDATE ON public.quick_test_lots FOR EACH ROW EXECUTE FUNCTION public.validate_lot_expiry();