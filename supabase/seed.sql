-- Optional starter categories. Safe to run more than once.
insert into public.categories (name, slug, description, sort_order) values
  ('Mammals', 'mammals', 'Full mounts and shoulder mounts of mammals, prepared to museum standards.', 1),
  ('Birds', 'birds', 'Mounted birds presented in natural poses and settings.', 2),
  ('Antlers & Skulls', 'antlers-and-skulls', 'Cleaned skulls, European mounts and antler pieces.', 3),
  ('Curiosities', 'curiosities', 'Domes, cabinets and decorative natural-history pieces.', 4)
on conflict (slug) do nothing;
