CREATE TABLE public.admin_access_invites (email text PRIMARY KEY, claimed_user uuid UNIQUE);
GRANT ALL ON public.admin_access_invites TO service_role;
ALTER TABLE public.admin_access_invites ENABLE ROW LEVEL SECURITY;
INSERT INTO public.admin_access_invites(email) VALUES ('bruno.hoogeboom@hotmail.com');
CREATE FUNCTION public.claim_admin_invite() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
IF NEW.email_confirmed_at IS NOT NULL THEN
 UPDATE public.admin_access_invites SET claimed_user = NEW.id WHERE email = lower(NEW.email) AND claimed_user IS NULL;
 IF FOUND THEN INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'admin') ON CONFLICT DO NOTHING; END IF;
END IF;
RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.claim_admin_invite() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER claim_admin_after_confirmation AFTER INSERT OR UPDATE OF email_confirmed_at, email ON auth.users FOR EACH ROW EXECUTE FUNCTION public.claim_admin_invite();
DO $$ DECLARE existing_id uuid; BEGIN
SELECT id INTO existing_id FROM auth.users WHERE lower(email) = 'bruno.hoogeboom@hotmail.com' AND email_confirmed_at IS NOT NULL;
IF existing_id IS NOT NULL THEN UPDATE public.admin_access_invites SET claimed_user = existing_id WHERE email = 'bruno.hoogeboom@hotmail.com'; INSERT INTO public.user_roles(user_id,role) VALUES(existing_id,'admin') ON CONFLICT DO NOTHING; END IF;
END; $$;