-- Reclassify films that were labeled hand-drawn but use CGI, digital 2D, puppet,
-- cut-out, or mixed pipelines without frame-by-frame hand-drawn character animation.

UPDATE films SET technique = '3D computer animation'
WHERE id = '32acb857-f336-456e-8699-ae82860b2ab2'::uuid; -- Rotzbub

UPDATE films SET technique = '3D computer animation, 2D computer animation'
WHERE id = 'ee0c4431-7264-4e3b-b0a2-968e96163731'::uuid; -- I Lost My Body

UPDATE films SET technique = 'puppet animation, mixed techniques'
WHERE id = '3fc61270-47ce-4460-b707-05985d147a34'::uuid; -- Cryptozoo

UPDATE films SET technique = 'cut-out animation, 2D computer animation'
WHERE id = 'c6bc32d4-2c27-4f73-97b2-d2a96e3fa6cc'::uuid; -- Mary Anning

UPDATE films SET technique = 'stop-motion animation, cut-out animation, mixed techniques'
WHERE id = '4c2f4d0e-74c1-4148-8acf-354966543774'::uuid; -- Consuming Spirits

UPDATE films SET technique = '2D animation, mixed techniques'
WHERE id = '9a21a6b3-7a4f-4c7d-992f-37556040d91c'::uuid; -- Josep

UPDATE films SET technique = '2D computer animation'
WHERE id = 'bf44efd0-0ce2-4ce5-a603-051e4fd2ab6a'::uuid; -- My Sunny Maad

UPDATE films SET technique = '3D computer animation'
WHERE id = '3e2c0c26-cdf2-45cd-ae34-71d38458f717'::uuid; -- Seoul Station

UPDATE films SET technique = '2D computer animation'
WHERE id = '2c2aff1b-36bf-40d8-a5eb-bb925c5bdc88'::uuid; -- Nerdland

UPDATE films SET technique = '2D computer animation'
WHERE id = '0bea64d6-cc30-4764-8864-d90312886a7d'::uuid; -- Aya of Yop City