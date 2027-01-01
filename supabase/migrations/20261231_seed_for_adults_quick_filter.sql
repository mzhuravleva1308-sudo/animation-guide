-- Editorial starter set from Best Animated Movies for Adults.
-- Append the audience tag without touching family ages or any other tags.
UPDATE public.films
SET quick_filters = array_append(COALESCE(quick_filters, ARRAY[]::text[]), 'for-adults')
WHERE media_type = 'animation'
  AND title IN (
    'My Love Affair with Marriage',
    'Blind Willow, Sleeping Woman',
    'The Summit of the Gods',
    'Night Is Short, Walk On Girl',
    'Mars Express',
    'The Girl Without Hands',
    'Unicorn Wars',
    'Buñuel in the Labyrinth of the Turtles',
    'Another Day of Life',
    'Funan'
  )
  AND NOT COALESCE(quick_filters @> ARRAY['for-adults']::text[], false);
