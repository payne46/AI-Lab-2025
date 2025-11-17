<?php
/** @var $category ?\App\Model\Category */

$name       = $category ? $category->getName() : '';
$slug       = $category ? $category->getSlug() : '';
$position   = $category && $category->getPosition() !== null ? $category->getPosition() : 0;
$isActive   = $category ? (bool)$category->isActive() : true;
$color      = $category ? $category->getColor() : '';
$description= $category ? $category->getDescription() : '';
?>

<div class="form-group">
    <label for="name">Name</label>
    <input type="text" id="name" name="category[name]"
           value="<?= htmlspecialchars($name ?? '', ENT_QUOTES, 'UTF-8') ?>">
</div>

<div class="form-group">
    <label for="slug">Slug</label>
    <input type="text" id="slug" name="category[slug]"
           value="<?= htmlspecialchars($slug ?? '', ENT_QUOTES, 'UTF-8') ?>">
</div>

<div class="form-group">
    <label for="position">Position</label>
    <input type="number" id="position" name="category[position]"
           value="<?= htmlspecialchars((string)$position, ENT_QUOTES, 'UTF-8') ?>">
</div>

<div class="form-group form-group-inline">
    <label for="is_active">Is active</label>
    <input type="checkbox" id="is_active" name="category[is_active]" value="1"
        <?= $isActive ? 'checked' : '' ?>>
</div>

<div class="form-group">
    <label for="color">Color (hex)</label>
    <input type="text" id="color" name="category[color]"
           placeholder="#ff0000"
           value="<?= htmlspecialchars($color ?? '', ENT_QUOTES, 'UTF-8') ?>">
</div>

<div class="form-group">
    <label for="description">Description</label>
    <textarea id="description" name="category[description]"><?= htmlspecialchars($description ?? '', ENT_QUOTES, 'UTF-8') ?></textarea>
</div>

<div class="form-group">
    <label></label>
    <input type="submit" value="Submit" class="btn">
</div>
