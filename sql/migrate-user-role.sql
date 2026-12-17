ALTER TABLE `users`
  ADD COLUMN `role` ENUM('user','admin') NOT NULL DEFAULT 'user'
  AFTER `auth_type`;

-- Promote yourself manually, e.g.:
-- UPDATE users SET role = 'admin' WHERE email = 'you@example.com';
