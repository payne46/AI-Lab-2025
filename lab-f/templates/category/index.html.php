<?php

/** @var \App\Model\Category[] $categories */
/** @var \App\Service\Router $router */

$title = 'Category List';
$bodyClass = 'index';

ob_start(); ?>
    <h1>Category List</h1>

    <a href="<?= $router->generatePath('category-create') ?>">Create new category</a>

    <ul class="index-list">
        <?php foreach ($categories as $category): ?>
            <li>
                <h3>
                    <?= htmlspecialchars($category->getName()) ?>
                    <?php if (! $category->isActive()): ?>
                        <small>(inactive)</small>
                    <?php endif; ?>
                </h3>
                <p>
                    Slug: <?= htmlspecialchars($category->getSlug() ?? '') ?><br>
                    Position: <?= $category->getPosition() ?><br>
                    Color: <?= htmlspecialchars($category->getColor() ?? '-') ?>
                </p>
                <ul class="action-list">
                    <li><a href="<?= $router->generatePath('category-show', ['id' => $category->getId()]) ?>">Details</a></li>
                    <li><a href="<?= $router->generatePath('category-edit', ['id' => $category->getId()]) ?>">Edit</a></li>
                </ul>
            </li>
        <?php endforeach; ?>
    </ul>

<?php $main = ob_get_clean();

include __DIR__ . DIRECTORY_SEPARATOR . '..' . DIRECTORY_SEPARATOR . 'base.html.php';
