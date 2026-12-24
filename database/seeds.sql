-- ========================================================
-- SEEDS UNIFICADOS POSTGRESQL — ESSENCE PERFUMARIA
-- Contém todas as 17 tabelas + catálogo completo (40 perfumes)
-- Script idempotente (ON CONFLICT DO NOTHING + sync de sequences)
-- ========================================================

-- 1. Categorias (10)
INSERT INTO categorias (id, nome) VALUES
(1, 'Alta Perfumaria'), (2, 'Nicho'), (3, 'Designer'), (4, 'Indie'), (5, 'Celebrity'),
(6, 'Natural/Orgânico'), (7, 'Exótico'), (8, 'Vintage'), (9, 'Esportivo'), (10, 'Casual')
ON CONFLICT DO NOTHING;

-- 2. Marcas (10)
INSERT INTO marcas (id, nome) VALUES
(1, 'Chanel'), (2, 'Dior'), (3, 'Tom Ford'), (4, 'Creed'), (5, 'Amouage'),
(6, 'Parfums de Marly'), (7, 'Xerjoff'), (8, 'Bvlgari'), (9, 'Hermès'), (10, 'Guerlain')
ON CONFLICT DO NOTHING;

-- 3. Famílias Olfativas (10)
INSERT INTO familias_olfativas (id, nome) VALUES
(1, 'Amadeirado Escuro'), (2, 'Floral Branco'), (3, 'Cítrico Aromático'), (4, 'Chipre'),
(5, 'Oriental Especiado'), (6, 'Gourmand'), (7, 'Fougère'), (8, 'Aquático'),
(9, 'Couro'), (10, 'Herbal/Verde')
ON CONFLICT DO NOTHING;

-- 4. Usuários (Senha padrão de teste: 'senha1234' em hash bcrypt)
INSERT INTO usuarios (id, nome, email, cpf, senha_hash, data_nascimento, tipo_perfil) VALUES
(1, 'Admin Supremo', 'admin@essence.com', '11111111111', '$2a$10$7VWhRhQNY2CTuHM91tx3d.hyxNoSzn7uiRpZC8SqBjaQuo6/4LbUy', '1980-01-01', 'ADMIN'),
(2, 'Cliente Teste', 'cliente1@mail.com', '22222222222', '$2a$10$7VWhRhQNY2CTuHM91tx3d.hyxNoSzn7uiRpZC8SqBjaQuo6/4LbUy', '1990-05-15', 'CLIENTE'),
(3, 'João Silva', 'joao@mail.com', '33333333333', '$2a$10$7VWhRhQNY2CTuHM91tx3d.hyxNoSzn7uiRpZC8SqBjaQuo6/4LbUy', '1985-06-20', 'CLIENTE'),
(4, 'Maria Costa', 'maria@mail.com', '44444444444', '$2a$10$7VWhRhQNY2CTuHM91tx3d.hyxNoSzn7uiRpZC8SqBjaQuo6/4LbUy', '1992-07-21', 'CLIENTE'),
(5, 'Carlos Alberto', 'carlos@mail.com', '55555555555', '$2a$10$7VWhRhQNY2CTuHM91tx3d.hyxNoSzn7uiRpZC8SqBjaQuo6/4LbUy', '1988-12-01', 'CLIENTE'),
(6, 'Ana Beatriz', 'ana@mail.com', '66666666666', '$2a$10$7VWhRhQNY2CTuHM91tx3d.hyxNoSzn7uiRpZC8SqBjaQuo6/4LbUy', '1995-11-10', 'CLIENTE'),
(7, 'Felipe Santos', 'felipe@mail.com', '77777777777', '$2a$10$7VWhRhQNY2CTuHM91tx3d.hyxNoSzn7uiRpZC8SqBjaQuo6/4LbUy', '1982-03-30', 'CLIENTE'),
(8, 'Julia Mendes', 'julia@mail.com', '88888888888', '$2a$10$7VWhRhQNY2CTuHM91tx3d.hyxNoSzn7uiRpZC8SqBjaQuo6/4LbUy', '1998-04-12', 'CLIENTE'),
(9, 'Roberto Alves', 'roberto@mail.com', '99999999999', '$2a$10$7VWhRhQNY2CTuHM91tx3d.hyxNoSzn7uiRpZC8SqBjaQuo6/4LbUy', '1979-08-08', 'CLIENTE'),
(10, 'Sabrina Sato', 'sabrina@mail.com', '10101010101', '$2a$10$7VWhRhQNY2CTuHM91tx3d.hyxNoSzn7uiRpZC8SqBjaQuo6/4LbUy', '1991-09-09', 'CLIENTE'),
(11, 'Admin Secundário', 'admin2@essence.com', '12121212121', '$2a$10$7VWhRhQNY2CTuHM91tx3d.hyxNoSzn7uiRpZC8SqBjaQuo6/4LbUy', '1985-05-15', 'ADMIN'),
(12, 'Matheus Rens', 'matheusrens@gmail.com', '13131313131', '$2a$10$7VWhRhQNY2CTuHM91tx3d.hyxNoSzn7uiRpZC8SqBjaQuo6/4LbUy', '1998-08-20', 'CLIENTE')
ON CONFLICT DO NOTHING;

-- 5. Produtos (Catálogo Completo — 40 Perfumes)
INSERT INTO produtos (id, nome, marca_id, categoria_id, familia_olfativa_id, ativo, descricao, ingredientes, ocasiao_ideal) VALUES
(1, 'Bleu de Chanel', 1, 3, 1, TRUE, 'Fragrância marcante e limpa', 'Álcool, Água, Parfum', 'Trabalho / Eventos'),
(2, 'Sauvage Dior', 2, 3, 7, TRUE, 'O poder selvagem Fougère', 'Ambroxan, Pimenta', 'Noite / Balada'),
(3, 'Oud Wood', 3, 2, 1, TRUE, 'Sedutor e exclusivo Tom Ford', 'Oud, Sândalo', 'Encontros'),
(4, 'Aventus', 4, 2, 4, TRUE, 'O rei da perfumaria de nicho', 'Abacaxi, Bétula', 'Reuniões de Negócios'),
(5, 'Reflection Man', 5, 2, 2, TRUE, 'Elegância floral masculina', 'Jasmim, Néroli', 'Casamentos'),
(6, 'Layton', 6, 2, 5, TRUE, 'Maçã cremosa e baunilha', 'Maçã, Lavanda', 'Encontros'),
(7, 'Naxos', 7, 2, 6, TRUE, 'Tabaco e mel siciliano', 'Mel, Tabaco, Limão', 'Dias Frios'),
(8, 'Aqva Pour Homme', 8, 3, 8, TRUE, 'As profundezas do oceano', 'Algas, Mandarina', 'Dias Quentes / Praia'),
(9, 'Terre d''Hermès', 9, 3, 1, TRUE, 'Terra, água e céu unidos', 'Laranja, Vetiver', 'Uso Assinatura'),
(10, 'L''Homme Idéal', 10, 3, 6, TRUE, 'Amêndoas licorosas', 'Amêndoa, Couro', 'Dias Frios'),
(11, 'Allure Homme Sport', 1, 3, 3, TRUE, 'Frescor extremo e elegância', 'Laranja, Notas Oceânicas', 'Esportes / Casual'),
(12, 'Baccarat Rouge 540', 6, 2, 5, TRUE, 'Brilho âmbar floral inconfundível', 'Jasmim, Açafrão, Cedro', 'Eventos Especiais'),
(13, 'Black Orchid', 3, 2, 5, TRUE, 'Luxuoso, escuro e envolvente', 'Trufa, Orquídea Negra', 'Noite / Inverno'),
(14, 'Blue Seduction', 8, 3, 8, TRUE, 'Ousado e refrescante', 'Menta, Melão', 'Dias Quentes'),
(15, 'Chanel N°5', 1, 1, 2, TRUE, 'O clássico absoluto da perfumaria', 'Aldeídos, Rosa, Ylang-Ylang', 'Uso Assinatura'),
(16, 'CK One', 9, 3, 3, TRUE, 'A pureza unissex cítrica', 'Limão, Bergamota', 'Casual / Academia'),
(17, 'Verveine', 10, 6, 3, TRUE, 'A energia da verbena fresca', 'Verbena, Limão', 'Dias Quentes'),
-- Catálogo estendido (IDs 18–40)
(18, 'J''adore', 2, 1, 2, TRUE, 'A elegância floral feminina da Dior', 'Rosa, Jasmim, Ylang-Ylang', 'Uso Assinatura'),
(19, 'Miss Dior Blooming', 2, 1, 2, TRUE, 'Leveza floral para o dia a dia', 'Peônia, Rosa, Musk', 'Uso Diário'),
(20, 'L''Eau d''Issey', 9, 4, 3, TRUE, 'Frescor cítrico aquático inconfundível', 'Limão, Pepino, Lótus', 'Dias Quentes'),
(21, 'Fahrenheit', 2, 4, 7, TRUE, 'Gasóleo e violeta num clássico cult', 'Violeta, Lírio, Cedro', 'Noite'),
(22, 'Kouros', 8, 4, 7, TRUE, 'O fougère masculino mais icônico', 'Basil, Aldeídos, Civet', 'Uso Assinatura'),
(23, 'Heat Elixir', 10, 5, 5, TRUE, 'Oriental irresistível e intenso', 'Orquídea, Âmbar, Néctar de Pêssego', 'Noite / Inverno'),
(24, 'Fantasy', 8, 5, 6, TRUE, 'Frutado gourmand com assinatura pop', 'Kiwi, Jasmim, Almizcle', 'Uso Casual'),
(25, 'Lovely', 4, 5, 2, TRUE, 'Feminilidade serena e elegante', 'Lavanda, Maçã, Musk', 'Dias Frios'),
(26, 'Amazônia', 9, 6, 10, TRUE, 'A floresta amazônica em essência', 'Folha Verde, Cedro, Musgos', 'Uso Diário'),
(27, 'Green Tea', 8, 6, 10, TRUE, 'Chá verde fresco e sofisticado', 'Chá Verde, Bergamota, Bambu', 'Casual / Academia'),
(28, 'Oud Ispahan', 2, 7, 1, TRUE, 'Oud pérsico com rosas de damasco', 'Rosa, Oud, Patchouli', 'Noite / Inverno'),
(29, 'Rose Oud', 5, 7, 4, TRUE, 'Chipre floral de extrema sofisticação', 'Rosa, Oud, Resina', 'Eventos Especiais'),
(30, 'Tobacco Oud', 3, 7, 5, TRUE, 'Tabaco e oud em fusão oriental densa', 'Oud, Tabaco, Baunilha', 'Noite / Inverno'),
(31, 'Mitsouko', 10, 8, 4, TRUE, 'O grande chipre de Guerlain desde 1919', 'Pêssego, Bergamota, Musgo de Carvalho', 'Uso Assinatura'),
(32, 'Habit Rouge', 10, 8, 5, TRUE, 'O Oriental mais famoso do mundo', 'Limão, Rosa, Baunilha', 'Noite / Formal'),
(33, 'Eau Sauvage', 2, 8, 7, TRUE, 'Fougère cítrico criado por Edmond Roudnitska', 'Limão, Jasmim, Vetiver', 'Uso Assinatura'),
(34, 'Cool Water', 5, 9, 8, TRUE, 'O aquático esportivo mais copiado do mundo', 'Menta, Algas, Sândalo', 'Academia / Praia'),
(35, 'Polo Sport', 6, 9, 3, TRUE, 'Cítrico esportivo vibrante', 'Limão, Fresia, Cedro', 'Esportes / Casual'),
(36, 'Davidoff Adventure', 8, 9, 8, TRUE, 'Madeiras e especiarias para o aventureiro', 'Toranja, Cardamomo, Patchouli', 'Casual / Esportes'),
(37, 'Light Blue', 2, 10, 3, TRUE, 'O Mediterrâneo em cada spray', 'Granny Smith, Bambu, Cedro', 'Dias Quentes / Praia'),
(38, 'Acqua di Gio', 8, 10, 8, TRUE, 'O aquático mais vendido do planeta', 'Bergamota, Jasmim, Patchouli', 'Casual / Trabalho'),
(39, 'Boss Bottled', 9, 10, 6, TRUE, 'O clássico frutado amadeirado do homem moderno', 'Maçã, Canela, Baunilha', 'Trabalho / Casual'),
(40, '4711 Original', 4, 6, 10, TRUE, 'O primeiro Eau de Cologne da história', 'Limão, Laranja, Alecrim, Neroli', 'Uso Diário')
ON CONFLICT DO NOTHING;

-- 5.5 Variações (SKUs) de ML para todos os 40 perfumes
INSERT INTO produto_variacoes (produto_id, volume_ml, preco, estoque_qtd) VALUES
(1, 50, 850.00, 30),   (1, 100, 1250.00, 20),
(2, 60, 750.00, 50),   (2, 100, 1100.00, 50),
(3, 50, 1800.00, 10),  (3, 100, 2490.00, 5),
(4, 50, 2200.00, 2),   (4, 100, 3200.00, 3),
(5, 50, 1900.00, 10),  (5, 100, 2800.00, 10),
(6, 75, 2100.00, 15),  (6, 125, 2600.00, 15),
(7, 50, 2000.00, 5),   (7, 100, 2900.00, 5),
(8, 50, 550.00, 40),   (8, 100, 850.00, 40),
(9, 50, 900.00, 30),   (9, 100, 1400.00, 30),
(10, 50, 650.00, 20),  (10, 100, 950.00, 25),
(11, 50, 800.00, 30),  (11, 100, 1200.00, 20),
(12, 70, 2500.00, 15), (12, 200, 4800.00, 5),
(13, 50, 1500.00, 15), (13, 100, 2100.00, 10),
(14, 50, 250.00, 50),  (14, 100, 350.00, 45),
(15, 50, 1100.00, 20), (15, 100, 1600.00, 15),
(16, 50, 300.00, 40),  (16, 100, 450.00, 35),
(17, 100, 450.00, 25),
(18, 50, 750.00, 25),  (18, 100, 1100.00, 20),
(19, 50, 650.00, 30),  (19, 100, 950.00, 20),
(20, 50, 520.00, 40),  (20, 100, 780.00, 30),
(21, 75, 700.00, 25),  (21, 200, 1300.00, 15),
(22, 50, 480.00, 30),  (22, 100, 750.00, 20),
(23, 50, 620.00, 20),  (23, 100, 890.00, 15),
(24, 50, 380.00, 40),  (24, 100, 580.00, 30),
(25, 50, 550.00, 25),  (25, 100, 820.00, 20),
(26, 75, 410.00, 35),  (26, 150, 650.00, 20),
(27, 50, 340.00, 45),  (27, 100, 520.00, 35),
(28, 75, 2200.00, 10), (28, 125, 3100.00, 5),
(29, 50, 2400.00, 8),  (29, 100, 3400.00, 5),
(30, 50, 1600.00, 12), (30, 100, 2400.00, 8),
(31, 75, 900.00, 20),  (31, 150, 1400.00, 12),
(32, 50, 780.00, 25),  (32, 100, 1150.00, 15),
(33, 100, 850.00, 30), (33, 200, 1400.00, 15),
(34, 75, 480.00, 50),  (34, 125, 720.00, 35),
(35, 75, 620.00, 30),  (35, 125, 950.00, 20),
(36, 50, 520.00, 35),  (36, 100, 780.00, 25),
(37, 50, 580.00, 40),  (37, 100, 890.00, 30),
(38, 50, 450.00, 60),  (38, 100, 680.00, 45),
(39, 50, 420.00, 40),  (39, 100, 630.00, 30),
(40, 100, 280.00, 50), (40, 200, 430.00, 30)
ON CONFLICT DO NOTHING;

-- 6. Pirâmides Olfativas
INSERT INTO notas_olfativas (id, produto_id, topo, coracao, base) VALUES
(1, 1, 'Limão, Hortelã, Pimenta', 'Gengibre, Jasmim', 'Incenso, Cedro, Sândalo'),
(2, 2, 'Bergamota da Calábria', 'Pimenta de Sichuan', 'Ambroxan'),
(3, 3, 'Cardamomo, Pimenta Chinesa', 'Madeira de Oud', 'Fava Tonka, Baunilha'),
(4, 4, 'Abacaxi, Cassis, Maçã', 'Bétula, Patchouli', 'Musgo de Carvalho'),
(5, 5, 'Alecrim, Pimenta Vermelha', 'Néroli, Jasmim', 'Sândalo, Cedro'),
(6, 6, 'Maçã, Bergamota, Lavanda', 'Jasmim, Violeta', 'Baunilha, Pimenta'),
(7, 7, 'Mel, Limão, Bergamota', 'Tabaco, Canela', 'Fava Tonka, Baunilha'),
(8, 8, 'Mandarina, Petitgrain', 'Posidônia Oceânica', 'Âmbar Mineral'),
(9, 9, 'Laranja, Toranja', 'Pimenta, Pelargonium', 'Vetiver, Cedro'),
(10, 10, 'Cítricos, Flor de Laranjeira', 'Amêndoa, Fava Tonka', 'Couro, Alecrim, Vetiver')
ON CONFLICT DO NOTHING;

-- 7. Imagens dos Produtos (40)
INSERT INTO imagens_produto (id, produto_id, url, ordem, principal) VALUES
(1, 1, '/products/perfume_bleu.png', 1, TRUE),
(2, 2, '/products/sauvage_dior.jpg', 1, TRUE),
(3, 3, '/products/perfume_wood.png', 1, TRUE),
(4, 4, '/products/perfume_gold.png', 1, TRUE),
(5, 5, '/products/reflection_man.jpg', 1, TRUE),
(6, 6, '/products/layton.jpg', 1, TRUE),
(7, 7, '/products/naxos.jpg', 1, TRUE),
(8, 8, '/products/perfume_fresh.png', 1, TRUE),
(9, 9, '/products/terre_d_hermes.jpg', 1, TRUE),
(10, 10, '/products/l_homme_ideal.jpg', 1, TRUE),
(11, 11, '/products/allure_sport.jpg', 1, TRUE),
(12, 12, '/products/baccarat_rouge.jpg', 1, TRUE),
(13, 13, '/products/black_orchid.jpg', 1, TRUE),
(14, 14, '/products/blue_seduction.jpg', 1, TRUE),
(15, 15, '/products/chanel_5.jpg', 1, TRUE),
(16, 16, '/products/ck_one.jpg', 1, TRUE),
(17, 17, '/products/verveine.jpg', 1, TRUE),
(18, 18, '/products/chanel_5.jpg', 1, TRUE),
(19, 19, '/products/reflection_man.jpg', 1, TRUE),
(20, 20, '/products/perfume_fresh.png', 1, TRUE),
(21, 21, '/products/sauvage_dior.jpg', 1, TRUE),
(22, 22, '/products/perfume_bleu.png', 1, TRUE),
(23, 23, '/products/perfume_gold.png', 1, TRUE),
(24, 24, '/products/perfume_fresh.png', 1, TRUE),
(25, 25, '/products/chanel_5.jpg', 1, TRUE),
(26, 26, '/products/verveine.jpg', 1, TRUE),
(27, 27, '/products/verveine.jpg', 1, TRUE),
(28, 28, '/products/perfume_wood.png', 1, TRUE),
(29, 29, '/products/perfume_gold.png', 1, TRUE),
(30, 30, '/products/perfume_wood.png', 1, TRUE),
(31, 31, '/products/l_homme_ideal.jpg', 1, TRUE),
(32, 32, '/products/layton.jpg', 1, TRUE),
(33, 33, '/products/sauvage_dior.jpg', 1, TRUE),
(34, 34, '/products/perfume_fresh.png', 1, TRUE),
(35, 35, '/products/allure_sport.jpg', 1, TRUE),
(36, 36, '/products/aqva_pour_homme.jpg', 1, TRUE),
(37, 37, '/products/perfume_fresh.png', 1, TRUE),
(38, 38, '/products/aqva_pour_homme.jpg', 1, TRUE),
(39, 39, '/products/perfume_bleu.png', 1, TRUE),
(40, 40, '/products/verveine.jpg', 1, TRUE)
ON CONFLICT DO NOTHING;

-- 8. Endereços
INSERT INTO enderecos (id, usuario_id, titulo, cep, bairro, rua, numero, complemento, principal) VALUES
(1, 1, 'Casa Oficial', '59030640', 'Barro Vermelho', 'Rua Principal', '1797', 'Apt 1', TRUE),
(2, 2, 'Trabalho', '59075270', 'Nova Descoberta', 'Rua do Sul', '02', '', TRUE),
(3, 3, 'Casa', '59129430', 'Potengi', 'Avenida Central', '120', '', TRUE),
(4, 4, 'Casa Praia', '59000000', 'Ponta Negra', 'Rua do Mar', '45', 'Casa 2', TRUE)
ON CONFLICT DO NOTHING;

-- 9. Cupons de Desconto
INSERT INTO cupons (id, codigo, desconto_percentual, desconto_valor, validade, ativo) VALUES
(1, 'DESC10', 10.00, NULL, '2027-12-31', TRUE),
(2, 'DESC20', 20.00, NULL, '2027-12-31', TRUE),
(3, 'FRETE0', NULL, 30.00, '2027-12-31', TRUE),
(4, 'BEMVINDO', 15.00, NULL, '2027-12-31', TRUE)
ON CONFLICT DO NOTHING;

-- 10. Avaliações (Resenhas)
INSERT INTO avaliacoes (id, produto_id, usuario_id, nota, comentario) VALUES
(1, 1, 2, 5, 'Perfume maravilhoso, fixação de mais de 10 horas na minha pele!'),
(2, 2, 3, 4, 'Muito bom, mas achei um pouco forte pro dia a dia.'),
(3, 3, 4, 5, 'Cheiro de gente rica. Simplesmente o melhor Oud que já senti.'),
(4, 4, 2, 5, 'Incrível. Vale cada centavo.'),
(5, 5, 5, 4, 'Floral muito agradável, ótimo para a primavera.')
ON CONFLICT DO NOTHING;

-- 11. Favoritos (Wishlist)
INSERT INTO favoritos (id, usuario_id, produto_id) VALUES
(1, 2, 1),
(2, 2, 3),
(3, 3, 2),
(4, 4, 5)
ON CONFLICT DO NOTHING;

-- 12. Carrinho Ativo (Para testes rápidos de Checkout)
INSERT INTO carrinho (id, usuario_id) VALUES
(1, 2),
(2, 3)
ON CONFLICT DO NOTHING;

INSERT INTO itens_carrinho (carrinho_id, variacao_id, quantidade) VALUES
(1, 1, 2),
(1, 3, 1),
(2, 7, 1)
ON CONFLICT DO NOTHING;

-- 13. Vendas (Histórico de Pedidos e Logs)
INSERT INTO vendas (id, usuario_id, numero_pedido, valor_total, forma_pagamento, stripe_payment_id, endereco_entrega_id, cupom_id, status) VALUES
(1, 2, 'PED-037588', 3450.00, 'CARTAO_CREDITO', 'pi_mock_stripe_1', 2, NULL, 'PAGO'),
(2, 3, 'PED-742016', 3900.00, 'PIX', 'pix_mock_banco_1', 3, 1, 'ENVIADO'),
(3, 4, 'PED-275819', 1100.00, 'CARTAO_CREDITO', 'pi_mock_stripe_2', 4, NULL, 'ENTREGUE')
ON CONFLICT DO NOTHING;

INSERT INTO itens_venda (id, venda_id, variacao_id, quantidade, preco_unitario) VALUES
(1, 1, 1, 1, 850.00),
(2, 1, 8, 1, 2600.00),
(3, 2, 4, 1, 3900.00),
(4, 3, 6, 1, 1100.00)
ON CONFLICT DO NOTHING;

INSERT INTO log_status_pedidos (id, venda_id, status_anterior, status_novo, admin_id, admin_nome) VALUES
(1, 2, 'PAGO', 'ENVIADO', 1, 'Admin Supremo'),
(2, 3, 'PAGO', 'ENVIADO', 1, 'Admin Supremo'),
(3, 3, 'ENVIADO', 'ENTREGUE', 1, 'Admin Supremo')
ON CONFLICT DO NOTHING;

-- 14. Sincronização de todas as sequences IDENTITY após inserts com IDs explícitos
SELECT setval(pg_get_serial_sequence('usuarios', 'id'), COALESCE((SELECT MAX(id) FROM usuarios), 1), (SELECT COUNT(*) > 0 FROM usuarios));
SELECT setval(pg_get_serial_sequence('enderecos', 'id'), COALESCE((SELECT MAX(id) FROM enderecos), 1), (SELECT COUNT(*) > 0 FROM enderecos));
SELECT setval(pg_get_serial_sequence('categorias', 'id'), COALESCE((SELECT MAX(id) FROM categorias), 1), (SELECT COUNT(*) > 0 FROM categorias));
SELECT setval(pg_get_serial_sequence('marcas', 'id'), COALESCE((SELECT MAX(id) FROM marcas), 1), (SELECT COUNT(*) > 0 FROM marcas));
SELECT setval(pg_get_serial_sequence('familias_olfativas', 'id'), COALESCE((SELECT MAX(id) FROM familias_olfativas), 1), (SELECT COUNT(*) > 0 FROM familias_olfativas));
SELECT setval(pg_get_serial_sequence('produtos', 'id'), COALESCE((SELECT MAX(id) FROM produtos), 1), (SELECT COUNT(*) > 0 FROM produtos));
SELECT setval(pg_get_serial_sequence('notas_olfativas', 'id'), COALESCE((SELECT MAX(id) FROM notas_olfativas), 1), (SELECT COUNT(*) > 0 FROM notas_olfativas));
SELECT setval(pg_get_serial_sequence('imagens_produto', 'id'), COALESCE((SELECT MAX(id) FROM imagens_produto), 1), (SELECT COUNT(*) > 0 FROM imagens_produto));
SELECT setval(pg_get_serial_sequence('produto_variacoes', 'id'), COALESCE((SELECT MAX(id) FROM produto_variacoes), 1), (SELECT COUNT(*) > 0 FROM produto_variacoes));
SELECT setval(pg_get_serial_sequence('favoritos', 'id'), COALESCE((SELECT MAX(id) FROM favoritos), 1), (SELECT COUNT(*) > 0 FROM favoritos));
SELECT setval(pg_get_serial_sequence('carrinho', 'id'), COALESCE((SELECT MAX(id) FROM carrinho), 1), (SELECT COUNT(*) > 0 FROM carrinho));
SELECT setval(pg_get_serial_sequence('itens_carrinho', 'id'), COALESCE((SELECT MAX(id) FROM itens_carrinho), 1), (SELECT COUNT(*) > 0 FROM itens_carrinho));
SELECT setval(pg_get_serial_sequence('cupons', 'id'), COALESCE((SELECT MAX(id) FROM cupons), 1), (SELECT COUNT(*) > 0 FROM cupons));
SELECT setval(pg_get_serial_sequence('vendas', 'id'), COALESCE((SELECT MAX(id) FROM vendas), 1), (SELECT COUNT(*) > 0 FROM vendas));
SELECT setval(pg_get_serial_sequence('itens_venda', 'id'), COALESCE((SELECT MAX(id) FROM itens_venda), 1), (SELECT COUNT(*) > 0 FROM itens_venda));
SELECT setval(pg_get_serial_sequence('log_status_pedidos', 'id'), COALESCE((SELECT MAX(id) FROM log_status_pedidos), 1), (SELECT COUNT(*) > 0 FROM log_status_pedidos));
SELECT setval(pg_get_serial_sequence('avaliacoes', 'id'), COALESCE((SELECT MAX(id) FROM avaliacoes), 1), (SELECT COUNT(*) > 0 FROM avaliacoes));
