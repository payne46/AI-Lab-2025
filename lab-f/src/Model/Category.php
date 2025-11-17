<?php
namespace App\Model;

use App\Service\Config;

class Category
{
    private ?int $id = null;
    private ?string $name = null;
    private ?string $description = null;
    private ?string $slug = null;
    private ?int $position = 0;
    private ?bool $isActive = true;
    private ?string $color = null;
    private ?string $createdAt = null; // 'Y-m-d H:i:s'
    private ?string $updatedAt = null; // 'Y-m-d H:i:s'

    public function getId(): ?int
    {
        return $this->id;
    }

    public function setId(?int $id): Category
    {
        $this->id = $id;
        return $this;
    }

    public function getName(): ?string
    {
        return $this->name;
    }

    public function setName(?string $name): Category
    {
        $this->name = $name;
        return $this;
    }

    public function getDescription(): ?string
    {
        return $this->description;
    }

    public function setDescription(?string $description): Category
    {
        $this->description = $description;
        return $this;
    }

    public function getSlug(): ?string
    {
        return $this->slug;
    }

    public function setSlug(?string $slug): Category
    {
        $this->slug = $slug;
        return $this;
    }

    public function getPosition(): ?int
    {
        return $this->position;
    }

    public function setPosition(?int $position): Category
    {
        $this->position = $position;
        return $this;
    }

    public function isActive(): ?bool
    {
        return $this->isActive;
    }

    public function getIsActive(): ?bool
    {
        return $this->isActive;
    }

    public function setIsActive(?bool $isActive): Category
    {
        $this->isActive = $isActive;
        return $this;
    }

    public function getColor(): ?string
    {
        return $this->color;
    }

    public function setColor(?string $color): Category
    {
        $this->color = $color;
        return $this;
    }

    public function getCreatedAt(): ?string
    {
        return $this->createdAt;
    }

    public function setCreatedAt(?string $createdAt): Category
    {
        $this->createdAt = $createdAt;
        return $this;
    }

    public function getUpdatedAt(): ?string
    {
        return $this->updatedAt;
    }

    public function setUpdatedAt(?string $updatedAt): Category
    {
        $this->updatedAt = $updatedAt;
        return $this;
    }

    public static function fromArray($array): Category
    {
        $category = new self();
        $category->fill($array);
        return $category;
    }

    public function fill($array): Category
    {
        if (isset($array['id']) && ! $this->getId()) {
            $this->setId((int)$array['id']);
        }
        if (isset($array['name'])) {
            $this->setName($array['name']);
        }
        if (isset($array['description'])) {
            $this->setDescription($array['description']);
        }
        if (isset($array['slug'])) {
            $this->setSlug($array['slug']);
        }
        if (isset($array['position'])) {
            $this->setPosition((int)$array['position']);
        }

        // z formularza przychodzi zwykle '1' lub brak wpisu
        if (isset($array['is_active'])) {
            $this->setIsActive((bool)$array['is_active']);
        }

        if (isset($array['color'])) {
            $this->setColor($array['color']);
        }

        if (isset($array['created_at'])) {
            $this->setCreatedAt($array['created_at']);
        }

        if (isset($array['updated_at'])) {
            $this->setUpdatedAt($array['updated_at']);
        }

        return $this;
    }

    public static function findAll(): array
    {
        $pdo = new \PDO(Config::get('db_dsn'), Config::get('db_user'), Config::get('db_pass'));
        $sql = 'SELECT * FROM category ORDER BY position ASC, name ASC';
        $statement = $pdo->prepare($sql);
        $statement->execute();

        $categories = [];
        $rows = $statement->fetchAll(\PDO::FETCH_ASSOC);
        foreach ($rows as $row) {
            $category = self::fromArray($row);
            // bezpieczne rzutowanie pól numerycznych / bool
            $category->setId((int)$row['id']);
            $category->setPosition((int)$row['position']);
            $category->setIsActive((bool)$row['is_active']);
            $categories[] = $category;
        }

        return $categories;
    }

    public static function find($id): ?Category
    {
        $pdo = new \PDO(Config::get('db_dsn'), Config::get('db_user'), Config::get('db_pass'));
        $sql = 'SELECT * FROM category WHERE id = :id';
        $statement = $pdo->prepare($sql);
        $statement->execute(['id' => $id]);

        $row = $statement->fetch(\PDO::FETCH_ASSOC);
        if (! $row) {
            return null;
        }

        $category = self::fromArray($row);
        $category->setId((int)$row['id']);
        $category->setPosition((int)$row['position']);
        $category->setIsActive((bool)$row['is_active']);

        return $category;
    }

    public function save(): void
    {
        $pdo = new \PDO(Config::get('db_dsn'), Config::get('db_user'), Config::get('db_pass'));
        $now = (new \DateTimeImmutable())->format('Y-m-d H:i:s');

        if (! $this->getId()) {
            // INSERT
            if (! $this->getCreatedAt()) {
                $this->setCreatedAt($now);
            }
            $this->setUpdatedAt($now);

            $sql = "INSERT INTO category 
                    (name, description, slug, position, is_active, color, created_at, updated_at)
                    VALUES (:name, :description, :slug, :position, :is_active, :color, :created_at, :updated_at)";
            $statement = $pdo->prepare($sql);
            $statement->execute([
                ':name'       => $this->getName(),
                ':description'=> $this->getDescription(),
                ':slug'       => $this->getSlug(),
                ':position'   => $this->getPosition() ?? 0,
                ':is_active'  => $this->isActive() ? 1 : 0,
                ':color'      => $this->getColor(),
                ':created_at' => $this->getCreatedAt(),
                ':updated_at' => $this->getUpdatedAt(),
            ]);

            $this->setId((int)$pdo->lastInsertId());
        } else {
            // UPDATE
            $this->setUpdatedAt($now);

            $sql = "UPDATE category SET
                        name = :name,
                        description = :description,
                        slug = :slug,
                        position = :position,
                        is_active = :is_active,
                        color = :color,
                        updated_at = :updated_at
                    WHERE id = :id";

            $statement = $pdo->prepare($sql);
            $statement->execute([
                ':name'       => $this->getName(),
                ':description'=> $this->getDescription(),
                ':slug'       => $this->getSlug(),
                ':position'   => $this->getPosition() ?? 0,
                ':is_active'  => $this->isActive() ? 1 : 0,
                ':color'      => $this->getColor(),
                ':updated_at' => $this->getUpdatedAt(),
                ':id'         => $this->getId(),
            ]);
        }
    }

    public function delete(): void
    {
        if (! $this->getId()) {
            return;
        }

        $pdo = new \PDO(Config::get('db_dsn'), Config::get('db_user'), Config::get('db_pass'));
        $sql = "DELETE FROM category WHERE id = :id";
        $statement = $pdo->prepare($sql);
        $statement->execute([
            ':id' => $this->getId(),
        ]);

        $this->setId(null);
        $this->setName(null);
        $this->setDescription(null);
        $this->setSlug(null);
        $this->setPosition(null);
        $this->setIsActive(null);
        $this->setColor(null);
        $this->setCreatedAt(null);
        $this->setUpdatedAt(null);
    }
}
