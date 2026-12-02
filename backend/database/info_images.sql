-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: database:3306
-- Gegenereerd op: 02 dec 2026 om 12:58
-- Serverversie: 8.4.11
-- PHP-versie: 8.3.26

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `app`
--

-- --------------------------------------------------------

--
-- Tabelstructuur voor tabel `info_images`
--

CREATE TABLE `info_images` (
  `id` int UNSIGNED NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `info_point_id` int UNSIGNED NOT NULL,
  `image_path` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Gegevens worden geëxporteerd voor tabel `info_images`
--

INSERT INTO `info_images` (`id`, `created_at`, `updated_at`, `info_point_id`, `image_path`) VALUES
(17, '2026-12-02 12:50:42', '2026-12-02 12:50:42', 10, '/uploads/images/22edea694c469cbd70bbbc6f4cd5d114.webp'),
(18, '2026-12-02 12:50:42', '2026-12-02 12:50:42', 10, '/uploads/images/7af743239e2066f0434967e940426c24.webp'),
(19, '2026-12-02 12:51:02', '2026-12-02 12:51:02', 11, '/uploads/images/e6369897d477f81fa150d48114f8390e.webp'),
(20, '2026-12-02 12:51:40', '2026-12-02 12:51:40', 12, '/uploads/images/6500939d733f89c5cc15489cbe584d12.webp'),
(21, '2026-12-02 12:51:40', '2026-12-02 12:51:40', 12, '/uploads/images/1a10c756ffe77ee1d0b82d7a25738e98.webp'),
(22, '2026-12-02 12:51:40', '2026-12-02 12:51:40', 12, '/uploads/images/deacc58cbae68d73e2094dbbcdaa661e.webp'),
(23, '2026-12-02 12:51:40', '2026-12-02 12:51:40', 12, '/uploads/images/b6baf3b7dbfa82d8b4f95db552ff2bdd.webp'),
(24, '2026-12-02 12:51:40', '2026-12-02 12:51:40', 12, '/uploads/images/6841985a371f5817c2fb1872657353b2.webp'),
(25, '2026-12-02 12:51:58', '2026-12-02 12:51:58', 13, '/uploads/images/56c354371cd90e4fc593c6c97a4d6db7.webp'),
(26, '2026-12-02 12:52:51', '2026-12-02 12:52:51', 15, '/uploads/images/9a8ec999e8acdba3afe073585c726048.webp'),
(27, '2026-12-02 12:52:51', '2026-12-02 12:52:51', 15, '/uploads/images/1182fc28582814813d142281ddf77d5c.webp'),
(28, '2026-12-02 12:52:51', '2026-12-02 12:52:51', 15, '/uploads/images/a56326b53beedc533e5fb7ef4db81917.webp'),
(29, '2026-12-02 12:52:51', '2026-12-02 12:52:51', 15, '/uploads/images/4f68f4d2088c151d3a68d8a1999ce4f7.webp'),
(30, '2026-12-02 12:54:28', '2026-12-02 12:54:28', 14, '/uploads/images/dd00afbf779e3c2d367d3092f8b9aaf2.webp'),
(31, '2026-12-02 12:54:28', '2026-12-02 12:54:28', 14, '/uploads/images/fecede2269b14a5be7456a5e8df79b3d.webp'),
(32, '2026-12-02 12:54:28', '2026-12-02 12:54:28', 14, '/uploads/images/eec743b5b02572bcba9109966e6d9463.webp');

--
-- Indexen voor geëxporteerde tabellen
--

--
-- Indexen voor tabel `info_images`
--
ALTER TABLE `info_images`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_info_images_info_point` (`info_point_id`);

--
-- AUTO_INCREMENT voor geëxporteerde tabellen
--

--
-- AUTO_INCREMENT voor een tabel `info_images`
--
ALTER TABLE `info_images`
  MODIFY `id` int UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=33;

--
-- Beperkingen voor geëxporteerde tabellen
--

--
-- Beperkingen voor tabel `info_images`
--
ALTER TABLE `info_images`
  ADD CONSTRAINT `fk_info_images_info_point` FOREIGN KEY (`info_point_id`) REFERENCES `info_points` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
