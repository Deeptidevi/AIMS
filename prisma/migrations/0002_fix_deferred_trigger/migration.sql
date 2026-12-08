-- Ensure deferred constraint trigger always checks the final committed master_records row
CREATE OR REPLACE FUNCTION "fn_check_master_record_assignment_consistency"()
RETURNS TRIGGER AS $$
DECLARE
  v_record_id TEXT;
  v_active_assignment_id TEXT;
  v_current_caller_id TEXT;
  v_match_count INTEGER;
BEGIN
  IF TG_TABLE_NAME = 'master_records' THEN
    v_record_id := COALESCE(NEW.id, OLD.id);
  ELSIF TG_TABLE_NAME = 'caller_assignments' THEN
    v_record_id := COALESCE(NEW.record_id, OLD.record_id);
  END IF;

  SELECT "active_assignment_id", "current_caller_id"
    INTO v_active_assignment_id, v_current_caller_id
    FROM "master_records"
    WHERE "id" = v_record_id;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF v_active_assignment_id IS NULL THEN
    IF v_current_caller_id IS NOT NULL THEN
      RAISE EXCEPTION 'MasterRecord % cannot have current_caller_id without active_assignment_id', v_record_id;
    END IF;
    SELECT COUNT(*) INTO v_match_count
      FROM "caller_assignments"
      WHERE "record_id" = v_record_id AND "is_active" = true;
    IF v_match_count > 0 THEN
      RAISE EXCEPTION 'MasterRecord % has active CallerAssignment rows while active_assignment_id is NULL', v_record_id;
    END IF;
  ELSE
    SELECT COUNT(*) INTO v_match_count
      FROM "caller_assignments"
      WHERE "id" = v_active_assignment_id
        AND "record_id" = v_record_id
        AND "caller_id" = v_current_caller_id
        AND "is_active" = true;
    IF v_match_count <> 1 THEN
      RAISE EXCEPTION 'MasterRecord % assignment state (assignment=%, caller=%) is inconsistent with caller_assignments',
        v_record_id, v_active_assignment_id, v_current_caller_id;
    END IF;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;
