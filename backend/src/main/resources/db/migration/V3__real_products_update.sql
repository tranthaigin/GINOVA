-- Upgrade catalog to authentic real-world models, full technical specs, and verified local product images

-- Replace placeholder iPhone 17 naming with real-world Apple flagships matching real images
UPDATE products
SET name = 'iPhone 16 Pro Max 256GB',
    slug = 'iphone-16-pro-max-256gb',
    sku = 'GNV-IP16PM-256',
    price = 32990000,
    cost_price = 28900000,
    image_url = '/products/iphone16pro.png',
    description = 'iPhone 16 Pro Max chính hãng VN/A với khung viền Titan Cấp 5 siêu bền, chip Apple A18 Pro 3nm mạnh mẽ, nút Camera Control chuyên dụng và quay video 4K 120fps Dolby Vision.',
    specs_json = '{"Màn hình":"6.9 inch Super Retina XDR OLED, 120Hz ProMotion","Chipset":"Apple A18 Pro (3nm)","RAM":"8 GB","Bộ nhớ trong":"256 GB","Camera sau":"Chính 48MP + Góc siêu rộng 48MP + Tele 5x 12MP","Camera trước":"12 MP TrueDepth","Pin & Sạc":"4685 mAh, Sạc nhanh USB-C 25W MagSafe","Hệ điều hành":"iOS 18","Bảo hành":"12 tháng chính hãng Apple Việt Nam"}'
WHERE sku = 'GNV-IP17PM-256';

UPDATE products
SET name = 'iPhone 16 Pro 256GB',
    slug = 'iphone-16-pro-256gb',
    sku = 'GNV-IP16P-256',
    price = 28990000,
    cost_price = 25200000,
    image_url = '/products/iphone16pro.png',
    description = 'iPhone 16 Pro 256GB chính hãng VN/A trang bị màn hình 6.3 inch viền siêu mỏng, chip A18 Pro hỗ trợ Apple Intelligence và hệ thống camera chuẩn studio.',
    specs_json = '{"Màn hình":"6.3 inch Super Retina XDR OLED, 120Hz","Chipset":"Apple A18 Pro (3nm)","RAM":"8 GB","Bộ nhớ trong":"256 GB","Camera sau":"48MP Fusion + 48MP Ultra Wide + 12MP Tele 5x","Pin & Sạc":"3582 mAh, USB-C & MagSafe 25W","Hệ điều hành":"iOS 18","Bảo hành":"12 tháng chính hãng Apple VN"}'
WHERE sku = 'GNV-IP17P-256';

UPDATE products
SET name = 'iPhone 14 Pro Max 128GB',
    slug = 'iphone-14-pro-max-128gb',
    sku = 'GNV-IP14PM-128',
    price = 22490000,
    cost_price = 19200000,
    image_url = '/products/iphone14promax.png',
    description = 'iPhone 14 Pro Max với màn hình Dynamic Island 6.7 inch 120Hz, camera chính 48MP ProRAW và khung thép không gỉ cao cấp.',
    specs_json = '{"Màn hình":"6.7 inch Super Retina XDR OLED, 120Hz","Chipset":"Apple A16 Bionic","RAM":"6 GB","Bộ nhớ trong":"128 GB","Camera sau":"48MP + 12MP + 12MP","Pin & Sạc":"4323 mAh, Sạc nhanh 20W","Hệ điều hành":"iOS 18","Bảo hành":"12 tháng chính hãng"}'
WHERE sku = 'GNV-IP17-128';

-- Enrich Samsung, OPPO, Realme, Laptop & Accessory specs to match TGDD/CellphoneS detail level
UPDATE products
SET description = 'Samsung Galaxy S25 Ultra 5G chính hãng với khung Titan, bút S Pen tích hợp, chip Snapdragon 8 Elite for Galaxy và bộ công cụ Galaxy AI dịch trực tiếp.',
    specs_json = '{"Màn hình":"6.9 inch Dynamic AMOLED 2X, QHD+, 120Hz","Chipset":"Snapdragon 8 Elite for Galaxy (3nm)","RAM":"12 GB","Bộ nhớ trong":"256 GB","Camera sau":"200MP + 50MP Ultra Wide + 50MP Tele 5x + 10MP Tele 3x","Camera trước":"12 MP","Pin & Sạc":"5000 mAh, Sạc nhanh 45W","Hệ điều hành":"Android 15 (One UI 7)","Bảo hành":"12 tháng Samsung Việt Nam"}'
WHERE sku = 'GNV-S25U-256';

UPDATE products
SET description = 'ASUS ROG Zephyrus G16 2024 là laptop gaming mỏng nhẹ vỏ nhôm CNC cao cấp, màn hình ROG Nebula OLED 240Hz chuẩn màu 100% DCI-P3, GPU RTX 4070.',
    specs_json = '{"CPU":"Intel Core Ultra 9 185H (16 nhân, 22 luồng)","GPU":"NVIDIA GeForce RTX 4070 8GB GDDR6","RAM":"32 GB LPDDR5X 7467MHz","Ổ cứng":"1 TB PCIe 4.0 NVMe SSD","Màn hình":"16 inch 2.5K OLED 240Hz, 0.2ms, G-Sync","Trọng lượng":"1.85 kg","Pin":"90WHrs, Sạc 200W","Bảo hành":"24 tháng chính hãng ASUS VN"}'
WHERE sku = 'GNV-ROGG16-01';

UPDATE products
SET description = 'Lenovo Legion 5 Pro trang bị CPU AMD Ryzen 7 dòng HX hiệu năng cao kết hợp RTX 4060 TGP 140W và hệ thống tản nhiệt Legion Coldfront.',
    specs_json = '{"CPU":"AMD Ryzen 7 7745HX (8 nhân, 16 luồng)","GPU":"NVIDIA GeForce RTX 4060 8GB (140W)","RAM":"16 GB DDR5 5200MHz","Ổ cứng":"1 TB NVMe PCIe Gen 4","Màn hình":"16 inch WQXGA (2560x1600) IPS 240Hz, 500 nits","Trọng lượng":"2.5 kg","Pin":"80WHrs, Sạc 300W","Bảo hành":"24 tháng Lenovo Premium Care"}'
WHERE sku = 'GNV-LEG5P-01';

UPDATE products
SET description = 'Tai nghe Apple AirPods 3 chính hãng Apple Việt Nam với âm thanh không gian Spatial Audio theo dõi chuyển động đầu, chống nước IPX4 và hộp sạc MagSafe.',
    specs_json = '{"Loại tai nghe":"Earbuds True Wireless","Thời lượng pin":"6 giờ (30 giờ cùng hộp sạc)","Chống nước":"IPX4 (tai nghe & hộp sạc)","Kết nối":"Bluetooth 5.0, Chip Apple H1","Tính năng":"Spatial Audio, Adaptive EQ, Sạc MagSafe","Bảo hành":"12 tháng chính hãng Apple VN"}'
WHERE sku = 'GNV-AP3-01';

-- Add more real-world popular products from the existing product image assets
INSERT INTO products (name, slug, sku, brand, category_id, price, cost_price, stock, reorder_point, description, specs_json, image_url, is_hot) VALUES
('Samsung Galaxy A55 5G 128GB', 'samsung-galaxy-a55-5g-128gb', 'GNV-A55-128', 'Samsung', 1, 9490000, 7900000, 26, 6, 'Khung kim loại mặt lưng kính Gorilla Glass Victus+, kháng nước IP67, camera 50MP chống rung OIS.', '{"Màn hình":"6.6 inch Super AMOLED FHD+ 120Hz","Chipset":"Exynos 1480","RAM":"8 GB","Bộ nhớ trong":"128 GB","Camera sau":"50MP OIS + 12MP + 5MP","Pin & Sạc":"5000 mAh, Sạc nhanh 25W","Bảo hành":"12 tháng Samsung VN"}', '/products/samsunggalaxya55.png', TRUE),
('OPPO Find N3 5G 512GB', 'oppo-find-n3-5g-512gb', 'GNV-OPFN3-512', 'OPPO', 1, 36990000, 31500000, 6, 3, 'Smartphone gập ngang siêu mỏng, cụm 3 camera Hasselblad 48MP + 64MP Tele 3x, sạc nhanh SuperVOOC 67W.', '{"Màn hình":"7.82 inch & 6.31 inch LTPO AMOLED 120Hz","Chipset":"Snapdragon 8 Gen 2","RAM":"16 GB","Bộ nhớ trong":"512 GB","Pin & Sạc":"4805 mAh, 67W","Bảo hành":"12 tháng OPPO VN"}', '/products/oppofindn3.png', FALSE),
('Acer Nitro 5 Tiger Gaming', 'acer-nitro-5-tiger', 'GNV-AN5-01', 'Acer', 2, 21990000, 18600000, 14, 4, 'Laptop gaming quốc dân với tản nhiệt 2 quạt 4 khe thoát gió, bàn phím RGB 4 vùng và màn hình 144Hz.', '{"CPU":"Intel Core i5-12500H","GPU":"NVIDIA GeForce RTX 3050 4GB","RAM":"16 GB DDR4","Ổ cứng":"512 GB NVMe SSD","Màn hình":"15.6 inch FHD IPS 144Hz","Bảo hành":"12 tháng Acer 3S1"}', '/products/AcerNitro5.png', TRUE),
('HP Envy x360 14 OLED', 'hp-envy-x360-14', 'GNV-HPEN14-01', 'HP', 2, 27990000, 23900000, 10, 4, 'Laptop 2-trong-1 xoay gập 360 độ cảm ứng, vỏ nhôm nguyên khối, webcam 5MP sắc nét cho họp trực tuyến.', '{"CPU":"Intel Core Ultra 5 125U","GPU":"Intel Graphics","RAM":"16 GB LPDDR5","Ổ cứng":"512 GB SSD","Màn hình":"14 inch 2.8K OLED cảm ứng","Bảo hành":"12 tháng HP VN"}', '/products/HPEnvyx360.png', FALSE),
('Logitech G102 Lightsync RGB', 'logitech-g102-lightsync', 'GNV-G102-01', 'Logitech', 3, 420000, 290000, 60, 15, 'Chuột gaming quốc dân 8000 DPI, 6 nút lập trình qua Logitech G HUB và LED RGB 16.8 triệu màu.', '{"Cảm biến":"Quang học 200 - 8000 DPI","Kết nối":"USB có dây 2.1m","Trọng lượng":"85g","LED":"Lightsync RGB 16.8M màu","Bảo hành":"24 tháng chính hãng"}', '/products/LogitechG102Lightsync.png', FALSE);
