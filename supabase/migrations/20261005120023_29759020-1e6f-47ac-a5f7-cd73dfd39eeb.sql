CREATE OR REPLACE FUNCTION public.validate_supply_pledge()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  needed integer;
  already_pledged bigint;
BEGIN
  SELECT quantity_needed INTO needed
  FROM public.supply_requests
  WHERE id = NEW.request_id
  FOR UPDATE;

  IF needed IS NULL THEN
    RAISE EXCEPTION 'Supply request not found';
  END IF;

  SELECT COALESCE(SUM(quantity), 0) INTO already_pledged
  FROM public.supply_pledges
  WHERE request_id = NEW.request_id;

  IF NEW.quantity > needed - already_pledged THEN
    RAISE EXCEPTION 'Pledge exceeds remaining quantity';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER validate_supply_pledge_before_insert
BEFORE INSERT ON public.supply_pledges
FOR EACH ROW EXECUTE FUNCTION public.validate_supply_pledge();