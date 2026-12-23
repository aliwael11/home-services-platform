-- Hand-written (US-23): a deleted customer has no phone, so the number can register again.
-- Every other customer still needs one.
ALTER TABLE "users"
  DROP CONSTRAINT "users_customer_has_phone",
  ADD CONSTRAINT "users_customer_has_phone"
    CHECK ("role" <> 'CUSTOMER' OR "phone" IS NOT NULL OR "deleted_at" IS NOT NULL);
