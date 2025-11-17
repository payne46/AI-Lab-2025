<?php

/** @var \App\Model\Category $category */
/** @var \App\Service\Router $router */

$title = "{$category->getName()} ({$category->getId()})";
$bodyClass = 'show';

ob_start(); ?>
    <h1><?= htmlspecialchars($category->getName()) ?></h1>

    <p><strong>Slug:</strong> <?= htmlspecialchars($category->getSlug() ?? '') ?></p>
    <p><strong>Position:</strong> <?= $category->getPosition() ?></p>
    <p><strong>Status:</strong> <?= $category->isActive() ? 'Active' : 'Inactive' ?></p>
    <p><strong>Color:</strong> <?= htmlspecialchars($category->getColor() ?? '-') ?></p>
    <p><strong>Created at:</strong> <?= htmlspecialchars($category->getCreatedAt() ?? '-') ?></p>
    <p><strong>Updated at:</strong> <?= htmlspecialchars($category->getUpdatedAt() ?? '-') ?></p>

    <article>
        <?= nl2br(htmlspecialchars($category->getDescription() ?? '')); ?>
    </article>

    <ul class="action-list">
        <li><a href="<?= $router->generatePath('category-index') ?>">Back to list</a></li>
        <li><a href="<?= $router->generatePath('category-edit', ['id'=> $category->getId()]) ?>">Edit</a></li>
    </ul>

<?php $main = ob_get_clean();

include __DIR__ . DIRECTORY_SEPARATOR . '..' . DIRECTORY_SEPARATOR . 'base.html.php';
