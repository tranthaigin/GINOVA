-- Fix accessory/audio product brands that were previously inferred from generic Vietnamese prefixes (Bàn, Bộ, Chuột, Loa, Pin, Tai)

UPDATE products SET brand = 'AVA+' WHERE LOWER(name) LIKE '%ava+%';
UPDATE products SET brand = 'Xmobile' WHERE LOWER(name) LIKE '%xmobile%';
UPDATE products SET brand = 'Ugreen' WHERE LOWER(name) LIKE '%ugreen%';
UPDATE products SET brand = 'Anker' WHERE LOWER(name) LIKE '%anker%';
UPDATE products SET brand = 'Baseus' WHERE LOWER(name) LIKE '%baseus%';
UPDATE products SET brand = 'Logitech' WHERE LOWER(name) LIKE '%logitech%';
UPDATE products SET brand = 'Sony' WHERE LOWER(name) LIKE '%sony%';
UPDATE products SET brand = 'JBL' WHERE LOWER(name) LIKE '%jbl%';
UPDATE products SET brand = 'Marshall' WHERE LOWER(name) LIKE '%marshall%';
UPDATE products SET brand = 'Rapoo' WHERE LOWER(name) LIKE '%rapoo%';
UPDATE products SET brand = 'DareU' WHERE LOWER(name) LIKE '%dareu%';
UPDATE products SET brand = 'AKKO' WHERE LOWER(name) LIKE '%akko%';
UPDATE products SET brand = 'HyperWork' WHERE LOWER(name) LIKE '%hyperwork%';
UPDATE products SET brand = 'Belkin' WHERE LOWER(name) LIKE '%belkin%';
UPDATE products SET brand = 'Mophie' WHERE LOWER(name) LIKE '%mophie%';
UPDATE products SET brand = 'Genius' WHERE LOWER(name) LIKE '%genius%';
UPDATE products SET brand = 'Corsair' WHERE LOWER(name) LIKE '%corsair%';
UPDATE products SET brand = 'Razer' WHERE LOWER(name) LIKE '%razer%';
UPDATE products SET brand = 'SteelSeries' WHERE LOWER(name) LIKE '%steelseries%';
UPDATE products SET brand = 'Aukey' WHERE LOWER(name) LIKE '%aukey%';
UPDATE products SET brand = 'Energizer' WHERE LOWER(name) LIKE '%energizer%';
UPDATE products SET brand = 'Hydrus' WHERE LOWER(name) LIKE '%hydrus%';
UPDATE products SET brand = 'SoundPEATS' WHERE LOWER(name) LIKE '%soundpeats%';
UPDATE products SET brand = 'Havit' WHERE LOWER(name) LIKE '%havit%';
UPDATE products SET brand = 'Baseus' WHERE LOWER(name) LIKE '%baseus%';
UPDATE products SET brand = 'Khác' WHERE brand IN ('Bàn', 'Bộ', 'Chuột', 'Loa', 'Pin', 'Tai', 'Sạc', 'Cáp', 'Tai nghe');
