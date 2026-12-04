<?php
namespace App\Models;

use mysqli;

class InfoPoint
{
//store the mySQLi connetcion
 private mysqli $conn;
 //store the table name
 private string $table = 'info_points';

 public function __construct(mysqli $conn)
 {
  $this->conn = $conn;
 }
 
 public function getAll(bool $includeInactive = false): array
 {
    $activeFilter = $includeInactive ? '' : 'WHERE active = 1 ';
    $query = "SELECT * FROM {$this->table} {$activeFilter}ORDER BY time ASC, id ASC";
    $stmt = $this->conn->prepare($query);
     if (!$stmt) {
            return [];
        }

        if (!$stmt->execute()) {
            return [];
        }

        $result = $stmt->get_result();

        $infoPoints = $result->fetch_all(MYSQLI_ASSOC);

        foreach ($infoPoints as &$infoPoint) {
            $infoPoint = $this->withImages($infoPoint);
        }

        return $infoPoints;
 }
 public function getById(int $id): ?array
    {
        $query = "SELECT * FROM {$this->table} WHERE id = ? LIMIT 1";
        $stmt = $this->conn->prepare($query);

        if (!$stmt) {
            return null;
        }

        $stmt->bind_param('i', $id);
        $stmt->execute();
        $result = $stmt->get_result();
        $row = $result->fetch_assoc();

        return $row ? $this->withImages($row) : null;
    }
    public function create(array $data): int|false
    {
        if (!$this->conn->begin_transaction()) {
            return false;
        }

        try {
            $query = "INSERT INTO {$this->table} (time, title, description, ambient_path, voice_path, active) VALUES (?, ?, ?, ?, ?, ?)";
            $stmt = $this->conn->prepare($query);
            if (!$stmt) {
                $this->conn->rollback();
                return false;
            }

            $ambientPath = $data['ambient_path'] ?? null;
            $voicePath = $data['voice_path'] ?? null;
            $active = (int) ($data['active'] ?? true);

            $stmt->bind_param(
                'sssssi',
                $data['time'],
                $data['title'],
                $data['description'],
                $ambientPath,
                $voicePath,
                $active
            );

            if (!$stmt->execute()) {
                $this->conn->rollback();
                return false;
            }

            $id = (int) $this->conn->insert_id;
            if (!$this->replaceImages($id, $data['images'] ?? [])) {
                $this->conn->rollback();
                return false;
            }

            if (!$this->conn->commit()) {
                $this->conn->rollback();
                return false;
            }

            return $id;
        } catch (\mysqli_sql_exception $exception) {
            $this->conn->rollback();
            throw $exception;
        }
    }
    public function update(int $id, array $data): bool
    {
        if (!$this->conn->begin_transaction()) {
            return false;
        }

        try {
            $query = "UPDATE {$this->table} SET time = ?, title = ?, description = ?, ambient_path = ?, voice_path = ?, active = COALESCE(?, active) WHERE id = ?";
            $stmt = $this->conn->prepare($query);
            if (!$stmt) {
                $this->conn->rollback();
                return false;
            }

            $ambientPath = $data['ambient_path'] ?? null;
            $voicePath = $data['voice_path'] ?? null;
            $active = array_key_exists('active', $data) ? (int) $data['active'] : null;

            $stmt->bind_param(
                'sssssii',
                $data['time'],
                $data['title'],
                $data['description'],
                $ambientPath,
                $voicePath,
                $active,
                $id
            );

            if (!$stmt->execute()) {
                $this->conn->rollback();
                return false;
            }

            if (array_key_exists('images', $data) && !$this->replaceImages($id, $data['images'])) {
                $this->conn->rollback();
                return false;
            }

            if (!$this->conn->commit()) {
                $this->conn->rollback();
                return false;
            }

            return true;
        } catch (\mysqli_sql_exception $exception) {
            $this->conn->rollback();
            throw $exception;
        }
    }
    public function setActive(int $id, bool $active): bool
    {
        $query = "UPDATE {$this->table} SET active = ? WHERE id = ?";
        $stmt = $this->conn->prepare($query);
        if (!$stmt) {
            return false;
        }

        $activeValue = (int) $active;
        $stmt->bind_param('ii', $activeValue, $id);
        return $stmt->execute();
    }
    public function delete(int $id): bool
    {
        $query = "DELETE FROM {$this->table} WHERE id = ?";
        $stmt = $this->conn->prepare($query);

        if (!$stmt) {
            return false;
        }

        $stmt->bind_param('i', $id);
        return $stmt->execute();
    }

    public function destroy(): void
    {
        $this->conn->close();
    }

    private function withImages(array $infoPoint): array
    {
        $infoPoint['active'] = (bool) $infoPoint['active'];

        $query = 'SELECT id, image_path FROM info_images WHERE info_point_id = ? ORDER BY id ASC';
        $stmt = $this->conn->prepare($query);

        if (!$stmt) {
            $infoPoint['images'] = [];
            return $infoPoint;
        }

        $id = (int) $infoPoint['id'];
        $stmt->bind_param('i', $id);

        if (!$stmt->execute()) {
            $infoPoint['images'] = [];
            return $infoPoint;
        }

        $infoPoint['images'] = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
        return $infoPoint;
    }

    private function replaceImages(int $infoPointId, mixed $images): bool
    {
        if (!is_array($images)) {
            return false;
        }

        $delete = $this->conn->prepare('DELETE FROM info_images WHERE info_point_id = ?');
        if (!$delete) {
            return false;
        }

        $delete->bind_param('i', $infoPointId);
        if (!$delete->execute()) {
            return false;
        }

        $insert = $this->conn->prepare(
            'INSERT INTO info_images (info_point_id, image_path) VALUES (?, ?)'
        );
        if (!$insert) {
            return false;
        }

        foreach ($images as $image) {
            if (!is_string($image) || $image === '') {
                return false;
            }

            $insert->bind_param('is', $infoPointId, $image);
            if (!$insert->execute()) {
                return false;
            }
        }

        return true;
    }
}