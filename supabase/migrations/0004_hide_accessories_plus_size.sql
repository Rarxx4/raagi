-- Raagi no longer shows Accessories or Plus size in the menu or shop.
-- Hidden (not deleted), so they can be switched back on in Admin → Categories.
update public.categories
set is_active = false
where slug = 'accessories' or kind = 'plus';
