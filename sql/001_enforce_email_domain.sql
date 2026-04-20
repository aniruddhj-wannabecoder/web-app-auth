-- Reject any new auth.users row whose email isn't on the allowed domain.
-- Catches every signup path: email/password, OAuth, magic link, invite,
-- admin-created users — even if app code has bugs or is bypassed.
--
-- Replace `__ALLOWED_DOMAIN__` with your domain (e.g. cars24.com) BEFORE
-- pasting into Supabase SQL Editor. Run as a single statement.

create or replace function public.enforce_email_domain()
returns trigger
language plpgsql
as $$
begin
  if new.email is null
     or lower(new.email) not like '%@__ALLOWED_DOMAIN__' then
    raise exception 'Email % is not allowed. Only @__ALLOWED_DOMAIN__ addresses can sign up.',
      coalesce(new.email, '(null)')
      using errcode = '22023';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_email_domain_on_users on auth.users;
create trigger enforce_email_domain_on_users
  before insert on auth.users
  for each row execute function public.enforce_email_domain();

-- To rollback later:
--   drop trigger enforce_email_domain_on_users on auth.users;
--   drop function public.enforce_email_domain();
