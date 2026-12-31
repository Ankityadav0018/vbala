-- Vbala Seed Data (Categories + Sample Products clearly marked is_sample = true)

insert into public.categories (name, slug, description, sort_order) values
  ('Diyas', 'diyas', 'Sun-dried traditional cow dung diyas for festivals and daily puja.', 1),
  ('Havan cups', 'havan-cups', 'Sambrani and herbal resin-filled cow dung havan cups.', 2),
  ('Dhoop & incense', 'dhoop-incense', 'Hand-rolled cow dung dhoop cones and sticks.', 3),
  ('Planters & pots', 'planters-pots', 'Breathable biodegradable cow dung nursery pots and planters.', 4),
  ('Manure & fertilizers', 'manure-fertilizers', 'Sun-cured and composted cow dung manure for gardens.', 5),
  ('Decor & handmade', 'decor-handmade', 'Handpainted cow dung wall hangings, torans, and craft pieces.', 6)
on conflict (slug) do nothing;

insert into public.products (
  category_id, name, slug, description, price_paise, discount_percent, stock, images, is_featured, is_best_seller, is_sample, weight_grams
)
select
  c.id,
  p.name,
  p.slug,
  p.description,
  p.price_paise,
  p.discount_percent,
  p.stock,
  p.images,
  p.is_featured,
  p.is_best_seller,
  true,
  p.weight_grams
from (
  values
    ('diyas', 'Panchagavya Festive Diya Set (12 Pcs)', 'panchagavya-festive-diya-set', 'Sample product: Sun-dried traditional diyas shaped by rural artisans in India.', 24900, 15, 50, array['/images/products/diyas.webp'], true, true, 350),
    ('havan-cups', 'Sambrani Havan Cups (Pack of 12)', 'sambrani-havan-cups-pack', 'Sample product: Cow dung havan cups filled with natural loban and resin.', 29900, 10, 40, array['/images/products/havan-cups.webp'], true, true, 300),
    ('dhoop-incense', 'Chandan & Cow Dung Dhoop Cones', 'sandalwood-cow-dung-dhoop-cones', 'Sample product: Slow-burning hand-rolled dhoop cones for daily rituals.', 19900, 0, 60, array['/images/products/dhoop-cones.webp'], true, false, 200),
    ('planters-pots', 'Handcrafted Cow Dung Planters (Set of 4)', 'biodegradable-nursery-planters', 'Sample product: Breathable pots ideal for saplings and balcony gardens.', 34900, 0, 35, array['/images/products/planters.webp'], true, false, 800),
    ('manure-fertilizers', 'Sun-Cured Garden Manure (5 kg)', 'aged-vermicompost-manure-5kg', 'Sample product: Composted cow dung manure for kitchen gardens and potted plants.', 39900, 20, 45, array['/images/products/manure.webp'], false, true, 5000),
    ('decor-handmade', 'Handpainted Cow Dung Toran Decor', 'handpainted-toran-wall-decor', 'Sample product: Earthy festival wall hanging crafted with natural pigments.', 49900, 0, 20, array['/images/products/toran-decor.webp'], true, false, 450)
) as p(cat_slug, name, slug, description, price_paise, discount_percent, stock, images, is_featured, is_best_seller, weight_grams)
join public.categories c on c.slug = p.cat_slug
on conflict (slug) do nothing;
